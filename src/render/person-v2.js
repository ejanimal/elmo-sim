/* ======== people v2: Rook, the player character (everyone else is built the same way in person-crowd.js) ========
   Still procedural, no image or model files. What it adds over person-builder / person-sculpt / person-rig:
   1. Real proportions (narrower chest and shoulders, sloped trapezius, bigger hands, 7.3 heads tall).
   2. A sculpted face: brow ridge, eye sockets, nose, cheekbones, chin, ears, lips, eyelids.
   3. Several materials instead of one: skin, cloth with a weave, plaid with a real pattern,
      hair, glossy eyes, leather. Fake ambient occlusion baked into vertex colours.
   4. Extra bones: jaw, eyes, eyelids, two finger joints and a thumb per hand.
   5. Animation layers: pose blending between states, breathing, weight shifts, blinking,
      eye saccades, eyes-then-head look-at, talk / phone / flinch / wave / fall poses. */
const BONES2=['root','spine','chest','neck','head','jaw','eyeL','eyeR','lidL','lidR',
 'uaL','faL','haL','fgL1','fgL2','tbL','thL','shL','ftL',
 'uaR','faR','haR','fgR1','fgR2','tbR','thR','shR','ftR'];
const BI2={};BONES2.forEach((n,i)=>BI2[n]=i);
const V1=b=>[BI2[b],1,0,0];
const VB=(a,b,t)=>{t=sat(t);return[BI2[a],1-t,BI2[b],t]};
const gs2=(v,s)=>Math.exp(-(v*v)/(2*s*s));
const lerpC=(a,b,t)=>'#'+tc(a).clone().lerp(tc(b),sat(t)).getHexString();
const hash3=(x,y,z)=>{const s=Math.sin(x*12.9898+y*78.233+z*37.719)*43758.5453;return s-Math.floor(s)};
const MAT={skin:0,cloth:1,plaid:2,hair:3,eye:4,leather:5,denim:6,dark:7};

// Collects pieces into one skinned geometry with uvs and one draw group per material.
class PB2{
 constructor(){this.P=[];this.N=[];this.U=[];this.C=[];this.SI=[];this.SW=[];this.I=[[],[],[],[],[],[],[],[]];this.n=0}
 add(g,col,wt,mat){
  const p=g.attributes.position,nm=g.attributes.normal,uv=g.attributes.uv,cnt=p.count,base=this.n;
  for(let i=0;i<cnt;i++){
   const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
   this.P.push(x,y,z);this.N.push(nm.getX(i),nm.getY(i),nm.getZ(i));
   this.U.push(uv?uv.getX(i):0,uv?uv.getY(i):0);
   const c=tc(typeof col==='function'?col(x,y,z):col);this.C.push(c.r,c.g,c.b);
   const w=typeof wt==='function'?wt(x,y,z):wt;this.SI.push(w[0],w[2],0,0);this.SW.push(w[1],w[3],0,0)}
  const ix=g.index.array,L=this.I[mat||0];for(let i=0;i<ix.length;i++)L.push(ix[i]+base);
  this.n+=cnt;g.dispose();return this}
 build(){
  const g=new THREE.BufferGeometry(),idx=[];
  g.setAttribute('position',new THREE.Float32BufferAttribute(this.P,3));
  g.setAttribute('normal',new THREE.Float32BufferAttribute(this.N,3));
  g.setAttribute('uv',new THREE.Float32BufferAttribute(this.U,2));
  g.setAttribute('color',new THREE.Float32BufferAttribute(this.C,3));
  g.setAttribute('skinIndex',new THREE.Uint16BufferAttribute(this.SI,4));
  g.setAttribute('skinWeight',new THREE.Float32BufferAttribute(this.SW,4));
  this.I.forEach((L,m)=>{if(!L.length)return;g.addGroup(idx.length,L.length,m);for(const v of L)idx.push(v)});
  g.setIndex(idx);g.computeBoundingSphere();g.boundingSphere.radius+=6;return g}}

// loft with uvs (u around, v up) so cloth textures can wrap the body
function loftUV(rings,seg,cx,cz,capT,capB){
 rings=rings.slice().sort((a,b)=>a[0]-b[0]);const pos=[],uv=[],idx=[],R=rings.length;
 for(const [y,w,d,xo] of rings)for(let j=0;j<=seg;j++){const t=j/seg*Math.PI*2;pos.push(cx+(xo||0)+d*Math.cos(t),y,cz+w*Math.sin(t));uv.push(j/seg,y*.18)}
 const ringN=seg+1;
 for(let k=0;k<R-1;k++)for(let j=0;j<seg;j++){const a=k*ringN+j,b=a+1,c=a+ringN,d=b+ringN;idx.push(a,c,b,b,c,d)}
 if(capB){const r=rings[0],ci=pos.length/3;pos.push(cx+(r[3]||0),r[0],cz);uv.push(.5,0);for(let j=0;j<seg;j++)idx.push(ci,j,j+1)}
 if(capT){const r=rings[R-1],ci=pos.length/3,o=(R-1)*ringN;pos.push(cx+(r[3]||0),r[0],cz);uv.push(.5,1);for(let j=0;j<seg;j++)idx.push(ci,o+j+1,o+j)}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();
 // the seam column shares positions but not vertices: average its normals so it doesn't show
 const n=g.attributes.normal;for(let k=0;k<R;k++){const a=k*ringN,b=a+seg;const x=(n.getX(a)+n.getX(b))/2,y=(n.getY(a)+n.getY(b))/2,z=(n.getZ(a)+n.getZ(b))/2;n.setXYZ(a,x,y,z);n.setXYZ(b,x,y,z)}
 return g}
// a ribbon lying on a surface: pts = [[x,y,z],...], width along 'side' vector per point
function ribbon(pts,hw,side){const pos=[],uv=[],idx=[];
 pts.forEach((p,i)=>{const s=side(p,i);pos.push(p[0]-s[0]*hw,p[1]-s[1]*hw,p[2]-s[2]*hw,p[0]+s[0]*hw,p[1]+s[1]*hw,p[2]+s[2]*hw);uv.push(0,i*.3,1,i*.3)});
 for(let i=0;i<pts.length-1;i++){const a=i*2;idx.push(a,a+2,a+1,a+1,a+2,a+3)}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();return g}

/* ---- textures drawn once on canvases (no image files) ---- */
function canvasTex(w,h,draw,rep){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);
 const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;if(rep)t.repeat.set(rep[0],rep[1]);t.anisotropy=4;return t}
