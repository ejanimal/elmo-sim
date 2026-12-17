/* ======== cars: an original fleet of 14 body types ========
   Each body is a smooth tube through cross-sections: [x, half width, bottom y, top y, top narrowing, squareness].
   belt = bottom of the side windows, roof = roof height, pil = x positions of the window pillars,
   wx = rear and front axle x, wr = wheel radius, wz = how far out the wheels sit. */
const CAR_TYPES={
 coupe:{belt:6.0,roof:9.2,pil:[3.4,-3.2],wx:[-9,9.4],wr:2.75,wz:6.3,bump:'body',secs:[[-14.6,6.4,1.4,5,.1,4],[-14,6.9,.9,5.9,.12,5],[-11,7,.8,6.4,.16,5],[-8,7,.8,7.4,.3,4.5],[-4.5,6.9,.8,8.9,.38,4],[-1.5,6.85,.8,9.2,.38,4],[1.5,6.85,.8,9,.36,4],[4.2,6.95,.8,6.4,.18,5],[10,7,.8,5.6,.12,5],[13.6,6.8,1,5,.1,5],[14.8,6.2,1.5,4.3,.08,4]]},
 lux:{belt:6.8,roof:10.8,pil:[5.2,0,-6.6],wx:[-10.2,10.6],wr:2.9,wz:6.4,bump:'body',chrome:1,secs:[[-16,6.3,1.8,5.6,.1,4],[-15.3,6.9,1.1,6.5,.1,5],[-12.5,7.1,1,6.9,.12,5],[-9.2,7.1,1,7.1,.15,5],[-7.2,7.05,1,10,.3,4.5],[-3,7,1,10.8,.34,4.5],[3,7,1,10.8,.34,4.5],[5.8,7.05,1,7.4,.2,5],[11.5,7.1,1,6.7,.12,5],[15,6.9,1.2,6.1,.12,5],[16.2,6.3,2,5.3,.1,4]]},
 sedan:{belt:6.4,roof:10.3,pil:[4,-.8,-6.2],wx:[-9.4,9.4],wr:2.75,wz:6.05,bump:'dark',secs:[[-15.2,6,1.6,5.2,.1,4],[-14.6,6.6,1,5.9,.1,5],[-12,6.8,.9,6.3,.12,5],[-8.6,6.85,.9,6.5,.15,5],[-6.8,6.8,.9,9.5,.32,4.5],[-3.5,6.75,.9,10.3,.34,4.5],[1.8,6.75,.9,10.3,.34,4.5],[4.6,6.8,.9,7,.2,5],[10,6.85,.9,6.3,.12,5],[13.8,6.7,1.1,5.7,.12,5],[15.1,6.1,1.8,4.9,.1,4]]},
 hatch:{belt:6.6,roof:10.4,pil:[3.8,-3.2,-10.6],wx:[-8.2,8.2],wr:2.5,wz:5.8,bump:'dark',secs:[[-12.6,6.1,1.4,7.4,.14,5],[-12,6.5,1,9.8,.28,5],[-10,6.6,.9,10.4,.32,4.5],[1.6,6.55,.9,10.4,.34,4.5],[4.4,6.6,.9,7.2,.2,5],[9.5,6.6,.9,6.4,.12,5],[12,6.4,1.1,5.8,.1,5],[12.9,5.9,1.8,5,.1,4]]},
 muscle:{belt:6.2,roof:9.8,pil:[2.2,-7.4],wx:[-9.6,10],wr:3,wz:6.4,bump:'chrome',stripe:1,secs:[[-15.4,6.3,1.6,5.4,.08,6],[-14.6,6.8,1,6,.08,6],[-10,6.9,1,6.3,.1,6],[-8,6.9,1,9.4,.3,5],[-3.5,6.8,1,9.8,.32,5],[.2,6.8,1,9.7,.32,5],[2.6,6.9,1,6.6,.14,6],[12,6.9,1,6.1,.08,6],[15.3,6.6,1.4,5.6,.06,7]]},
 super:{belt:5,roof:7.6,pil:[3.8],wx:[-9.6,10],wr:2.9,wz:6.9,bump:'dark',wing:1,intake:1,secs:[[-15,7.2,1.6,5.4,.08,6],[-13.5,7.6,.8,6.2,.12,6],[-9,7.7,.8,6.6,.25,5],[-5.5,7.4,.8,7.4,.45,4],[-1.5,7.2,.8,7.6,.48,4],[2,7.3,.8,6.8,.4,4],[5,7.5,.8,5,.2,5],[11,7.5,.8,4.2,.12,6],[14.6,7,.9,3.4,.1,6],[15.4,6.2,1.4,3,.08,4]]},
 suv:{belt:7.6,roof:12.4,pil:[4.6,-1,-7,-13],wx:[-9.8,9.8],wr:3.2,wz:6.6,bump:'dark',rack:1,secs:[[-15.2,6.4,2.2,7.2,.08,6],[-14.5,6.9,1.8,9.6,.18,6],[-12,7,1.7,12,.2,6],[-2,7,1.7,12.4,.2,6],[3.2,7,1.7,12.2,.2,6],[5.6,7,1.7,8.4,.12,6],[12,7,1.8,7.6,.1,6],[14.6,6.8,2,7,.1,5],[15.3,6.3,2.4,6.2,.08,4]]},
 offroad:{belt:10.4,roof:13.8,pil:[5.2,-2,-8,-13],wx:[-10,10],wr:3.9,wz:7.6,bump:'dark',rack:1,flare:1,secs:[[-15.5,7.8,2.8,9.4,.02,12],[-15,8.2,2.4,9.8,.03,12],[-12,8.3,2.4,13.6,.08,12],[4,8.3,2.4,13.8,.08,12],[6,8.3,2.4,10.4,.04,12],[14.4,8.2,2.6,10,.03,12],[15.4,7.8,3,9.4,.02,12]]},
 pickup:{belt:8.4,roof:12.1,pil:[2.6,-3.8],wx:[-10.4,10.2],wr:3.1,wz:6.6,bump:'chrome',bed:[-15,-4.6],secs:[[-15.5,6.9,2.2,7.6,.03,8],[-15,7.1,2,7.8,.03,8],[-4.5,7.1,2,7.8,.03,8],[-4.2,7,2,12,.12,7],[1.5,7,2,12.1,.12,7],[3.2,7.05,2,8.2,.06,8],[12.5,7.1,2,7.6,.04,8],[14.8,7,2.3,7.2,.03,7],[15.5,6.6,2.8,6.6,.03,6]]},
 classic:{belt:6.6,roof:10.1,pil:[3.6,-7],wx:[-11,11],wr:2.8,wz:6.3,bump:'chrome',chrome:1,fins:1,whitewall:1,twoTone:1,secs:[[-17,6.6,2.2,5.6,.06,6],[-16.2,7.2,1.6,6.2,.06,7],[-10,7.3,1.6,6.4,.06,7],[-7.5,7.3,1.6,9.6,.28,5],[-1,7.2,1.6,10.1,.3,5],[2.5,7.2,1.6,9.9,.3,5],[4.6,7.3,1.6,6.8,.1,7],[13,7.3,1.6,6.4,.06,7],[16.4,7,1.8,5.8,.05,6],[17.2,6.4,2.4,5,.05,5]]},
 hotrod:{belt:8.7,roof:11.6,pil:[-.4,-5],wx:[-8.6,9.6],wr:3.3,wrF:2.5,wz:6.4,bump:'chrome',exposed:1,secs:[[-12,4.6,3.2,8.2,.05,6],[-11.5,4.9,2.8,10.8,.1,6],[-4,4.9,2.8,11.6,.15,5],[-1.5,4.9,2.8,11.4,.15,5],[0,4.8,2.8,8.6,.08,6],[11.5,3.6,3.6,8.2,.06,6],[13,3.2,4,7.8,.05,5]]},
 wagon:{belt:6.4,roof:10.3,pil:[4,-1,-7,-13.6],wx:[-9.6,9.4],wr:2.75,wz:6.05,bump:'dark',rack:1,secs:[[-15.4,6.4,1.6,6.6,.1,5],[-14.8,6.8,1,9.6,.25,5],[-13.4,6.9,.9,10.3,.32,4.5],[1.8,6.75,.9,10.3,.34,4.5],[4.6,6.8,.9,7,.2,5],[10,6.85,.9,6.3,.12,5],[13.8,6.7,1.1,5.7,.12,5],[15.1,6.1,1.8,4.9,.1,4]]},
 micro:{belt:7,roof:10.2,pil:[3.8,-2.5,-9.4],wx:[-6.8,6.6],wr:2.3,wz:5.4,bump:'dark',secs:[[-10.2,6,1.6,7.8,.15,5],[-9.6,6.2,1.1,9.8,.3,4.5],[1.5,6.2,1.1,10.2,.32,4.5],[4.5,6.2,1.1,7,.18,5],[9.4,6.1,1.3,6,.12,5],[10.3,5.6,2,5.2,.1,4]]},
 van:{belt:7.8,roof:12.6,pil:[7,1.5,-5,-11.8],wx:[-9.6,9.6],wr:2.9,wz:6.3,bump:'dark',secs:[[-14.8,6.8,1.6,8,.08,6],[-14.2,7,1.2,11.8,.18,6],[-12,7.1,1.2,12.6,.2,6],[4,7.1,1.2,12.6,.2,6],[8,7.1,1.2,9,.15,6],[13.4,7,1.3,7.6,.1,6],[15,6.6,1.8,6.6,.08,5]]}};
