
/* ======== realistic people, part 3: skeleton, outfits for police and Rook, walk cycle ======== */
const COPS=[
 {top:'#1c2a52',sl:'short',pants:'#121a33',shoe:'#0b0b0d',hair:'#2a1a10',hs:'pcap',hat:'#14203d',badge:'#d8b84a',belt:'#0e0e10',radio:1,collar:'#1c2a52'},
 {top:'#1c2a52',sl:'short',pants:'#121a33',shoe:'#0b0b0d',hair:'#201408',hs:'bun',badge:'#d8b84a',belt:'#0e0e10',radio:1,f:1,collar:'#1c2a52'},
 {top:'#c9b88c',sl:'short',pants:'#4a5238',shoe:'#1a1612',hair:'#3a2a1a',hs:'brim',hat:'#6a5a3a',badge:'#d8b84a',belt:'#1a1a1a',radio:1,collar:'#c9b88c',bulk:1.05},
 {top:'#9db4d6',sl:'long',pants:'#5e6168',shoe:'#18181a',hair:'#1a1612',hs:'short',vest:'#1a2234',tac:1,vestPatch:1,earpiece:1,belt:'#111',collar:'#9db4d6'},
 {top:'#16181c',sl:'short',pants:'#16181c',shoe:'#0b0b0d',hair:'#000',hs:'bald',vest:'#23262c',tac:1,badge:'#d8b84a',belt:'#0e0e10',radio:1,boot:1,bulk:1.1}];
const PLAYER_SHIRTS=['#4a3a30','#2f3b4a','#5a2f2f','#3f4a36'];
const archPlayer=o=>({top:PLAYER_SHIRTS[o%4],plaid:1,placket:1,untucked:1,sl:'long',collar:PLAYER_SHIRTS[o%4],pants:'#5b4434',shoe:'#6a3b22',sole:'#3a2416',hair:'#231c17',hs:'crop',beard:'stubble',eye:'#3a2a1e',pocketPose:1});
const archPlayerOld=o=>({top:OUTFITS[o],sl:'long',pants:'#3a3f48',shoe:'#2a2420',sole:'#d9d4c8',boot:1,hair:'#1a1410',hs:'cap',hat:'#18181c',collar:shade(OUTFITS[o],.8),hood:1,strap:'#1b1b1f',bag:'#222226',glove:'#1a1a1c',tape:1});
const vcMat=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.85});
const skinMat=new THREE.MeshStandardMaterial({vertexColors:true,skinning:true,roughness:.78,metalness:0});
function mkSkel(F){const B={},shZ=F?1.62:1.85;
 const mk=(n,p,x,y,z)=>{const b=new THREE.Bone();b.position.set(x,y,z);if(p)p.add(b);B[n]=b};
 mk('root',null,0,6.55,0);mk('spine',B.root,0,1.05,0);mk('chest',B.spine,0,1.7,0);mk('neck',B.chest,0,1.4,0);mk('head',B.neck,0,.6,0);
 for(const [S,s] of [['L',-1],['R',1]]){mk('ua'+S,B.chest,0,1.05,s*shZ);mk('fa'+S,B['ua'+S],0,-2.45,0);mk('ha'+S,B['fa'+S],0,-2.1,0);mk('th'+S,B.root,0,0,s*.85);mk('sh'+S,B['th'+S],0,-3,0);mk('ft'+S,B['sh'+S],0,-3,0)}
 return B}
function buildPerson(a,sk,bulk,hs){
 const geo=personGeo(a,sk),B=mkSkel(!!a.f),mesh=new THREE.SkinnedMesh(geo,skinMat);
 mesh.add(B.root);mesh.castShadow=true;mesh.updateMatrixWorld(true);mesh.bind(new THREE.Skeleton(BONES.map(n=>B[n])));
 const g=new THREE.Group();g.add(mesh);const blob=new THREE.Mesh(blobPed,blobM);blob.position.y=.05;g.add(blob);const bk=(bulk||1)*(a.bulk||1);g.scale.set(bk,hs||1,bk);
 g.userData={mesh,B,ph:Math.random()*6.28,lx:null,lz:null,sp:0,t:Math.random()*10,fall:0,gun:null,pocket:!!a.pocketPose,blob};return g}
const gunMat=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.4,metalness:.5});
function addGun(g){const m=new THREE.Mesh(merge([colBox(.3,1.5,.4,.12,-.75,0,'#2a2d34'),colBox(.22,.35,.3,.12,-1.6,0,'#35e0c2'),colBox(.25,.5,.28,-.08,-.25,0,'#1a1c20')]),gunMat);m.visible=false;g.userData.B.haR.add(m);g.userData.gun=m}

/* The walk cycle. p goes around a circle once per two steps.
   p = +90deg: this leg's heel strikes the ground in front; p = -90deg: its toes push off behind. */