const noiseFill=(g,w,h,a,b,seed)=>{let s=seed||7;const r=()=>(s=s*16807%2147483647)/2147483647;const d=g.getImageData(0,0,w,h);for(let i=0;i<d.data.length;i+=4){const v=a+(b-a)*r();d.data[i]=d.data[i+1]=d.data[i+2]=v;d.data[i+3]=255}g.putImageData(d,0,0)};
// flannel: two crossing band systems multiplied together, plus a thin accent line
function plaidTex(base,dark,line){return canvasTex(128,128,(g,w,h)=>{
 g.fillStyle=base;g.fillRect(0,0,w,h);g.globalAlpha=.55;g.fillStyle=dark;
 g.fillRect(0,40,w,40);g.fillRect(40,0,40,h);g.globalAlpha=.35;g.fillRect(0,96,w,10);g.fillRect(96,0,10,h);
 g.globalAlpha=.45;g.fillStyle=line;g.fillRect(0,18,w,2);g.fillRect(18,0,2,h);
 g.globalAlpha=.08;for(let y=0;y<h;y+=2){g.fillStyle=y%4?'#000':'#fff';g.fillRect(0,y,w,1)}g.globalAlpha=1},[4,1.6])}
const weaveBump=canvasTex(64,64,(g,w,h)=>{noiseFill(g,w,h,90,170,3);g.globalAlpha=.35;for(let i=0;i<w;i+=2){g.fillStyle=i%4?'#000':'#fff';g.fillRect(i,0,1,h);g.fillRect(0,i,w,1)}},[10,6]);
const twillBump=canvasTex(64,64,(g,w,h)=>{noiseFill(g,w,h,110,150,5);g.globalAlpha=.5;g.strokeStyle='#000';g.lineWidth=1.2;for(let i=-h;i<w;i+=4){g.beginPath();g.moveTo(i,0);g.lineTo(i+h,h);g.stroke()}},[8,5]);
const hairBump=canvasTex(128,64,(g,w,h)=>{noiseFill(g,w,h,100,140,9);let s=11;const r=()=>(s=s*16807%2147483647)/2147483647;for(let i=0;i<500;i++){g.globalAlpha=.25;g.strokeStyle=r()<.5?'#000':'#fff';g.beginPath();const x=r()*w;g.moveTo(x,0);g.lineTo(x+r()*4-2,h);g.stroke()}},[6,2]);
const skinBump=canvasTex(64,64,(g,w,h)=>noiseFill(g,w,h,118,138,13),[14,14]);

/* Material set. A rim term softens silhouettes (fabric fuzz, skin translucency);
   skin also gets a warm lift in its shadows, a cheap stand-in for light scattering under skin. */
function rimPatch(m,rim,warm){m.onBeforeCompile=sh=>{
 sh.fragmentShader=sh.fragmentShader.replace('#include <dithering_fragment>',
 `{vec3 Vd=normalize(vViewPosition);float fr=pow(1.0-clamp(dot(normalize(normal),Vd),0.0,1.0),3.0);
   gl_FragColor.rgb+=diffuseColor.rgb*(${rim.toFixed(3)}*fr+${warm.toFixed(3)}*vec3(1.0,.45,.32));}
  #include <dithering_fragment>`)};return m}
function rookMats(plaid){
 const M=o=>new THREE.MeshStandardMaterial(Object.assign({vertexColors:true,skinning:true,metalness:0},o));
 return[
  rimPatch(M({roughness:.52,bumpMap:skinBump,bumpScale:.012}),.35,.035),   // skin
  rimPatch(M({roughness:.95,bumpMap:weaveBump,bumpScale:.007}),.22,0),     // cloth
  rimPatch(M({roughness:.9,map:plaid,bumpMap:weaveBump,bumpScale:.025,side:THREE.DoubleSide}),.25,0), // plaid flannel
  rimPatch(M({roughness:.5,bumpMap:hairBump,bumpScale:.012,side:THREE.DoubleSide}),.15,0),       // hair
  M({roughness:.08}),                                                   // eyes (sharp highlight = alive)
  rimPatch(M({roughness:.55,bumpMap:skinBump,bumpScale:.01,side:THREE.DoubleSide}),.1,0),        // leather
  rimPatch(M({roughness:.85,bumpMap:twillBump,bumpScale:.03}),.18,0),      // denim / canvas
  M({roughness:.9})]}                                                   // mouth interior

/* ---- body shape (male, real proportions: chest about 0.19 of height, not 0.25) ---- */
const PRO2=[[6.0,1.27,.9,0],[6.6,1.34,.94,-.03],[7.2,1.27,.86,0],[7.7,1.19,.82,.02],[8.4,1.24,.87,.04],[9.1,1.33,.95,.07],[9.7,1.38,.95,.05],[10.12,1.56,.84,0],[10.4,1.5,.68,-.05],[10.62,1.15,.58,-.05],[10.88,.62,.52,-.03]];
const SHZ2=1.45,HIPZ2=.72,HEADC={x:.07,y:11.93};
// Head: a unit sphere reshaped, then features pushed out of the front. nose scales the nose (1 = Rook's),
// jaw widens the lower face (0 = Rook's); the crowd uses a smaller nose and a squarer jaw (render/person-crowd.js).
function headPt(x,y,z,nose=1,jaw=0){
 let X=x*.78,Y=y*.9,Z=z*.62;
 if(x<0)X*=1+.06*sat(y+.2);
 if(y<-.15){const k=sat((-.15-y)/.85);Z*=1-(.2-jaw)*k;if(x>0)X*=1-.05*k;else X*=1-.3*k}
 if(X>.5)X=.5+(X-.5)*.55;
 const f=sat((x-.15)/.35),az=Math.abs(z);let d=0;
 d+=.06*gs2(y-.2,.07)*gs2(az-.27,.2);                                    // brow ridge
 d-=.05*gs2(y-.02,.1)*gs2(az-.27,.12);                                  // eye sockets
 if(y>-.42)d+=nose*(.02+.13*sat((.15-y)/.5))*gs2(z,.06+.035*sat(-y*2));      // nose: bridge down to the tip
 else d+=nose*.15*gs2(y+.42,.05)*gs2(z,.09);
 d+=nose*.035*gs2(y+.38,.05)*gs2(az-.1,.05);                                  // nostril wings
 d+=.035*gs2(y+.05,.12)*gs2(az-.47,.12);                                  // cheekbones
 d+=.06*gs2(y+.58,.14)*gs2(z,.28);                                       // mouth area
 d+=.035*gs2(y+.86,.1)*gs2(z,.22);                                       // chin
 X+=d*f;return[X,Y,Z]}
