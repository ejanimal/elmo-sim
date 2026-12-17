/* ======== everyone else on Rook's body: pedestrians, police, clerks ========
 The same construction as Rook in render/person-v2.js (real proportions, sculpted face with eyes and lids, hands
 with fingers, the same skeleton plus face and finger bones), dressed from the outfit lists (ARCH in
 render/outfits.js, COPS in render/person-rig.js), with a female body shape for outfits marked f.
 The bone names match the older rig, so animPerson, the ragdoll and the crawl (person-rig.js, ragdoll.js) drive
 these bodies unchanged. A body is a bit lighter than Rook's (fewer segments), geometry is cached per outfit and skin
 tone and shared, and all of them share one set of materials, so a crowd costs little more than the old models. */
// Shoulders slope down from the neck (the trapezius), so the top rings narrow sooner than a box would.
const PRO_F2=[[6.0,1.32,.92,0],[6.6,1.45,.97,-.04],[7.2,1.3,.86,0],[7.75,1.06,.76,.02],[8.4,1.12,.82,.04],[9.0,1.22,1.0,.1],[9.5,1.26,.98,.08],[10.05,1.33,.82,0],[10.34,1.18,.64,-.04],[10.56,.9,.54,-.04],[10.8,.53,.48,-.03]];
const PRO2C=PRO2.slice(0,-4).concat([[10.12,1.52,.84,0],[10.4,1.36,.68,-.05],[10.62,1.02,.58,-.05],[10.88,.6,.52,-.03]]);
const SHZ_F2=1.3;
const IRIS=['#3a2616','#4a3524','#2a3a4a','#3a4a2a','#1e1410','#5a6a7a'];
// materials shared by the whole crowd (no plaid: shirts are plain cloth)
const CROWD_MATS=(()=>{const M=o=>new THREE.MeshStandardMaterial(Object.assign({vertexColors:true,skinning:true,metalness:0},o));
 const cloth=rimPatch(M({roughness:.92,bumpMap:weaveBump,bumpScale:.007}),.22,0);
 return[rimPatch(M({roughness:.55,bumpMap:skinBump,bumpScale:.01}),.32,.03),cloth,cloth,
  rimPatch(M({roughness:.55,bumpMap:hairBump,bumpScale:.012,side:THREE.DoubleSide}),.15,0),M({roughness:.08}),
  rimPatch(M({roughness:.5,side:THREE.DoubleSide}),.1,0),rimPatch(M({roughness:.85,bumpMap:twillBump,bumpScale:.03}),.18,0),M({roughness:.9})]})();