const FLEET=['sedan','coupe','lux','hatch','suv','muscle','super','wagon','micro','van','pickup','offroad','classic','hotrod','sedan','lux','suv','hatch'];
const PAINT=['#c9c9c7','#8d8f93','#2b2d31','#0e0f11','#f2f2ef','#b3121b','#e6c21a','#7fae2a','#e07a1c','#1d4fa3','#5a3a2a','#556650','#24405e','#b8a47a','#6b1a2a','#3a6e8a'];
const RIMS=['#b9bdc4','#1b1c1f','#9a8452','#d8dade'];
// smooth in-between cross-sections so details like seams and pillars have room to show
function denseSecs(secs,step){const out=[];for(let i=0;i<secs.length-1;i++){const a=secs[i],b=secs[i+1],n=Math.max(1,Math.ceil((b[0]-a[0])/step));
 for(let k=0;k<n;k++){const t=k/n;out.push(a.map((v,j)=>v+(b[j]-v)*t))}}out.push(secs[secs.length-1]);return out}
// The body as one tube. Triangles that are all glass are put last (geometry.userData.glass: their index range),
// so the mesh can draw them with a glass material; everything else uses the paint material.
function carLoft(secs,seg,colFn,glassCol){const pos=[],col=[],idx=[],S=secs.length,isGlass=[];
 for(const [x,w,y0,y1,tp,pw] of secs){const yc=(y0+y1)/2,hh=(y1-y0)/2;
  for(let j=0;j<seg;j++){const t=j/seg*Math.PI*2,c=Math.cos(t),s=Math.sin(t),ez=Math.sign(c)*Math.pow(Math.abs(c),2/pw),ey=Math.sign(s)*Math.pow(Math.abs(s),2/pw);
   const y=yc+hh*ey,z=w*ez*(1-tp*Math.max(0,ey));pos.push(x,y,z);const cc=colFn(x,y,z,w,y1,ey),k=tc(cc),glassy=cc===glassCol;
   // the lower body is darker (shadow from the road and the dirt the wheels throw up), glass excepted
   const ao=glassy?1:.68+.32*Math.min(1,Math.max(0,(ey+.55)/.9));col.push(k.r*ao,k.g*ao,k.b*ao);isGlass.push(glassy)}}
 for(let k=0;k<S-1;k++)for(let j=0;j<seg;j++){const a=k*seg+j,b=k*seg+(j+1)%seg,c=a+seg,d=b+seg;idx.push(a,c,b,b,c,d)}
 for(const [k,front] of [[0,false],[S-1,true]]){const s=secs[k],ci=pos.length/3,o=k*seg;pos.push(s[0],(s[2]+s[3])/2,0);const kk=tc(colFn(s[0],(s[2]+s[3])/2,0,s[1],s[3]));col.push(kk.r,kk.g,kk.b);
  for(let j=0;j<seg;j++)front?idx.push(ci,o+(j+1)%seg,o+j):idx.push(ci,o+j,o+(j+1)%seg)}
 const paintTris=[],glassTris=[];for(let i=0;i<idx.length;i+=3){const t=[idx[i],idx[i+1],idx[i+2]];(isGlass[t[0]]&&isGlass[t[1]]&&isGlass[t[2]]?glassTris:paintTris).push(...t)}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));g.setIndex(paintTris.concat(glassTris));g.computeVertexNormals();
 g.userData.glass=[paintTris.length,glassTris.length];return g}