const faceAt=(y,z,nose,jaw)=>{const x=Math.sqrt(Math.max(0,1-y*y-z*z)),p=headPt(x,y,z,nose,jaw);return[p[0]+HEADC.x,p[1]+HEADC.y,p[2]]};

function personGeo2(look){
 const a=look,sk=a.skin,hc=a.hair,pb=new PB2(),pr=PRO2;
 const skinShade=(c,k)=>shade(c,k);
 // fake ambient occlusion: darker in armpits, under the chin, between the legs, near the ground
 const ao=(x,y,z)=>{let k=1;const az=Math.abs(z);
  k*=1-.32*gs2(y-9.85,.35)*gs2(az-1.12,.18);
  k*=1-.35*gs2(y-10.85,.18)*sat((x+.1)/.4);
  k*=1-.3*gs2(y-6.1,.35)*gs2(az,.4);
  k*=1-.18*sat((.35-y)/.35);
  return k};
 const tint=(c,x,y,z)=>shade(c,ao(x,y,z));
 // torso: dark tee underneath
 pb.add(loftUV(dense(pr,.2),28,0,0,true,true),(x,y,z)=>tint(y<7.0?a.pants:a.tee,x,y,z),(x,y,z)=>y<6.95?V1('root'):y<7.95?VB('root','spine',y-6.95):y<8.7?V1('spine'):y<9.3?VB('spine','chest',(y-8.7)/.6):V1('chest'),MAT.cloth);
 // open flannel overshirt: a slightly bigger shell, cut open at the front in a V
 const shirtW=(x,y)=>y<8.7?VB('root','spine',sat((y-6.6)/1.2)):y<9.3?VB('spine','chest',(y-8.7)/.6):V1('chest');
 {const rings=grow(pr,6.55,10.5,.07).map(r=>[r[0],r[1],r[2],r[3]]);rings.unshift([6.4,1.42,1.0,0]);
  const g=loftUV(rings,40,0,0,false,false),p=g.attributes.position;
  // collapse the front strip into the shell so it reads as an open shirt
  for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),r=profAt(pr,y);const open=.28+.22*sat((y-7)/3);
   if(x>r[3]+.2&&Math.abs(z)<open){const s=Math.sign(z)||1;p.setZ(i,s*open);p.setX(i,x-.04)}}
  g.computeVertexNormals();pb.add(g,(x,y,z)=>shade('#ffffff',ao(x,y,z)*(y<6.75?.85:1)),shirtW,MAT.plaid)}
 // collar: a band around the neck that falls open at the front
 {const g=loftUV([[10.6,.82,.68,-.06],[10.85,.68,.62,-.02],[11.12,.6,.58,.0]],28,0,0,false,false),p=g.attributes.position;
  for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i);if(x>.25&&Math.abs(z)<.34){p.setZ(i,Math.sign(z||1)*.34);p.setY(i,p.getY(i)-.25*(x-.25))}}
  g.computeVertexNormals();pb.add(g,'#ffffff',VB('chest','neck',.3),MAT.plaid)}
 // chest pockets with flaps
 for(const s of [-1,1]){const y=9.45,fx=frontAt(pr,y)+.1;pb.add(boxG(.05,.62,.48,fx,y,s*.82),'#e8e8e8',V1('chest'),MAT.plaid);pb.add(boxG(.08,.18,.52,fx+.03,y+.26,s*.82),'#cfcfcf',V1('chest'),MAT.plaid);
  for(let k=0;k<5;k++){const yy=7.0+k*.75;pb.add(boxG(.04,.07,.07,frontAt(pr,yy)+.1,yy,s*(.3+.22*sat((yy-7)/3))),'#d8d0c0',yy<8.7?V1('spine'):V1('chest'),MAT.leather)}}
 // neck
 pb.add(loftUV([[10.55,.5,.52,0],[10.95,.45,.47,.05],[11.4,.42,.45,.09]],16,0,0,false,false),(x,y,z)=>tint(skinShade(sk,.97),x,y,z),(x,y)=>y<11?VB('chest','neck',(y-10.55)/.45*.7+.15):VB('neck','head',(y-11)/.5),MAT.skin);
 // head: skin colour varies like real skin (redder nose, cheeks and ears, stubble on the jaw)
 const jawW=(x,y,z)=>{const ux=(x-HEADC.x)/.78,uy=(y-HEADC.y)/.9;return VB('head','jaw',sat((-.45-uy)/.3)*sat((ux+.35)/.5))};
 const headCol=(x,y,z)=>{const ux=(x-HEADC.x)/.78,uy=(y-HEADC.y)/.9,uz=z/.62;let c=sk;
  c=lerpC(c,'#c0504a',.16*gs2(uy+.2,.18)*gs2(Math.abs(uz)-.5,.18)*sat(ux*2));
  c=lerpC(c,'#c0504a',.2*gs2(uy+.32,.1)*gs2(uz,.12)*sat(ux));
  c=lerpC(c,shade(sk,.8),.4*gs2(uy+.08,.06)*gs2(Math.abs(uz)-.27,.1)*sat(ux));
  if(a.stubble){const beard=sat((-.28-uy)/.15)*sat((ux+.3)/.3)*(1-gs2(uy+.6,.07)*gs2(uz,.3)*sat(ux));c=lerpC(c,hc,.32*beard*(.85+.3*hash3(x*9,y*9,z*9)))}
  return shade(c,ao(x,y,z))};
 {const g=new THREE.SphereGeometry(1,40,30),p=g.attributes.position;
  for(let i=0;i<p.count;i++){const q=headPt(p.getX(i),p.getY(i),p.getZ(i));p.setXYZ(i,q[0]+HEADC.x,q[1]+HEADC.y,q[2])}
  g.computeVertexNormals();pb.add(g,headCol,jawW,MAT.skin)}
 // eyes: glossy eyeballs with iris and pupil, on their own bones so they can look around
 const ER=.105;
 for(const [side,s] of [['L',-1],['R',1]]){const sock=faceAt(.02,s*.38),ex=sock[0]-.055,ey=sock[1],ez=s*.235;
  const eg=new THREE.SphereGeometry(ER,24,16);eg.translate(ex,ey,ez);
  pb.add(eg,(x,y,z)=>{const dx=(x-ex)/ER;return dx>.92?'#0b0806':dx>.78?a.iris:dx>.72?shade(a.iris,.55):'#d9d0c4'},V1('eye'+side),MAT.eye);
  // upper lid: a skin shell around the top of the eye, on its own bone (blinks, follows gaze)
  const lid=new THREE.SphereGeometry(ER*1.13,18,8,Math.PI/2,Math.PI,0,1.62);lid.translate(ex,ey,ez);
  pb.add(lid,(x,y)=>y<ey+.01?shade(sk,.62):shade(sk,.9),V1('lid'+side),MAT.skin);
  const low=new THREE.SphereGeometry(ER*1.1,18,6,Math.PI/2,Math.PI,2.05,.7);low.translate(ex,ey,ez);pb.add(low,shade(sk,.85),V1('head'),MAT.skin);
  // eyebrow: a curved strip on the brow ridge
  const bp=[];for(let i=0;i<=6;i++){const t=i/6,zz=s*(.12+t*.28),yy=.15+.04*Math.sin(t*Math.PI*.9)-.03*t;const f=faceAt(yy,zz);bp.push([f[0]+.015,f[1],f[2]])}
  pb.add(ribbon(bp.map(q=>[q[0]+.025,q[1],q[2]]),.034,(p,i)=>[0,1,0]),shade(hc,1.35),V1('head'),MAT.hair);
  // ear
  const ex2=HEADC.x-.04,ey2=HEADC.y-.08,ez2=s*.6;
  pb.add(ellip(0,0,0,ex2,ey2,ez2,12,10,(x,y,z)=>[x*.2-y*.04,y*.3,z*.07+(Math.abs(x)<.5&&Math.abs(y)<.6?-s*.02:0)]),(x,y,z)=>lerpC(sk,'#b8504a',.25),V1('head'),MAT.skin);
  pb.add(ellip(.07,.12,.03,ex2+.01,ey2,ez2+s*.03,8,6),shade(sk,.62),V1('head'),MAT.skin)}
 // lips and mouth: lower lip rides the jaw, a dark mouth behind shows when the jaw opens
 {const up=faceAt(-.56,0),lo=faceAt(-.66,0),lipC=lerpC(sk,'#a24e4e',.42);
  pb.add(ellip(.04,.022,.2,up[0]-.035,up[1],0,14,6),shade(sk,.3),V1('head'),MAT.dark);
  pb.add(ellip(.035,.042,.17,up[0]-.03,up[1]+.035,0,14,8),lipC,V1('head'),MAT.skin);
  pb.add(ellip(.042,.05,.15,lo[0]-.035,lo[1]+.03,0,14,8),shade(lipC,1.08),V1('jaw'),MAT.skin)}
 // hair: a short crop, textured on top, faded at the sides
 {const g=new THREE.SphereGeometry(1,56,40),p=g.attributes.position;
  for(let i=0;i<p.count;i++){let x=p.getX(i),y=p.getY(i),z=p.getZ(i);const az=Math.abs(z);
   const yh=.62+.05*sat((az-.2)*4)-.28*sat((az-.45)*3);                         // hairline, receding a touch at the temples
   const cF=Math.max(sat((y-yh)/.12+.5),sat((.12-x)/.14));
   const cS=Math.max(sat((y-.1)/.12+.5),sat((-.4-x)/.12));                       // above the ears, lower behind them
   const cL=sat((y+.18)/.14+.5);
   const c=Math.min(cF,cS,cL);
   const top=.03+.022*sat((y-.3)*2)+.01*(hash3(x*7,y*7,z*7)-.5);              // volume on top, short on the sides
   const kh=1+(y>.25?top:.006+.024*sat((y+.1)*2.8));
   const k=1+(kh-1)*c-.03*(1-c);
   const q=headPt(x,y,z);let X=q[0]*k,Y=q[1]*k,Z=q[2]*k;if(y>.35&&x>0)X+=.02*c;
   p.setXYZ(i,X+HEADC.x,Y+HEADC.y,Z)}
  g.computeVertexNormals();
  pb.add(g,(x,y,z)=>{const uy=(y-HEADC.y)/.9;const fade=sat((.38-uy)/.48);return lerpC(hc,sk,.85*fade*Math.sqrt(fade))},V1('head'),MAT.hair)}
 // messenger bag strap across the chest, bag at the right hip (Rook is a courier)
 {const pts=[];for(let i=0;i<=14;i++){const t=i/14,y=10.45-t*3.2,z=-1.05+t*2.15,r=profAt(pr,y),zz=Math.max(-r[1]*.97,Math.min(r[1]*.97,z));const x=r[3]+r[2]*Math.sqrt(Math.max(0,1-(zz/r[1])**2))+.14;pts.push([x,y,zz])}
  pb.add(ribbon(pts,.16,()=>[0,.55,.83]),a.strap,(x,y)=>y<8.7?VB('spine','chest',.5):V1('chest'),MAT.leather);
  const pts2=[];for(let i=0;i<=10;i++){const t=i/10,y=10.45-t*3.2,z=-1.05+t*2.15,r=profAt(pr,y),zz=Math.max(-r[1]*.97,Math.min(r[1]*.97,z));const x=r[3]-r[2]*Math.sqrt(Math.max(0,1-(zz/r[1])**2))-.14;pts2.push([x,y,zz])}
  pb.add(ribbon(pts2,.16,()=>[0,.55,.83]),a.strap,V1('chest'),MAT.leather);
  pb.add(loftUV([[6.2,.5,.95,-.55],[6.6,.55,1.05,-.6],[7.6,.55,1.05,-.6],[7.85,.45,.95,-.6]],16,0,1.62,true,true),(x,y,z)=>shade(a.bag,y>7.5?1.05:.95*ao(x,y,z)),V1('root'),MAT.cloth);
  pb.add(boxG(1.75,.5,1.15,-.6,7.5,1.66),shade(a.bag,.85),V1('root'),MAT.cloth);
  pb.add(boxG(.1,.22,.3,.3,7.2,2.05),'#b0aa9a',V1('root'),MAT.leather)}
 // arms: deltoid sits on the shoulder instead of a ball on top; sleeves rolled to mid-forearm
 for(const [side,s] of [['L',-1],['R',1]]){const cz=s*SHZ2,ua='ua'+side,fa='fa'+side,ha='ha'+side;
  const inner=(x,y,z)=>1-.12*sat((SHZ2-Math.abs(z))/.4);
  pb.add(loftUV(dense([[7.95,.33,.35,0],[8.8,.38,.41,0],[9.6,.43,.47,0],[10.1,.42,.47,-.02],[10.3,.36,.42,-.03]],.16).concat([[10.42,.24,.3,-.04],[10.47,.08,.1,-.04]]),18,0,cz,true,false),
   (x,y,z)=>shade('#ffffff',inner(x,y,z)*ao(x,y,z)),(x,y)=>y>9.9?VB(ua,'chest',(y-9.9)/.8*.5):y<8.3?VB(ua,fa,(8.3-y)/.4*.5):V1(ua),MAT.plaid);
  // rolled cuff
  pb.add(loftUV([[6.65,.36,.37,.02],[7.05,.37,.39,.02]],18,0,cz,false,false),'#e0e0e0',V1(fa),MAT.plaid);
  pb.add(loftUV(dense([[7.0,.33,.35,.02],[7.95,.33,.35,0]],.3),14,0,cz,false,false),'#ffffff',(x,y)=>y>7.6?VB(fa,ua,(y-7.6)/.4*.5):V1(fa),MAT.plaid);
  // bare forearm and wrist
  pb.add(loftUV([[5.82,.17,.24,0],[6.1,.2,.27,0],[6.7,.29,.33,.02],[7.0,.31,.34,.02]],14,0,cz,false,false),(x,y,z)=>tint(sk,x,y,z),(x,y)=>y<6.15?VB(fa,ha,(6.15-y)/.3*.5):V1(fa),MAT.skin);
  // hand: palm, two-jointed fingers, thumb (a hand is about 0.11 of body height)
  const hcol=(x,y,z)=>{const k=1-.18*sat((s*z-SHZ2*1)/.1+.5);return lerpC(shade(sk,k),'#b85a50',.08)};
  pb.add(ellip(0,0,0,.02,5.46,cz,12,10,(x,y,z)=>[x*.26*(1-.15*sat(-y)),y*.38,z*.105*(1+.2*sat(-x))]),hcol,(x,y)=>y>5.75?VB('ha'+side,fa,(y-5.75)/.2*.3):V1(ha),MAT.skin);
  const fx=[.17,.06,-.05,-.155],fl=[.58,.64,.6,.48];
  for(let i=0;i<4;i++){const L=fl[i],r0=.058-i*.003;
   pb.add(loftUV([[5.15-L,r0*.75,r0*.8,0],[5.15-L*.55,r0*.95,r0,0],[5.2,r0,r0*1.05,0]],8,fx[i],cz,false,true),hcol,(x,y)=>{const yb=5.15-L*.5;return y>5.12?VB(ha,'fg'+side+'1',(5.25-y)/.13):y>yb?VB('fg'+side+'1','fg'+side+'2',(yb+.06-y)/.12):V1('fg'+side+'2')},MAT.skin)}
  {const g=ellip(.075,.27,.075,0,0,0,8,8);g.rotateZ(.55);g.rotateX(-s*.25);g.translate(.24,5.33,cz-s*.03);pb.add(g,hcol,V1('tb'+side),MAT.skin)}}
 // legs: work trousers with a little room at the knee, cuffs over boots
 for(const [side,s] of [['L',-1],['R',1]]){const cz=s*HIPZ2,th='th'+side,sh='sh'+side,ft='ft'+side;
  const pc=(x,y,z)=>tint(shade(a.pants,1-.1*sat((HIPZ2-Math.abs(z))/.5)),x,y,z);
  pb.add(loftUV(dense([[3.5,.5,.56,0],[4.4,.57,.66,.03],[5.4,.66,.82,.05],[6.3,.74,.9,0],[6.95,.76,.92,-.02]],.25),16,0,cz,false,false),pc,(x,y)=>y>6.3?VB(th,'root',(y-6.3)/.65*.6):y<3.95?VB(th,sh,(3.95-y)/.4*.5):V1(th),MAT.denim);
  pb.add(loftUV(dense([[.95,.44,.5,0],[1.3,.45,.5,0],[2.2,.47,.53,-.03],[3.0,.49,.55,-.02],[3.55,.51,.57,0]],.3),16,0,cz,false,false),pc,(x,y)=>y>3.15?VB(sh,th,(y-3.15)/.4*.5):y<1.15?VB(sh,ft,(1.15-y)/.3*.4):V1(sh),MAT.denim);
  pb.add(loftUV([[.85,.47,.53,0],[1.1,.48,.54,0]],16,0,cz,false,false),shade(a.pants,.8),VB(sh,ft,.3),MAT.denim);
  // boots: toe box, heel, contrast sole with a little toe spring, laces
  pb.add(ellip(0,0,0,.42,.42,cz,16,12,(x,y,z)=>{const toe=sat(x);return[x*(.98+.1*toe),y*(.42-.12*toe)+(y<0?0:-.05*toe),z*(.43-.06*toe)]}),(x,y,z)=>shade(a.shoe,.85+.25*sat(y-.3)),V1(ft),MAT.leather);
  pb.add(loftUV([[.4,.43,.5,-.05],[1.0,.45,.5,0]],16,0,cz,false,true),a.shoe,V1(ft),MAT.leather);
  pb.add(ellip(0,0,0,.45,.07,cz,16,6,(x,y,z)=>[x*1.12,y*.08+(x>.6?.06*(x-.6)/.4:0),z*.47]),a.sole,V1(ft),MAT.leather);
  for(let k=0;k<3;k++)pb.add(boxG(.05,.04,.28,.62+k*.15,.78-k*.09,cz,0,-.5),'#d8cbb0',V1(ft),MAT.cloth)}
 return pb.build()}