// The outfit palette's skin tones were picked for the old flat-shaded people; on these bodies, lit like Rook, they
// read as orange. Pull each toward a neutral of the same brightness, as real skin is.
function natSkin(sk){const c=tc(sk),l=c.r*.3+c.g*.59+c.b*.11;return'#'+c.clone().lerp(new THREE.Color(l*1.02,l*.93,l*.88),.42).getHexString()}
function crowdGeo(a,skin){
 const sk=natSkin(skin);
 const F=!!a.f,pr=F?PRO_F2:PRO2C,SHZ=F?SHZ_F2:SHZ2,HIPZ=F?.76:HIPZ2,pb=new PB2(),hc=a.hair||'#111';
 const coat=a.coat,top=coat||a.top,inner=a.inner||(coat?a.top:null),slc=a.slc||top,lower=a.skirt?a.skirt:a.pants;
 const iris=a.eye||IRIS[(sk.charCodeAt(2)+hc.charCodeAt(2))%IRIS.length];
 // face shape: a smaller nose than Rook's, varied a little per person, and a squarer jaw on men
 const hv=((sk.charCodeAt(3)+hc.charCodeAt(hc.length-1)+String(top).charCodeAt(2))%7)/6,NZ=F?.48+.1*hv:.55+.15*hv,JW=F?.03:.07+.05*hv,
  fA=(y,z)=>faceAt(y,z,NZ,JW);
 const ao=(x,y,z)=>{let k=1;const az=Math.abs(z);
  k*=1-.32*gs2(y-9.85,.35)*gs2(az-1.12,.18);k*=1-.35*gs2(y-10.85,.18)*sat((x+.1)/.4);
  k*=1-.3*gs2(y-6.1,.35)*gs2(az,.4);k*=1-.18*sat((.35-y)/.35);return k};
 const tint=(c,x,y,z)=>shade(c,ao(x,y,z));
 const spineW=(x,y,z)=>y<6.95?V1('root'):y<7.95?VB('root','spine',y-6.95):y<8.7?V1('spine'):y<9.3?VB('spine','chest',(y-8.7)/.6):V1('chest');
 // torso: shirt or jacket above the waist (an open jacket shows the shirt in a V), trousers or skirt below
 const torsoCol=(x,y,z)=>{
  if(y<7.0)return tint(coat?coat:lower,x,y,z);
  if(a.bare&&!(a.f&&y>8.55&&y<9.75))return tint(sk,x,y,z);          // a bare chest, or a swimsuit top
  if(a.belt&&y<7.25&&!coat)return a.belt;
  if(y>10.55&&!a.collar&&!a.tac)return tint(sk,x,y,z);
  const r=profAt(pr,y),front=x>r[3]+.15,open=.16+.3*sat((y-8)/2.4);
  if(a.vest&&y>7.4&&y<10.35&&!(front&&Math.abs(z)<open*.7&&y>9.6))return tint(a.vest,x,y,z);
  if(inner&&front&&Math.abs(z)<open&&y>7.9)return tint(inner,x,y,z);
  return tint(top,x,y,z)};
 pb.add(loftUV(dense(pr,.25),24,0,0,true,true),torsoCol,spineW,MAT.cloth);
 if(a.tac)pb.add(loftUV(grow(pr,7.6,10.3,.12),24,0,0,false,false),(x,y,z)=>tint(a.vest,x,y,z),spineW,MAT.denim);
 // a skirt or a long coat flares out from the waist
 if(a.skirt)pb.add(loftUV([[7.15,1.34,.98,0],[6.3,1.5,1.1,0],[5.2,1.62,1.22,0],[4.5,1.68,1.28,0]],24,0,0,false,false),(x,y,z)=>tint(a.skirt,x,y,z),V1('root'),MAT.cloth);
 if(coat)pb.add(loftUV([[7.3,1.42,.98,0],[6.0,1.56,1.12,0],[4.3,1.7,1.28,0]],24,0,0,false,false),(x,y,z)=>{const r=profAt(pr,7);return x>r[3]+.4&&Math.abs(z)<.22?tint(inner||top,x,y,z):tint(coat,x,y,z)},V1('root'),MAT.cloth);
 // collar, tie, badge, chest prints, radio, backpack
 if(a.collar){const g=loftUV([[10.55,.8,.66,-.06],[10.82,.66,.6,-.02],[11.05,.58,.56,0]],20,0,0,false,false),p=g.attributes.position;
  for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i);if(x>.25&&Math.abs(z)<.3){p.setZ(i,Math.sign(z||1)*.3);p.setY(i,p.getY(i)-.25*(x-.25))}}
  g.computeVertexNormals();pb.add(g,a.collar,VB('chest','neck',.3),MAT.cloth)}
 const fz=y=>frontAt(pr,y);
 if(a.tie){pb.add(boxG(.1,.18,.2,fz(10.3)+.05,10.3,0),shade(a.tie,.8),V1('chest'),MAT.cloth);pb.add(boxG(.05,1.6,.24,fz(9.4)+.06,9.45,0,0,.12),a.tie,V1('chest'),MAT.cloth)}
 if(a.badge)pb.add(boxG(.05,.28,.22,fz(9.7)+.06+(a.tac?.12:0),9.7,-.72),a.badge,V1('chest'),MAT.leather);
 if(a.radio)pb.add(boxG(.25,.5,.2,fz(9.9)+.12,9.9,.75),'#151518',V1('chest'),MAT.leather);
 if(a.jersey)pb.add(boxG(.04,.8,.7,fz(9.0)+.03,9.0,0),a.jersey,V1('chest'),MAT.cloth);
 if(a.stripe)a.stripe.forEach((c,i)=>pb.add(boxG(.04,2.2,.2,fz(9)+.03,9.0,(i-(a.stripe.length-1)/2)*.5),c,V1('chest'),MAT.cloth));
 if(a.bag)pb.add(loftUV([[7.6,.62,.32,-1.28],[8.2,.7,.38,-1.32],[9.6,.7,.38,-1.32],[10.0,.6,.3,-1.25]],14,0,0,true,true),(x,y,z)=>tint(a.bag,x,y,z),V1('chest'),MAT.denim);
 // neck and head (the head shape is Rook's; skin colour varies over the face like real skin)
 pb.add(loftUV([[10.55,F?.42:.5,F?.44:.52,0],[10.95,F?.38:.45,F?.4:.47,.05],[11.4,F?.36:.42,F?.38:.45,.09]],12,0,0,false,false),(x,y,z)=>tint(shade(sk,.97),x,y,z),(x,y)=>y<11?VB('chest','neck',(y-10.55)/.45*.7+.15):VB('neck','head',(y-11)/.5),MAT.skin);
 const jawW=(x,y,z)=>{const ux=(x-HEADC.x)/.78,uy=(y-HEADC.y)/.9;return VB('head','jaw',sat((-.45-uy)/.3)*sat((ux+.35)/.5))};
 const beard=a.beard==='full'?.75:a.beard==='stubble'?.3:0;
 const headCol=(x,y,z)=>{const ux=(x-HEADC.x)/.78,uy=(y-HEADC.y)/.9,uz=z/.62;let c=sk;
  c=lerpC(c,'#c0504a',(F?.2:.14)*gs2(uy+.2,.18)*gs2(Math.abs(uz)-.5,.18)*sat(ux*2));
  c=lerpC(c,'#c0504a',.16*gs2(uy+.32,.1)*gs2(uz,.12)*sat(ux));
  c=lerpC(c,shade(sk,.8),.4*gs2(uy+.08,.06)*gs2(Math.abs(uz)-.27,.1)*sat(ux));
  if(beard){const b=sat((-.28-uy)/.15)*sat((ux+.3)/.3)*(1-gs2(uy+.6,.07)*gs2(uz,.3)*sat(ux));c=lerpC(c,hc,beard*b*(.85+.3*hash3(x*9,y*9,z*9)))}
  return shade(c,ao(x,y,z))};
 {const g=new THREE.SphereGeometry(1,40,30),p=g.attributes.position;   // fine enough for the nose and lips to keep their shape
  for(let i=0;i<p.count;i++){const q=headPt(p.getX(i),p.getY(i),p.getZ(i),NZ,JW),k=F?.95:1;p.setXYZ(i,q[0]*k+HEADC.x,(q[1]+(F&&q[1]<-.3?.04:0))*k+HEADC.y,q[2]*(F?.96:1))}
  g.computeVertexNormals();pb.add(g,headCol,jawW,MAT.skin)}
 const ER=.105;
 for(const [side,s] of [['L',-1],['R',1]]){const sock=fA(.02,s*.38),ex=sock[0]-.055,ey=sock[1],ez=s*.235;
  const eg=new THREE.SphereGeometry(ER,14,10);eg.translate(ex,ey,ez);
  pb.add(eg,(x,y,z)=>{const dx=(x-ex)/ER;return dx>.9?'#0b0806':dx>.7?iris:dx>.64?shade(iris,.5):'#ddd5ca'},V1('eye'+side),MAT.eye);
  const lid=new THREE.SphereGeometry(ER*1.13,12,6,Math.PI/2,Math.PI,0,1.62);lid.translate(ex,ey,ez);
  pb.add(lid,(x,y)=>y<ey+.01?(F?'#2a1c18':shade(sk,.45)):shade(sk,.9),V1('lid'+side),MAT.skin);
  const low=new THREE.SphereGeometry(ER*1.1,12,4,Math.PI/2,Math.PI,2.05,.7);low.translate(ex,ey,ez);pb.add(low,shade(sk,.82),V1('head'),MAT.skin);
  const bp=[];for(let i=0;i<=5;i++){const t=i/5,zz=s*(.12+t*.28),yy=.15+.04*Math.sin(t*Math.PI*.9)-.03*t+(F?.02:0);const f=fA(yy,zz);bp.push([f[0]+.04,f[1],f[2]])}
  pb.add(ribbon(bp,F?.032:.048,()=>[0,1,0]),lerpC(shade(hc,1.05),'#1c140e',.3),V1('head'),MAT.hair);
  const ex2=HEADC.x-.04,ey2=HEADC.y-.08,ez2=s*.6;
  pb.add(ellip(0,0,0,ex2,ey2,ez2-s*.02,10,8,(x,y,z)=>[x*.17-y*.035,y*.26,z*.06]),lerpC(sk,'#b8504a',.14),V1('head'),MAT.skin);
  pb.add(ellip(.06,.1,.025,ex2+.01,ey2,ez2+s*.02,8,6),shade(sk,.6),V1('head'),MAT.skin);
  if(a.glasses){pb.add(loftUV([[ey-.1,.14,.14,0],[ey+.1,.14,.14,0]],10,ex+.1,ez,false,false),'#151515',V1('head'),MAT.leather)}}
 if(a.glasses)pb.add(boxG(.03,.04,.16,fA(.02,0)[0]+.06,fA(.02,0)[1]+.02,0),'#151515',V1('head'),MAT.leather);
 {const up=fA(-.56,0),lo=fA(-.66,0),lipC=lerpC(sk,F?'#b0405a':'#a24e4e',F?.6:.42);
  pb.add(ellip(.04,.022,.2,up[0]-.035,up[1],0,10,5),shade(sk,.3),V1('head'),MAT.dark);
  pb.add(ellip(.035,.042,.17,up[0]-.03,up[1]+.035,0,10,6),lipC,V1('head'),MAT.skin);
  pb.add(ellip(.042,.05,.15,lo[0]-.035,lo[1]+.03,0,10,6),shade(lipC,1.08),V1('jaw'),MAT.skin);
  if(a.beard==='mus'||a.beard==='full')pb.add(ellip(.05,.05,.24,up[0]+.01,up[1]+.1,0,10,5),hc,V1('head'),MAT.hair)}
 crowdHair(pb,a,sk,hc,NZ,JW);
 // arms: sleeves long, short or none; bare forearms and hands with fingers
 for(const [side,s] of [['L',-1],['R',1]]){const cz=s*SHZ,ua='ua'+side,fa='fa'+side,ha='ha'+side,r0=F?.86:1;
  const sleeve=(x,y,z)=>{const bare=a.sl==='none'?y<10.2:a.sl==='short'?y<8.9:y<6.1;return bare?tint(sk,x,y,z):tint(slc,x,y,z)};
  pb.add(loftUV(dense([[7.95,.33*r0,.35*r0,0],[8.8,.38*r0,.41*r0,0],[9.6,.43*r0,.47*r0,0],[10.1,.42*r0,.47*r0,-.02],[10.3,.36*r0,.42*r0,-.03]],.25).concat([[10.42,.24*r0,.3*r0,-.04],[10.47,.08,.1,-.04]]),14,0,cz,true,false),
   sleeve,(x,y)=>y>9.9?VB(ua,'chest',(y-9.9)/.8*.5):y<8.3?VB(ua,fa,(8.3-y)/.4*.5):V1(ua),MAT.cloth);
  pb.add(loftUV([[5.82,.17*r0,.24*r0,0],[6.1,.2*r0,.27*r0,0],[6.7,.29*r0,.33*r0,.02],[7.3,.32*r0,.34*r0,.02],[7.95,.33*r0,.35*r0,0]],12,0,cz,false,false),sleeve,(x,y)=>y>7.6?VB(fa,ua,(y-7.6)/.4*.5):y<6.15?VB(fa,ha,(6.15-y)/.3*.5):V1(fa),MAT.cloth);
  const hcol=lerpC(sk,'#b85a50',.08);
  pb.add(ellip(0,0,0,.02,5.46,cz,10,8,(x,y,z)=>[x*.25*r0*(1-.15*sat(-y)),y*.36*r0,z*.1*(1+.2*sat(-x))]),hcol,(x,y)=>y>5.75?VB(ha,fa,(y-5.75)/.2*.3):V1(ha),MAT.skin);
  const fx=[.16,.055,-.05,-.15],fl=[.55,.6,.56,.45];
  for(let i=0;i<4;i++){const L=fl[i]*r0,rr=(.056-i*.003)*r0;
   pb.add(loftUV([[5.15-L,rr*.75,rr*.8,0],[5.15-L*.55,rr*.95,rr,0],[5.2,rr,rr*1.05,0]],6,fx[i]*r0,cz,false,true),hcol,(x,y)=>{const yb=5.15-L*.5;return y>5.12?VB(ha,'fg'+side+'1',(5.25-y)/.13):y>yb?VB('fg'+side+'1','fg'+side+'2',(yb+.06-y)/.12):V1('fg'+side+'2')},MAT.skin)}
  {const g=ellip(.07,.25,.07,0,0,0,6,6);g.rotateZ(.55);g.rotateX(-s*.25);g.translate(.23,5.34,cz-s*.03);pb.add(g,hcol,V1('tb'+side),MAT.skin)}}
 // legs: trousers (or shorts, or bare legs under a skirt), shoes
 for(const [side,s] of [['L',-1],['R',1]]){const cz=s*HIPZ,th='th'+side,sh='sh'+side,ft='ft'+side,lk=F?.88:1;
  const legCol=(x,y,z)=>{const bare=(a.sh&&y<(a.sh===2?6.6:4.7))||a.skirt;return tint(shade(bare?(a.skirt?a.pants:sk):a.pants,1-.1*sat((HIPZ-Math.abs(z))/.5)),x,y,z)};
  const mat=a.skirt||a.sh?MAT.skin:MAT.denim;
  pb.add(loftUV(dense([[3.5,.5*lk,.56*lk,0],[4.4,.57*lk,.66*lk,.03],[5.4,.66*lk,.82*lk,.05],[6.3,.74*lk,.9,0],[6.95,.76*lk,.92,-.02]],.35),12,0,cz,false,false),legCol,(x,y)=>y>6.3?VB(th,'root',(y-6.3)/.65*.6):y<3.95?VB(th,sh,(3.95-y)/.4*.5):V1(th),mat);
  pb.add(loftUV(dense([[.95,.4*lk,.46*lk,0],[1.3,.42*lk,.47*lk,0],[2.2,.45*lk,.52*lk,-.03],[3.0,.48*lk,.54*lk,-.02],[3.55,.5*lk,.56*lk,0]],.4),12,0,cz,false,false),legCol,(x,y)=>y>3.15?VB(sh,th,(y-3.15)/.4*.5):y<1.15?VB(sh,ft,(1.15-y)/.3*.4):V1(sh),mat);
  const sole=a.sole||shade(a.shoe,.55),boot=a.boot?1.15:1;
  if(a.sandal)pb.add(ellip(0,0,0,.4,.25,cz,12,8,(x,y,z)=>[x*.95*lk,y*.28,z*.36*lk]),sk,V1(ft),MAT.skin);
  else pb.add(ellip(0,0,0,.4,.4,cz,12,10,(x,y,z)=>{const toe=sat(x);return[x*(.95+.08*toe)*lk,y*(.4-.12*toe)*boot+(y<0?0:-.05*toe),z*(.42-.06*toe)*lk]}),(x,y,z)=>shade(a.shoe,.85+.25*sat(y-.3)),V1(ft),MAT.leather);
  pb.add(ellip(0,0,0,.42,.07,cz,12,5,(x,y,z)=>[x*1.08*lk,y*.08,z*.45*lk]),sole,V1(ft),MAT.leather)}
 return pb.build()}