const cylX=(r,w,x,y,z,c,seg)=>ensureC(new THREE.CylinderGeometry(r,r,w,seg||18).rotateX(Math.PI/2).translate(x,y,z),c);
const bx=(w,h,d,x,y,z,c)=>ensureC(new THREE.BoxGeometry(w,h,d).translate(x,y,z),c);
function wheel(x,z,r,wdt,rim,ww){const s=Math.sign(z),P=[cylX(r,wdt,x,r,z,'#121315'),cylX(r*.64,wdt+.12,x,r,z+s*.02,'#2a2b2e',14),cylX(r*.6,.3,x,r,z+s*(wdt/2+.02),rim,14),cylX(r*.2,.5,x,r,z+s*(wdt/2+.1),'#4a4d52',8)];
 for(let k=0;k<5;k++){const a=k/5*Math.PI*2,g=new THREE.BoxGeometry(r*1.05,.28,.18);g.rotateZ(a);g.translate(x,r,z+s*(wdt/2+.16));P.push(ensureC(g,rim))}
 if(ww)P.push(cylX(r*.8,wdt+.06,x,r,z+s*.01,'#e8e6de',16));
 const side=new THREE.TorusGeometry(r*.8,r*.2,5,18);side.translate(x,r,z+s*(wdt/2-r*.12));P.push(ensureC(side,'#1a1b1d'));   // the tyre's rounded sidewall
 const lug=cylX(r*.08,.2,0,0,0,'#d0d3d8',6);for(let k=0;k<5;k++){const a=k/5*Math.PI*2+.6,g=lug.clone();g.translate(x+Math.cos(a)*r*.32,r+Math.sin(a)*r*.32,z+s*(wdt/2+.22));P.push(g)}lug.dispose();   // lug nuts
 return P}