function mkSkel2(SHZ=SHZ2,HIPZ=HIPZ2){const B={};   // SHZ, HIPZ: shoulder and hip spacing (narrower shoulders, wider hips on a woman's body)
 const mk=(n,p,x,y,z)=>{const b=new THREE.Bone();b.position.set(x,y,z);if(p)p.add(b);B[n]=b};
 mk('root',null,0,6.55,0);mk('spine',B.root,0,1.05,0);mk('chest',B.spine,0,1.7,0);mk('neck',B.chest,0,1.45,0);mk('head',B.neck,0,.6,0);
 const hy=6.55+1.05+1.7+1.45+.6;  // absolute height of the head bone
 mk('jaw',B.head,-.05,11.72-hy,0);
 for(const [side,s] of [['L',-1],['R',1]]){const sock=faceAt(.02,s*.38);
  mk('eye'+side,B.head,sock[0]-.055,sock[1]-hy,s*.235);mk('lid'+side,B.head,sock[0]-.055,sock[1]-hy,s*.235);
  mk('ua'+side,B.chest,0,10.35-9.3,s*SHZ);mk('fa'+side,B['ua'+side],0,-2.4,0);mk('ha'+side,B['fa'+side],0,-2.15,0);
  mk('fg'+side+'1',B['ha'+side],0,5.15-5.8,0);mk('fg'+side+'2',B['fg'+side+'1'],0,-.3,0);mk('tb'+side,B['ha'+side],.15,5.6-5.8,s*-.03);
  mk('th'+side,B.root,0,0,s*HIPZ);mk('sh'+side,B['th'+side],0,-3,0);mk('ft'+side,B['sh'+side],0,-3,0)}
 // the eye and eyelid bones need their rest pose remembered (lids start open)
 return B}