// Hair and hats: a shell around the head shaped by style, plus long hair, buns, brims.
function crowdHair(pb,a,sk,hc,NZ,JW){const hs=a.hs||'short';
 const shell=(cover,thick,col,mat,low)=>{const g=new THREE.SphereGeometry(1,30,22),p=g.attributes.position;
  for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),az=Math.abs(z);
   const yh=cover-.28*sat((az-.45)*3)*(low?0:1);
   const c=Math.min(Math.max(sat((y-yh)/.12+.5),sat((.12-x)/.14)),Math.max(sat((y-(low?-.45:.1))/.12+.5),sat((-.4-x)/.12)),sat((y+(low?.6:.18))/.14+.5));
   const k=1+(thick*(y>.2?1:.6)+.01*(hash3(x*7,y*7,z*7)-.5))*c-.03*(1-c);
   const q=headPt(x,y,z,NZ,JW);p.setXYZ(i,q[0]*k+HEADC.x,q[1]*k+HEADC.y,q[2]*k)}
  g.computeVertexNormals();
  pb.add(g,(x,y,z)=>{const uy=(y-HEADC.y)/.9,fade=low?0:sat((.38-uy)/.48);return lerpC(col,sk,.85*fade*Math.sqrt(fade))},V1('head'),mat)};
 const top=HEADC.y+.95;
 if(hs==='short'||hs==='crop'||hs==='spiky')shell(.5,hs==='crop'?.045:hs==='spiky'?.13:.08,hc,MAT.hair);      // hairline about a third of the way down the forehead
 if(hs==='slick')shell(.5,.055,shade(hc,1.1),MAT.leather);
 if(hs==='mid'||hs==='long'||hs==='bun'||hs==='puff')shell(.55,hs==='puff'?.28:.07,hc,MAT.hair,true);
 if(hs==='spiky')for(let i=0;i<7;i++){const zz=(i%3-1)*.26,xx=.25-(i/3|0)*.3,g=cylG(0,.12,.26,0,0,0,5);g.rotateZ(.5);g.translate(HEADC.x+xx,top+.02-.06*Math.abs(zz)/.26-.05*(i/3|0),zz);pb.add(g,hc,V1('head'),MAT.hair)}
 if(hs==='long')pb.add(loftUV([[9.9,.55,.2,-.52],[10.4,.66,.3,-.5],[11.2,.72,.44,-.42],[12.0,.7,.5,-.36]],16,0,0,false,false),hc,(x,y)=>y>11?V1('head'):VB('head','chest',(11-y)/1.1),MAT.hair);
 if(hs==='bun')pb.add(ellip(.3,.28,.3,HEADC.x-.75,HEADC.y+.55,0,10,8),hc,V1('head'),MAT.hair);
 if(hs==='beanie'||hs==='cap'){const h=a.hat||'#555';shell(.25,hs==='beanie'?.09:.06,h,MAT.cloth,false);
  if(hs==='cap')pb.add(boxG(.8,.05,.9,HEADC.x+.95,HEADC.y+.55,0,0,-.15),h,V1('head'),MAT.cloth)}
 if(hs==='pcap'){const h=a.hat||'#14203d';shell(.62,.04,hc,MAT.hair);pb.add(cylG(.82,.74,.42,HEADC.x-.02,top-.05,0,16),h,V1('head'),MAT.cloth);
  pb.add(cylG(.76,.76,.12,HEADC.x-.02,top-.28,0,16),'#0b0b0d',V1('head'),MAT.leather);pb.add(boxG(.5,.05,.9,HEADC.x+.78,top-.32,0,0,-.2),'#0b0b0d',V1('head'),MAT.leather);
  if(a.badge)pb.add(boxG(.04,.18,.16,HEADC.x+.82,top,0),a.badge,V1('head'),MAT.leather)}
 if(hs==='brim'){const h=a.hat;shell(.62,.04,hc,MAT.hair);pb.add(cylG(.6,.7,.55,HEADC.x,top,0,14),h,V1('head'),MAT.cloth);pb.add(cylG(1.35,1.35,.05,HEADC.x,top-.27,0,20),h,V1('head'),MAT.cloth)}
 if(a.band)pb.add(loftUV([[HEADC.y+.3,.66,.82,.02],[HEADC.y+.45,.65,.81,.02]],18,HEADC.x,0,false,false),a.band,V1('head'),MAT.cloth)}