// how wide the body is at a point along it (from the cross-sections)
function widthAt(secs,x){for(let i=1;i<secs.length;i++)if(x<=secs[i][0]){const a=secs[i-1],b=secs[i],t=(x-a[0])/((b[0]-a[0])||1);return a[1]+(b[1]-a[1])*t}return secs[secs.length-1][1]}
const CCACHE={};
function carParts(c){
 const kind=c.taxi?'taxi':c.kind==='cop'?'cop':c.kind==='ems'?'ems':'car',h=Math.imul(c.id,2654435761)>>>0;
 const type=kind==='ems'?'van':kind==='taxi'?(c.id%3===0?'van':'sedan'):kind==='cop'?(c.id%4===0?'suv':'sedan'):FLEET[h%FLEET.length];
 const T_=CAR_TYPES[type];let paint=kind==='ems'?'#f2f2ee':kind==='taxi'?'#f2c230':kind==='cop'?'#e9edf3':PAINT[(h>>>6)%PAINT.length];
 if(type==='hotrod')paint=['#1a1a1c','#5a5c5e','#7a1a14'][(h>>>9)%3];
 if(type==='classic')paint=['#b3121b','#3a8a8a','#e8d8b0','#2a3a6a','#c45a7a'][(h>>>9)%5];
 const rim=type==='classic'||type==='hotrod'?'#d8dade':RIMS[(h>>>12)%RIMS.length],key=type+'|'+kind+'|'+paint+'|'+rim;
 if(CCACHE[key])return CCACHE[key];
 const xsec=T_.secs,fx=xsec[xsec.length-1][0],bkx=xsec[0][0],glass='#121820',dark='#18191b',chrome='#c4c8ce',hy=type==='super'?3.2:type==='offroad'||type==='suv'||type==='pickup'?5.8:type==='hotrod'?6.5:4.3;
 const bumpCol=T_.bump==='chrome'?chrome:T_.bump==='dark'?'#202124':paint;
 const colFn=(x,y,z,w,top,ey)=>{const az=Math.abs(z);
  if(y<T_.wr*.55&&!T_.exposed)return dark;
  for(const ax of T_.wx)if(y<T_.wr*1.55&&Math.abs(x-ax)<T_.wr*1.2&&az>w*.66)return'#0c0c0d';
  if(y>T_.belt){const roof=ey>.92&&y>T_.belt+1.2;if(roof)return T_.twoTone?'#f2efe6':kind==='cop'?'#e9edf3':paint;
   for(const p of T_.pil)if(Math.abs(x-p)<.55)return T_.chrome||kind==='cop'?'#16171a':paint;return glass}
  if(T_.chrome&&y>T_.belt-.28)return chrome;
  if(x>fx-.9&&y<hy+1.2&&az<w*.42&&y>hy-1.6)return'#0e0f10';
  if(x>fx-.9&&y<hy-.9)return bumpCol;if(x<bkx+.9&&y<hy-.6)return bumpCol;
  if(x<bkx+.6&&y>hy-.2&&y<hy+1.3&&az>w*.45)return'#6a0f14';
  if(x>fx-.6&&y>hy-.5&&y<hy+.8&&az>w*.5)return'#c8ccd0';
  for(const p of T_.pil)if(Math.abs(x-(p-.2))<.1&&y>T_.wr*.8&&az>w*.6)return shade(paint,.55);
  if(kind==='taxi'&&y>4.5&&y<5.2)return(Math.floor((x+40)/1.4)+Math.floor((y-4.5)/.35))%2?'#151515':'#f4f4f0';
  if(kind==='cop'){if(y>4.1&&y<5.3)return'#1b2d6a';if(y<4.1&&x>-7&&x<5)return'#15161a'}
  if(T_.stripe&&az<1.4&&ey>.92)return'#f2f2f2';
  return paint};
 const pieces=[carLoft(denseSecs(xsec,.6),52,colFn,glass)],[g0,gn]=pieces[0].userData.glass;
 const wl=T_.wx[1]-T_.wx[0];void wl;
 for(const [i,x] of T_.wx.entries()){const r=i===1&&T_.wrF?T_.wrF:T_.wr;for(const z of [-T_.wz,T_.wz])pieces.push(...wheel(x,z,r,type==='offroad'?3.2:2.3,rim,T_.whitewall))}
 const mid=xsec[Math.floor(xsec.length/2)],mw=mid[1];
 for(const s of [-1,1])pieces.push(bx(1.4,.8,.7,T_.pil[0]-.6,T_.belt+.7,s*(mw*.92+.45),kind==='cop'?'#15161a':paint));
 pieces.push(bx(.15,1.2,3.4,fx+.08,hy-1.5,0,'#ecece6'),bx(.15,1.2,3.4,bkx-.08,hy-.2,0,'#ecece6'));
 pieces.push(ensureC(new THREE.CylinderGeometry(.45,.45,1.6,8).rotateZ(Math.PI/2).translate(bkx-.2,1.6,-(mw*.55)),'#55585e'));
 if(kind==='taxi')pieces.push(bx(4,1.6,6,-2,T_.roof+.8,0,'#fff2a8'),bx(4.1,.4,6.1,-2,T_.roof+.1,0,'#1a1a1a'));
 if(kind==='ems')for(const s of [-1,1])pieces.push(bx(xsec[xsec.length-1][0]-xsec[0][0]-2,1.3,.2,(xsec[xsec.length-1][0]+xsec[0][0])/2,T_.belt-1.4,s*(mw+.12),'#c8202c'));   // the ambulance's red stripe
 if(T_.wing)pieces.push(bx(3,.35,12.6,bkx+1.8,7.2,0,dark),bx(.6,1.8,.5,bkx+2,6.2,-4.2,dark),bx(.6,1.8,.5,bkx+2,6.2,4.2,dark));
 if(T_.intake)for(const s of [-1,1])pieces.push(bx(5,1.8,.2,-3,3.6,s*7.45,'#0c0c0d'));
 if(T_.rack&&kind!=='cop')for(const s of [-1,1])pieces.push(bx(14,.45,.45,-3,T_.roof+.4,s*mw*.6,'#1e1f22'));
 if(T_.flare)for(const ax of T_.wx)for(const s of [-1,1])pieces.push(bx(T_.wr*2.6,.9,1.4,ax,T_.wr*2.05,s*(T_.wz-.2),'#1a1b1d'));
 if(T_.bed){const [b0,b1]=T_.bed;pieces.push(bx(b1-b0-.6,.25,12.4,(b0+b1)/2,7.75,0,'#141416'));for(const s of [-1,1])pieces.push(bx(b1-b0,1.1,.5,(b0+b1)/2,8.3,s*6.85,paint));pieces.push(bx(.5,1.1,13.6,b0+.25,8.3,0,paint))}
 if(T_.fins)for(const s of [-1,1]){const g=new THREE.BoxGeometry(7,1.6,.5);g.rotateZ(.18);g.translate(-13.6,7,s*6.7);pieces.push(ensureC(g,paint))}
 if(T_.exposed){pieces.push(bx(3.6,4.6,6.6,12.4,5.4,0,'#1a1a1a'));for(let k=0;k<6;k++)pieces.push(bx(.2,4,.4,14.3,5.4,-2.5+k,chrome));
  for(const [i,x] of T_.wx.entries())for(const s of [-1,1]){const r=i===1?T_.wrF:T_.wr;pieces.push(bx(r*2.3,.5,2.9,x,2*r+.5,s*T_.wz,paint));for(const e of [-1,1]){const g=new THREE.BoxGeometry(r*1.1,.5,2.9);g.rotateZ(e*.75);g.translate(x+e*r*1.45,r*1.55+.3,s*T_.wz);pieces.push(ensureC(g,paint))}}
  for(const s of [-1,1])pieces.push(bx(1.2,1.5,1.5,13.4,7.6,s*2.4,chrome))}
 // small parts that make it read as a real car: door handles behind each pillar, wipers at the foot of the
 // windscreen, grille bars, mirror arms with glass, a rocker trim strip along the sill, an aerial on some
 const trimCol=T_.chrome||T_.bump==='chrome'?chrome:'#1c1d20';
 if(!T_.exposed){T_.pil.slice(0,-1).forEach(p=>{const x=p-1.7,w=widthAt(xsec,x);for(const s of [-1,1])pieces.push(bx(1.3,.32,.3,x,T_.belt-1.1,s*(w+.12),trimCol))});
  if(T_.pil.length===1)for(const s of [-1,1])pieces.push(bx(1.3,.32,.3,T_.pil[0]-3,T_.belt-1.1,s*(widthAt(xsec,T_.pil[0]-3)+.12),trimCol));
  for(const zz of [-1.6,1.8]){const g=new THREE.BoxGeometry(.22,.18,4.6);g.rotateY(zz>0?.25:.15);g.translate(T_.pil[0]+.9,T_.belt+.35,zz);pieces.push(ensureC(g,'#101113'))}
  const gw=Math.min(mw*.42,3.4);for(let k=0;k<3;k++)pieces.push(bx(.3,.22,gw*2,fx-.55,hy-1.1+k*.75,0,T_.bump==='chrome'?chrome:'#2a2c30'));
  for(const s of [-1,1]){pieces.push(bx(.7,.25,.9,T_.pil[0]-.3,T_.belt+.45,s*(mw*.92-.1),kind==='cop'?'#15161a':paint),bx(.1,.65,.9,T_.pil[0]-.95,T_.belt+.7,s*(mw*.92+.45),'#7d93a8'));
   const sill=new THREE.BoxGeometry(Math.max(1,T_.wx[1]-T_.wx[0]-T_.wr*2.6),.5,.35);sill.translate((T_.wx[0]+T_.wx[1])/2,T_.wr*.75,s*(widthAt(xsec,(T_.wx[0]+T_.wx[1])/2)-.05));pieces.push(ensureC(sill,trimCol))}
  if(type==='sedan'||type==='lux'||type==='wagon'||kind==='cop')pieces.push(ensureC(new THREE.CylinderGeometry(.05,.09,4.5,4).rotateZ(.25).translate(bkx+5,T_.roof+1.6,-2.5),'#111'))}
 const lz=Math.min(mw*.7,4.6);
 const lights=T_.exposed?merge([bx(.3,.3,.3,13.9,7.6,-2.4,'#fff6cc'),bx(.3,.3,.3,13.9,7.6,2.4,'#fff6cc')]):merge([colBox(.45,type==='super'?.55:1,type==='lux'||type==='super'?3.2:2.6,fx-.1,hy,-lz,'#fff6cc'),colBox(.45,type==='super'?.55:1,type==='lux'||type==='super'?3.2:2.6,fx-.1,hy,lz,'#fff6cc')]);
 if(!T_.exposed)for(const s of [-1,1])pieces.push(bx(.3,(type==='super'?.55:1)+.5,(type==='lux'||type==='super'?3.2:2.6)+.5,fx-.3,hy,s*lz,'#d8dce0'));
 const tails=merge([colBox(.45,1.1,2.8,bkx+.1,hy+.4,-lz,'#ffffff'),colBox(.45,1.1,2.8,bkx+.1,hy+.4,lz,'#ffffff')]);
 const body=merge(pieces),nTri=body.index.count;
 body.addGroup(0,g0,0);body.addGroup(g0,gn,1);body.addGroup(g0+gn,nTri-g0-gn,0);     // paint, glass, the rest of the parts
 return CCACHE[key]={body,lights,tails,top:T_.roof,paint,belt:T_.belt,wr:T_.wr,glass:new THREE.Color(glass),fx,bkx,hy}}