const wrapA=v=>{v=(v+Math.PI)%(Math.PI*2);if(v<0)v+=Math.PI*2;return v-Math.PI};
const gss=(v,s)=>Math.exp(-(v*v)/(2*s*s));
// Timing taken from real walking: heel strike at 0% of the step cycle, toe-off at 60%, biggest knee bend at 73%.
const asg=(v,sb,sa)=>{const s=v<0?sb:sa;return Math.exp(-(v*v)/(2*s*s))};
function legPose(p,a,r){
 const th=a*((.35+.2*r)*Math.sin(p)+.1+.08*r);                                                   // hip: 26deg forward at heel strike, 14deg back at push-off
 const kn=-a*((1.05+.55*r)*asg(wrapA(p+.125),.92,.73)+(.27+.25*r)*gss(wrapA(p-2.51),.45)+.04);     // knee: small bend after heel strike, big bend early in the swing
 const q=wrapA(p-3.456),st=sat((1.885-Math.abs(q))*3+.5);                                          // 1 while the foot is on the ground (0% to 60%)
 let an=-(th+kn)*st*.95-(th+kn)*(1-st)*.6;                                                         // keep the foot flat on the ground, roughly level in the air
 an+=a*((.22-.08*r)*gss(wrapA(p-1.571),.3)-(.5+.2*r)*gss(wrapA(p+.94),.38));                       // toes lift at heel strike, heel rises to push off
 return[th,kn,an]}
function animPerson(g,x,z,dt,state,aim){
 const u=g.userData,B=u.B;g.position.x=x;g.position.z=z;
 let v=0;if(u.lx!==null)v=Math.hypot(x-u.lx,z-u.lz)/Math.max(dt,1e-3);u.lx=x;u.lz=z;if(v>160)v=0;
 u.sp+=(Math.min(v,90)-u.sp)*Math.min(1,dt*7);const sp=u.sp;u.t+=dt;
 const stride=10+sp*.16;u.ph=(u.ph+sp*dt*Math.PI*2/stride)%(Math.PI*2);
 const a=sat(sp/11),r=sat((sp-22)/16),p=u.ph,idle=1-a;
 // falling down and getting back up
 const down=state==='down'||state==='dead';u.fall=down?Math.min(1,u.fall+dt*2.6):Math.max(0,u.fall-dt*1.5);
 if(u.blob)u.blob.visible=u.fall<.05;const fe=u.fall*u.fall;g.rotation.z=1.5*fe;g.position.y=1.0*fe+groundY(x,z);
 if(u.fall>.02){B.uaL.rotation.set(.5*fe,0,.2);B.uaR.rotation.set(-.5*fe,0,-.3);B.faL.rotation.z=.4;B.faR.rotation.z=.2;B.thL.rotation.set(0,0,.15*fe);B.thR.rotation.set(0,0,-.05);B.shL.rotation.z=-.4*fe;B.shR.rotation.z=-.1;B.ftL.rotation.z=0;B.ftR.rotation.z=0;
  B.root.position.set(0,6.55,0);B.root.rotation.set(0,0,0);B.spine.rotation.set(0,0,0);B.chest.rotation.set(0,0,0);B.neck.rotation.set(0,0,0);B.head.rotation.set(0,.3*fe,0);if(u.gun)u.gun.visible=false;return}
 const L=legPose(p,a,r),R2=legPose(p+Math.PI,a,r);
 B.thL.rotation.set(0,0,L[0]);B.shL.rotation.z=L[1];B.ftL.rotation.z=L[2];
 B.thR.rotation.set(0,0,R2[0]);B.shR.rotation.z=R2[1];B.ftR.rotation.z=R2[2];
 const s=Math.sin(p),c=Math.cos(p);
 // hips: bob twice per cycle, shift over the standing leg, drop on the swinging side, turn with the forward leg
 B.root.position.set(0,6.55+a*(.09+.14*r)*Math.cos(2*p)-a*(.04+.22*r),.09*a*(1-r)*s+idle*.05*Math.sin(u.t*.6));
 B.root.rotation.set(-.055*a*c,-(.11+.05*r)*a*s,0);
 // spine leans into speed; chest turns against the hips; head stays steady and looks ahead
 B.spine.rotation.set(-B.root.rotation.x*.8,0,-(.035*a+.17*r)+idle*.012*Math.sin(u.t*1.7));
 B.chest.rotation.set(0,(.19+.1*r)*a*s,idle*.01*Math.sin(u.t*1.7+1));
 B.neck.rotation.set(0,-(B.root.rotation.y+B.chest.rotation.y)*.5,0);
 B.head.rotation.set(-B.spine.rotation.x*.5,-(B.root.rotation.y+B.chest.rotation.y)*.45,-B.spine.rotation.z*.7);
 // arms swing opposite the legs with soft elbows; running pumps them bent
 const sw=(.3+.32*r)*a*s;
 B.uaL.rotation.set(.08+.06*r,0,-sw+.03*a);B.uaR.rotation.set(-.08-.06*r,0,sw+.03*a);
 B.faL.rotation.z=.2+.28*a*Math.max(0,-s)+1.15*r;B.faR.rotation.z=.2+.28*a*Math.max(0,s)+1.15*r;
 B.haL.rotation.z=.08;B.haR.rotation.z=.08;
 if(u.pocket){const k=sat(1-a*1.4);B.uaL.rotation.x+=(.1-B.uaL.rotation.x)*k;B.uaL.rotation.y+=(-.65-B.uaL.rotation.y)*k;B.uaL.rotation.z+=(-.24-B.uaL.rotation.z)*k;B.faL.rotation.z+=(1.05-B.faL.rotation.z)*k;B.haL.rotation.z+=(.2-B.haL.rotation.z)*k}
 if(aim){B.uaR.rotation.set(0,0,1.5);B.faR.rotation.z=.05;B.haR.rotation.z=0;B.uaL.rotation.set(.1,0,.45);B.faL.rotation.z=.9;B.chest.rotation.y=.12}
 if(u.gun)u.gun.visible=!!aim}