const ROOK2={skin:'#d6a58c',hair:'#231c17',iris:'#4a3524',tee:'#24262b',pants:'#4b4034',shoe:'#6a3b22',sole:'#d9cdb4',strap:'#2a2420',bag:'#3a4a3a',stubble:1};
function buildPerson2(look,plaidColors){
 const geo=personGeo2(look),B=mkSkel2(),mats=rookMats(plaidTex(...plaidColors));
 const mesh=new THREE.SkinnedMesh(geo,mats);mesh.add(B.root);mesh.castShadow=true;   // no self-shadowing: the city's shadow map is ~4 texels per head, so it would only add blotches; baked AO does that job
 mesh.updateMatrixWorld(true);mesh.bind(new THREE.Skeleton(BONES2.map(n=>B[n])));
 // a phone that appears in the right hand during calls
 const phone=new THREE.Mesh(new THREE.BoxGeometry(.14,.62,.32),new THREE.MeshStandardMaterial({color:'#111318',roughness:.25,metalness:.4}));
 phone.position.set(.08,-.4,-.13);phone.rotation.set(0,0,.2);phone.visible=false;B.haR.add(phone);
 const g=new THREE.Group();g.add(mesh);
 const blob=new THREE.Mesh(blobPed,blobM);blob.position.y=.05;g.add(blob);
 g.userData={mesh,B,phone,ph:0,t:0,mode:'idle',w:{idle:1},modeT:0,lookYaw:0,lookPitch:0,eyeYaw:0,eyePitch:0,sacc:[0,0],saccT:1,blinkT:2,blink:0,fidgetT:6,fidget:-1,prevTarget:0,sp:0,blob,gun:null,lx:null,lz:null};

 return g}