// Car paint: a coloured base under a clear lacquer coat that mirrors the sky and street sharply, like real paint
// (userData.env keeps sky-post.js from turning its reflections down with the other materials).
const carMat=new THREE.MeshPhysicalMaterial({vertexColors:true,roughness:.42,metalness:.2,clearcoat:1,clearcoatRoughness:.06,envMapIntensity:1.1}),
 carGlassMat=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.06,metalness:.75,envMapIntensity:1.6}),   // windows: smooth, they mirror the sky
 CAR_MATS=[carMat,carGlassMat],wreckMat=new THREE.MeshStandardMaterial({color:'#17181b',roughness:.95});
carMat.userData.env=1.1;
const headM=new THREE.MeshBasicMaterial({vertexColors:true}),tailOn=new THREE.MeshBasicMaterial({color:'#ff3030'}),tailOff=new THREE.MeshBasicMaterial({color:'#6b1a1a'});
const coneM=new THREE.MeshBasicMaterial({map:glowTex,color:'#ffe9b0',transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false});
const coneG=new THREE.PlaneGeometry(60,32).rotateX(-Math.PI/2);
const barR=new THREE.MeshBasicMaterial({color:'#ff2030'}),barB=new THREE.MeshBasicMaterial({color:'#3050ff'});
const spR=new THREE.SpriteMaterial({map:glowTex,color:'#ff2030',blending:THREE.AdditiveBlending,transparent:true,depthWrite:false});
const spB=new THREE.SpriteMaterial({map:glowTex,color:'#4060ff',blending:THREE.AdditiveBlending,transparent:true,depthWrite:false});
const BAR_GEO=new THREE.BoxGeometry(2.4,1.1,3.6);
// Number plates: one texture with 8 made-up plates; each car shows one of them (from its id), front and back.
const PLATE_N=8,plateMat=(()=>{const c=cvs(256,64*PLATE_N/2),g=c.getContext('2d'),r=rng(1312),L='ABCDEFGHJKLMNPRSTUVWXYZ';
 for(let i=0;i<PLATE_N;i++){const x=(i%2)*128,y=(i>>1)*64;g.fillStyle='#f4f1e6';g.fillRect(x+2,y+2,124,60);g.fillStyle='#e8a02a';g.fillRect(x+2,y+2,124,10);
  g.fillStyle='#1b2f6a';g.font='bold 9px Arial';g.textAlign='center';g.fillText('NEW YORK',x+64,y+11);
  let t='';for(let k=0;k<3;k++)t+=L[r()*L.length|0];t+='-';for(let k=0;k<4;k++)t+=r()*10|0;
  g.font='bold 26px "Arial Narrow",Arial,sans-serif';g.fillText(t,x+64,y+44);g.font='8px Arial';g.fillText('EMPIRE STATE',x+64,y+58)}
 return new THREE.MeshStandardMaterial({map:new THREE.CanvasTexture(c),roughness:.5,metalness:.2})})();
