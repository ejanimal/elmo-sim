
/* ======== realistic people, part 1: tools for building one smooth skinned body ======== */
// The skeleton: every vertex of a person is tied to one or two of these bones.
const BONES=['root','spine','chest','neck','head','uaL','faL','haL','thL','shL','ftL','uaR','faR','haR','thR','shR','ftR'];
const BI={};BONES.forEach((n,i)=>BI[n]=i);
const COLC=new Map(),tc=c=>{let v=COLC.get(c);if(!v){v=new THREE.Color(c);COLC.set(c,v)}return v};
const shade=(c,k)=>'#'+tc(c).clone().multiplyScalar(k).getHexString();
const sat=v=>v<0?0:v>1?1:v;
const W1=b=>[BI[b],1,0,0];                                  // fully on one bone
const WB=(a,b,t)=>{t=sat(t);return[BI[a],1-t,BI[b],t]};      // shared between two bones (smooth joints)
class PB{ // collects pieces into one geometry with colors and bone weights
 constructor(){this.P=[];this.N=[];this.C=[];this.SI=[];this.SW=[];this.I=[];this.n=0}
 add(g,col,wt){const p=g.attributes.position,nm=g.attributes.normal,cnt=p.count,base=this.n;
  for(let i=0;i<cnt;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i);this.P.push(x,y,z);this.N.push(nm.getX(i),nm.getY(i),nm.getZ(i));
   const c=tc(typeof col==='function'?col(x,y,z):col);this.C.push(c.r,c.g,c.b);
   const w=typeof wt==='function'?wt(x,y,z):wt;this.SI.push(w[0],w[2],0,0);this.SW.push(w[1],w[3],0,0)}
  const ix=g.index.array;for(let i=0;i<ix.length;i++)this.I.push(ix[i]+base);this.n+=cnt;g.dispose();return this}
 build(){const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(this.P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(this.N,3));g.setAttribute('color',new THREE.Float32BufferAttribute(this.C,3));
  g.setAttribute('skinIndex',new THREE.Uint16BufferAttribute(this.SI,4));g.setAttribute('skinWeight',new THREE.Float32BufferAttribute(this.SW,4));
  g.setIndex(this.I);g.computeBoundingSphere();g.boundingSphere.radius+=4;return g}}
// A "loft" is a smooth tube through a list of oval rings: [height, half-width, half-depth, forward offset].
function loft(rings,seg,cx,cz,capT,capB){
 rings=rings.slice().sort((a,b)=>a[0]-b[0]);const pos=[],idx=[],R=rings.length;
 for(const [y,w,d,xo] of rings)for(let j=0;j<seg;j++){const t=j/seg*Math.PI*2;pos.push(cx+(xo||0)+d*Math.cos(t),y,cz+w*Math.sin(t))}
 for(let k=0;k<R-1;k++)for(let j=0;j<seg;j++){const a=k*seg+j,b=k*seg+(j+1)%seg,c=a+seg,d=b+seg;idx.push(a,c,b,b,c,d)}
 if(capB){const r=rings[0],ci=pos.length/3;pos.push(cx+(r[3]||0),r[0],cz);for(let j=0;j<seg;j++)idx.push(ci,j,(j+1)%seg)}
 if(capT){const r=rings[R-1],ci=pos.length/3,o=(R-1)*seg;pos.push(cx+(r[3]||0),r[0],cz);for(let j=0;j<seg;j++)idx.push(ci,o+(j+1)%seg,o+j)}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();return g}
// A squashed sphere; fn can reshape it (used for heads, hair, hands and shoes).
function ellip(sx,sy,sz,cx,cy,cz,ws,hs,fn){
 const g=new THREE.SphereGeometry(1,ws||12,hs||8),p=g.attributes.position;
 for(let i=0;i<p.count;i++){let x=p.getX(i),y=p.getY(i),z=p.getZ(i);if(fn){const r=fn(x,y,z);x=r[0];y=r[1];z=r[2]}else{x*=sx;y*=sy;z*=sz}p.setXYZ(i,cx+x,cy+y,cz+z)}
 g.computeVertexNormals();return g}
function boxG(w,h,d,x,y,z,rx,rz){const g=new THREE.BoxGeometry(w,h,d);if(rx)g.rotateX(rx);if(rz)g.rotateZ(rz);g.translate(x,y,z);return g}
function cylG(rt,rb,h,x,y,z,seg){const g=new THREE.CylinderGeometry(rt,rb,h,seg||14);g.translate(x,y,z);return g}
// Body shape: half-widths and depths of the torso at each height (male and female)
const PROF_M=[[6.0,1.42,.98,0],[6.6,1.56,1.02,-.02],[7.2,1.48,.96,0],[7.7,1.36,.9,.02],[8.4,1.45,.98,.04],[9.1,1.6,1.08,.06],[9.7,1.66,1.06,.04],[10.15,1.6,.95,0],[10.42,1.34,.8,-.03],[10.62,.9,.6,-.02],[10.74,.55,.5,0]];
const PROF_F=[[6.0,1.5,1.0,0],[6.6,1.72,1.05,-.04],[7.2,1.55,.95,0],[7.75,1.2,.82,.02],[8.4,1.3,.9,.04],[9.0,1.42,1.12,.1],[9.5,1.46,1.08,.08],[10.1,1.48,.92,0],[10.38,1.26,.75,-.03],[10.56,.84,.56,-.02],[10.66,.5,.46,0]];
function profAt(pr,y){if(y<=pr[0][0])return pr[0];for(let i=1;i<pr.length;i++)if(y<=pr[i][0]){const a=pr[i-1],b=pr[i],t=(y-a[0])/(b[0]-a[0]);return[y,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t,(a[3]||0)+((b[3]||0)-(a[3]||0))*t]}return pr[pr.length-1]}
function dense(pr,step){const out=[],y0=pr[0][0],y1=pr[pr.length-1][0];for(let y=y0;y<y1-.01;y+=step)out.push(profAt(pr,y));out.push(pr[pr.length-1]);
 for(const r of pr)if(!out.some(o=>Math.abs(o[0]-r[0])<.04))out.push(r);return out}
const frontAt=(pr,y)=>{const r=profAt(pr,y);return r[2]+r[3]};
function grow(pr,y0,y1,k){return dense(pr,.12).filter(r=>r[0]>=y0&&r[0]<=y1).map(r=>[r[0],r[1]+k,r[2]+k,r[3]])}

// A thin panel that hugs the front of the torso (crisp V-necks and open jackets).
function frontPanel(pr,y0,y1,hwFn,lift){const pos=[],idx=[],C=7;let rows=0;
 for(let y=y0;y<=y1+1e-3;y+=.12){const r=profAt(pr,y),hw=Math.min(hwFn(y,r[1]),r[1]*.92);
  for(let k=0;k<C;k++){const z=(k/(C-1)*2-1)*hw,x=r[3]+r[2]*Math.sqrt(Math.max(0,1-(z/r[1])**2))+(lift||.025);pos.push(x,y,z)}rows++}
 for(let i=0;i<rows-1;i++)for(let k=0;k<C-1;k++){const a=i*C+k,b=a+1,c=a+C,e=c+1;idx.push(a,b,c,b,e,c)}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();return g}