const crowdCache=new Map();let crowdKeyN=0;
function buildCrowd(a,sk,bulk,hs){
 const key=(a.__k||(a.__k=++crowdKeyN))+'|'+sk;let geo=crowdCache.get(key);   // one cached body per outfit object and skin
 if(!geo){geo=crowdGeo(a,sk);crowdCache.set(key,geo)}
 const B=mkSkel2(a.f?SHZ_F2:SHZ2,a.f?.76:HIPZ2),mesh=new THREE.SkinnedMesh(geo,CROWD_MATS);
 mesh.add(B.root);mesh.castShadow=true;mesh.updateMatrixWorld(true);mesh.bind(new THREE.Skeleton(BONES2.map(n=>B[n])));
 B.lidL.rotation.z=B.lidR.rotation.z=.28;                        // lids open (the lid hinges on z, as Rook's in animPerson2)
 const g=new THREE.Group();g.add(mesh);const blob=new THREE.Mesh(blobPed,blobM);blob.position.y=.05;g.add(blob);
 const bk=(bulk||1)*(a.bulk||1);g.scale.set(bk,hs||1,bk);
 g.userData={mesh,B,ph:Math.random()*6.28,lx:null,lz:null,sp:0,t:Math.random()*10,fall:0,gun:null,pocket:false,blob,blinkT:Math.random()*4,blink:0};
 return g}
// blinking for crowd bodies (animPerson calls it)
function crowdBlink(u,dt){if(!u.B.lidL)return;u.blinkT-=dt;if(u.blinkT<=0){u.blink=.16;u.blinkT=2+Math.random()*4}
 let close=0;if(u.blink>0){u.blink-=dt;close=Math.sin(sat(1-u.blink/.16)*Math.PI)}
 u.B.lidL.rotation.z=u.B.lidR.rotation.z=.28-.46*close}
// a body leaving the scene: its geometry is shared (cached), only the skeleton's own data is freed
function dropCrowd(g){const m=g.userData.mesh;if(m&&m.skeleton)m.skeleton.dispose()}