const PLATE_GEO=Array.from({length:PLATE_N},(_,i)=>{const g=new THREE.PlaneGeometry(3.3,1.1),uv=g.attributes.uv,u0=(i%2)*.5,v0=1-((i>>1)+1)/(PLATE_N/2);
 for(let k=0;k<uv.count;k++)uv.setXY(k,u0+uv.getX(k)*.5,v0+uv.getY(k)/(PLATE_N/2));return g});
function buildCar(c){
 const p=carParts(c),g=new THREE.Group(),body=new THREE.Mesh(p.body,CAR_MATS);body.castShadow=true;body.receiveShadow=true;g.add(body);
 const hl=new THREE.Mesh(p.lights,headM),tl=new THREE.Mesh(p.tails,tailOff),cone=new THREE.Mesh(coneG,coneM);cone.position.set(40,.5,0);g.add(hl,tl,cone);
 const blob=new THREE.Mesh(blobCar,blobM);blob.position.y=.06;g.add(blob);
 const pg=PLATE_GEO[c.id%PLATE_N];
 for(const [x,y,ry] of [[p.fx+.2,p.hy-1.5,Math.PI/2],[p.bkx-.2,p.hy-.2,-Math.PI/2]]){const m=new THREE.Mesh(pg,plateMat);m.position.set(x,y,0);m.rotation.y=ry;g.add(m)}
 const ud={body,hl,tl,cone,wrecked:false};
 if(c.kind==='cop'||c.kind==='ems'){const bg=BAR_GEO,r=new THREE.Mesh(bg,barR),bl=new THREE.Mesh(bg,c.kind==='ems'?barR:barB);r.position.set(-2.5,p.top+.55,-2.2);bl.position.set(-2.5,p.top+.55,2.2);g.add(r,bl);
  const s1=new THREE.Sprite(spR),s2=new THREE.Sprite(spB);s1.scale.setScalar(40);s2.scale.setScalar(40);s1.position.set(-2.5,p.top+3,-2.2);s2.position.set(-2.5,p.top+3,2.2);g.add(s1,s2);ud.s1=s1;ud.s2=s2}
 g.userData=ud;return g}