// geometry, materials and textures are made per build (not cached), so free them when Rook is rebuilt
function disposePerson2(g){const m=g.userData.mesh;m.geometry.dispose();
 for(const mt of m.material){for(const k of ['map','bumpMap'])if(mt[k]&&mt[k]!==weaveBump&&mt[k]!==twillBump&&mt[k]!==hairBump&&mt[k]!==skinBump)mt[k].dispose();mt.dispose()}
 g.userData.phone.geometry.dispose();g.userData.phone.material.dispose()}

/* ---------- animation ---------- */
const ZERO3=[0,0,0];
function newPose(){return{rootY:0,rootZ:0,rootX:0,b:{}}}
const setB=(pose,n,x,y,z)=>{pose.b[n]=[x,y,z]};
const addB=(pose,n,x,y,z)=>{const v=pose.b[n]||(pose.b[n]=[0,0,0]);v[0]+=x;v[1]+=y;v[2]+=z};
const ease=t=>t<=0?0:t>=1?1:t*t*(3-2*t);
// standing: weight shifts slowly from leg to leg, arms hang with soft elbows and curled fingers
function poseIdle(u){const pose=newPose(),t=u.t,s=Math.sin(t*.45),s2=Math.sin(t*.45+.6);
 pose.rootZ=.13*s;pose.rootY=-.04-.03*Math.abs(s);
 setB(pose,'root',.035*s,.05*s2,0);
 setB(pose,'thL',-.035*s,0,.02);setB(pose,'thR',-.035*s,0,.02);
 setB(pose,'shL',0,0,-.05-.09*sat(s));setB(pose,'shR',0,0,-.05-.09*sat(-s));
 setB(pose,'ftL',0,0,.03+.06*sat(s));setB(pose,'ftR',0,0,.03+.06*sat(-s));
 setB(pose,'spine',-.02*s,0,.0);setB(pose,'chest',-.015*s,-.04*s2,0);
 setB(pose,'uaL',.07,.05,.02);setB(pose,'uaR',-.07,-.05,.02);
 setB(pose,'faL',0,-.25,.24);setB(pose,'faR',0,.25,.27);
 setB(pose,'haL',.1,0,.06);setB(pose,'haR',-.1,0,.06);
 setB(pose,'fgL1',-.35,0,0);setB(pose,'fgL2',-.45,0,0);setB(pose,'fgR1',.35,0,0);setB(pose,'fgR2',.45,0,0);
 setB(pose,'tbL',0,0,-.1);setB(pose,'tbR',0,0,-.1);
 // fidget: every so often glance at the watch on the left wrist
 if(u.fidget>=0){const k=ease(u.fidget/.4)*(1-ease((u.fidget-1.6)/.4));
  addB(pose,'uaL',-.25*k,.3*k,.55*k);addB(pose,'faL',0,-.5*k,1.55*k);addB(pose,'haL',0,0,-.3*k);u.lookOverride=k>.2?{local:[1.6,9.2,-.25],k}:null}
 return pose}
function poseWalk(u,run){const pose=newPose(),p=u.ph,a=1,r=run?1:0;
 const L=legPose(p,a,r),R=legPose(p+Math.PI,a,r),s=Math.sin(p),c=Math.cos(p);
 setB(pose,'thL',0,0,L[0]);setB(pose,'shL',0,0,L[1]);setB(pose,'ftL',0,0,L[2]);
 setB(pose,'thR',0,0,R[0]);setB(pose,'shR',0,0,R[1]);setB(pose,'ftR',0,0,R[2]);
 pose.rootY=(.09+.14*r)*Math.cos(2*p)-(.04+.22*r);pose.rootZ=.09*(1-r)*s;
 setB(pose,'root',.04*s*(1-r),-(.11+.05*r)*s,-.05*c);
 setB(pose,'spine',0,0,-(.04+.17*r));setB(pose,'chest',-.03*s,(.19+.1*r)*s,.05*c*.3);
 const sw=(.32+.34*r)*s;
 setB(pose,'uaL',.08+.06*r,.05,-sw+.03);setB(pose,'uaR',-.08-.06*r,-.05,sw+.03);
 setB(pose,'faL',0,-.2,.22+.3*Math.max(0,-s)+1.15*r);setB(pose,'faR',0,.2,.22+.3*Math.max(0,s)+1.15*r);
 setB(pose,'fgL1',-.4-.5*r,0,0);setB(pose,'fgL2',-.5-.6*r,0,0);setB(pose,'fgR1',.4+.5*r,0,0);setB(pose,'fgR2',.5+.6*r,0,0);
 // the head counter-rotates so the eyes stay on the path
 setB(pose,'neck',0,(.11+.05*r)*s*.5-(.19+.1*r)*s*.5,0);setB(pose,'head',0,0,(.04+.1*r)*.5);
 return pose}
// talking: beat gestures on stressed syllables, nods, a slight lean toward the listener
function poseTalk(u){const pose=poseIdle(u),t=u.t;const beat=Math.max(0,Math.sin(t*4.2))**3,b2=Math.max(0,Math.sin(t*2.1+1.3))**2;
 addB(pose,'uaR',-.15,-.35,.35+.12*beat);addB(pose,'faR',0,.35,1.05+.25*beat);addB(pose,'haR',-.25,.3,-.25+.2*beat);
 addB(pose,'fgR1',-.25,0,0);addB(pose,'fgR2',-.3,0,0);
 addB(pose,'uaL',.05,.2,.2*b2);addB(pose,'faL',0,-.2,.6*b2);
 addB(pose,'spine',0,0,-.04);addB(pose,'head',.04*Math.sin(t*1.3),0,.06*beat-.02);
 return pose}
// on the phone: hand to the ear, head tilts into it, free hand on the hip
function posePhone(u){const pose=poseIdle(u),t=u.t;
 setB(pose,'uaR',-.42,-.62,.62);setB(pose,'faR',0,0,2.58);setB(pose,'haR',.25,-.25,-.12);
 setB(pose,'fgR1',.6,0,0);setB(pose,'fgR2',.7,0,0);setB(pose,'tbR',0,0,.3);
 setB(pose,'uaL',.5,.2,-.25);setB(pose,'faL',0,-1.1,.9);setB(pose,'haL',.2,0,0);
 addB(pose,'head',.14,-.12,.05*Math.sin(t*.9));addB(pose,'neck',.06,0,0);
 return pose}
// startled: knees give, arms come up to guard the face, head ducks and turns away
function poseFlinch(u){const pose=newPose(),k=ease(u.modeT/.12),tr=.02*Math.sin(u.t*38);
 pose.rootY=-1.1*k;pose.rootX=-.25*k;
 setB(pose,'thL',0,0,.75*k);setB(pose,'thR',0,0,.6*k);setB(pose,'shL',0,0,-1.25*k);setB(pose,'shR',0,0,-1.05*k);setB(pose,'ftL',0,0,.5*k);setB(pose,'ftR',0,0,.45*k);
 setB(pose,'spine',0,0,-.38*k);setB(pose,'chest',0,.2*k,-.25*k+tr);
 setB(pose,'uaL',.35*k,.4*k,2.0*k);setB(pose,'uaR',-.35*k,-.4*k,2.15*k);
 setB(pose,'faL',0,-.4*k,2.0*k);setB(pose,'faR',0,.4*k,1.9*k);
 setB(pose,'fgL1',-1.2*k,0,0);setB(pose,'fgL2',-1.3*k,0,0);setB(pose,'fgR1',1.2*k,0,0);setB(pose,'fgR2',1.3*k,0,0);
 setB(pose,'neck',0,.25*k,-.2*k);setB(pose,'head',.1*k,.35*k,-.25*k+tr);
 u.squint=k;return pose}
// waving hello: arm out and up, forearm swinging from the elbow
function poseWave(u){const pose=poseIdle(u),t=u.t,w=Math.sin(t*9);
 setB(pose,'uaR',-1.3+.12*w,-1.57,.25);setB(pose,'faR',0,0,1.45+.3*w);setB(pose,'haR',0,0,-.15);
 setB(pose,'fgR1',.05,0,0);setB(pose,'fgR2',.05,0,0);setB(pose,'tbR',0,0,.25);
 addB(pose,'head',.08,0,.06);addB(pose,'chest',-.05,0,0);return pose}
// falling: knees buckle first, then the body pitches forward onto the hands and lies down
function poseFall(u){const pose=newPose(),T=u.modeT,a=ease(T/.3),b=ease((T-.22)/.55),c=ease((T-.75)/.35);
 pose.rootY=-1.9*a-3.6*b;pose.rootX=.8*b+1.2*c;
 setB(pose,'root',0,.3*b,-1.45*b);
 setB(pose,'thL',0,0,(.85*a)*(1-b)+.15*b);setB(pose,'thR',0,0,(.6*a)*(1-b)+.05*b);
 setB(pose,'shL',0,0,-1.5*a*(1-b)-.35*b);setB(pose,'shR',0,0,-1.2*a*(1-b)-.2*b);
 setB(pose,'ftL',0,0,.6*a*(1-b)-.5*b);setB(pose,'ftR',0,0,.5*a*(1-b)-.5*b);
 setB(pose,'spine',0,0,-.3*a*(1-b));setB(pose,'chest',0,0,-.2*a*(1-b));
 setB(pose,'uaL',.4*b,.3*b,1.0*a+1.1*b);setB(pose,'uaR',-.5*b,-.2*b,1.2*a+.6*b);
 setB(pose,'faL',0,0,.6*a+.5*b);setB(pose,'faR',0,0,.5*a+1.2*b);
 setB(pose,'fgL1',-.5,0,0);setB(pose,'fgR1',.5,0,0);
 setB(pose,'neck',0,.5*c,.3*b);setB(pose,'head',0,.7*c,.35*b);
 u.squint=.6*c;return pose}
const POSES={idle:poseIdle,walk:u=>poseWalk(u,false),run:u=>poseWalk(u,true),talk:poseTalk,phone:posePhone,flinch:poseFlinch,wave:poseWave,fall:poseFall};

// lookWorld: a THREE.Vector3 the person should look at (or null)
// speed: measured ground speed (units/s) for walk and run; aim: hold the stun gun out in front
function animPerson2(g,dt,mode,lookWorld,speed,aim){
 const u=g.userData,B=u.B;u.t+=dt;
 if(mode!==u.mode){u.mode=mode;u.modeT=0}else u.modeT+=dt;
 // fade between states instead of snapping
 for(const m of Object.keys(POSES))u.w[m]=(u.w[m]||0)+(((m===mode)?1:0)-(u.w[m]||0))*Math.min(1,dt*(mode==='flinch'?14:6));
 const sp=speed!==undefined?speed:mode==='run'?38:mode==='walk'?13:0;u.sp+=(sp-u.sp)*Math.min(1,dt*5);
 u.ph=(u.ph+u.sp*dt*Math.PI*2/(10+u.sp*.16))%(Math.PI*2);
 if(mode==='idle'){u.fidgetT-=dt;if(u.fidgetT<=0&&u.fidget<0){u.fidget=0}if(u.fidget>=0){u.fidget+=dt;if(u.fidget>2.1){u.fidget=-1;u.fidgetT=7+Math.random()*6;u.lookOverride=null}}}else{u.fidget=-1;u.lookOverride=null}
 u.squint=0;
 // blend every active pose
 const acc={},R={rootY:0,rootZ:0,rootX:0};let wsum=0;
 for(const m of Object.keys(POSES)){const w=u.w[m];if(w<.01)continue;const pose=POSES[m](u);wsum+=w;
  R.rootY+=pose.rootY*w;R.rootZ+=pose.rootZ*w;R.rootX+=pose.rootX*w;
  for(const n in pose.b){const v=pose.b[n],a=acc[n]||(acc[n]=[0,0,0]);a[0]+=v[0]*w;a[1]+=v[1]*w;a[2]+=v[2]*w}}
 for(const n of BONES2){const b=B[n];if(n==='eyeL'||n==='eyeR'||n==='lidL'||n==='lidR')continue;const a=acc[n]||ZERO3;b.rotation.set(a[0]/wsum,a[1]/wsum,a[2]/wsum)}
 B.root.position.set(R.rootX/wsum,6.55+R.rootY/wsum,R.rootZ/wsum);
 // breathing: about 15 breaths a minute, faster after running
 const br=Math.sin(u.t*(1.6+u.sp*.02));B.chest.rotation.z+=.018*br;B.neck.rotation.z-=.014*br;B.uaL.rotation.x-=.01*br;B.uaR.rotation.x+=.01*br;
 // look-at: the eyes jump to the target first, the head follows a beat later
 const alive=mode!=='fall';let tY=0,tP=0;
 const tgt=u.lookOverride?null:lookWorld;
 if(alive&&(tgt||u.lookOverride)){
  const hp=new THREE.Vector3();B.head.getWorldPosition(hp);
  let lx,ly,lz;
  if(u.lookOverride){[lx,ly,lz]=u.lookOverride.local;const inv=new THREE.Vector3(lx,ly,lz);g.localToWorld(inv);lx=inv.x;ly=inv.y;lz=inv.z}else{lx=tgt.x;ly=tgt.y;lz=tgt.z}
  const loc=g.worldToLocal(new THREE.Vector3(lx,ly,lz)),hl=g.worldToLocal(hp.clone());
  const dx=loc.x-hl.x,dy=loc.y-hl.y,dz=loc.z-hl.z;
  tY=Math.max(-1.25,Math.min(1.25,Math.atan2(-dz,dx)));tP=Math.max(-.6,Math.min(.5,Math.atan2(dy,Math.hypot(dx,dz))));
  if(dx<0&&Math.abs(tY)>1.2)tY=Math.sign(tY)*1.2}
 const jump=Math.abs(tY-u.prevTarget);u.prevTarget=tY;if(jump>.35)u.blinkT=Math.min(u.blinkT,.02);   // big gaze shifts come with a blink
 u.lookYaw+=(tY-u.lookYaw)*Math.min(1,dt*3.2);u.lookPitch+=(tP-u.lookPitch)*Math.min(1,dt*3.2);
 B.chest.rotation.y+=.15*u.lookYaw;B.neck.rotation.y+=.35*u.lookYaw;B.head.rotation.y+=.5*u.lookYaw;
 B.neck.rotation.z+=.35*u.lookPitch;B.head.rotation.z+=.55*u.lookPitch;
 // small saccades every half second or so
 u.saccT-=dt;if(u.saccT<=0){u.saccT=.35+Math.random()*1.4;u.sacc=[(Math.random()-.5)*.12,(Math.random()-.5)*.08]}
 const eY=Math.max(-.5,Math.min(.5,(tY-u.lookYaw)+u.sacc[0])),eP=Math.max(-.35,Math.min(.35,(tP-u.lookPitch)+u.sacc[1]));
 u.eyeYaw+=(eY-u.eyeYaw)*Math.min(1,dt*25);u.eyePitch+=(eP-u.eyePitch)*Math.min(1,dt*25);
 for(const s of ['L','R']){B['eye'+s].rotation.set(0,u.eyeYaw,u.eyePitch)}
 // blinking every 2 to 6 seconds; lids follow the eyes up and down
 u.blinkT-=dt;if(u.blinkT<=0){u.blink=.16;u.blinkT=2+Math.random()*4}
 let close=0;if(u.blink>0){u.blink-=dt;close=Math.sin(sat(1-u.blink/.16)*Math.PI)}
 close=Math.max(close,.55*u.squint);if(mode==='fall'&&u.modeT>1)close=.9;
 const open=.28+u.eyePitch*.7;for(const s of ['L','R'])B['lid'+s].rotation.set(0,u.eyeYaw*.3,open-(open+.18)*close);
 // talking moves the jaw with a syllable rhythm
 const env=mode==='talk'?Math.max(0,Math.sin(u.t*13)*.6+Math.sin(u.t*7.3+1)*.5):0;
 B.jaw.rotation.z+=((-.2*env)-B.jaw.rotation.z)*Math.min(1,dt*20);
 // aiming: right arm straight out at the target, left hand up to steady it (as in animPerson)
 if(aim&&alive){B.uaR.rotation.set(0,0,1.5);B.faR.rotation.set(0,0,.05);B.haR.rotation.set(0,0,0);B.uaL.rotation.set(.1,0,.45);B.faL.rotation.set(0,0,.9);B.chest.rotation.y=.12}
 if(u.gun)u.gun.visible=!!aim&&alive;
 if(u.blob)u.blob.visible=u.w.fall<.3;
 u.phone.visible=u.w.phone>.5}
