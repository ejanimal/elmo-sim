/* ======== getting shot and falling like a body, not a plank: hit reactions and a light ragdoll ========
 The simulation only records what happened (sim/peds.js, sim/weapons.js): when a person was last hit (hitT), which way
 the shot was travelling (hitA), how hard it shoved (hitF), and their state: 'dying' (shot dead but still on their feet
 for a moment), 'down' (knocked over, will get up) or 'dead'. This file acts it out on the skeleton:
  - any hit jolts the chest and then the head the way the shot pushed, and the arms jerk up (a flinch);
  - 'dying': they reel and stumble with the shove, hunched, arms loose, head lolling, knees sagging;
  - falling: the knees buckle, then the body topples over its feet the way it was pushed, speeding up like anything
    falling under gravity; it hits the ground, bounces a little and settles. Arms and head are on springs, so they
    trail the fall and flop on impact;
  - lying: a loose pose, different for each body. Someone knocked 'down' pushes back up through a crouch.
 It is not a physics engine: one tipping angle with gravity plus a few springs, which is cheap enough for every
 person on screen. */
const RD_G=10.4;                 // gravity (73 units/s²) over the height of a body's centre (7 units): how fast it topples
const RD_FLAT=Math.PI/2;         // lying flat on the ground
const rdTip=new THREE.Quaternion(),rdYaw=new THREE.Quaternion(),rdAxis=new THREE.Vector3(),rdUp=new THREE.Vector3(0,1,0);
function rdSpring(s,target,k,damp,h){s.v+=((target-s.x)*k-s.v*damp)*h;s.x+=s.v*h}
function newRagdoll(who){const r=Math.random;
 return{th:.03,w:0,crum:0,lastHit:-1,
  a:who&&who.hitA!==undefined?who.hitA:(who?who.a+Math.PI:0),     // the way the body tips (world angle); unshot people fall backward
  armL:{x:0,v:0},armR:{x:0,v:0},head:{x:0,v:0},
  // where the limbs end up once the body lies still: different for everyone
  lie:{aL:.3+r()*1.3,aR:.3+r()*1.3,fL:r()*1.3,fR:r()*1.3,kL:r()<.5?r()*1.3:0,kR:r()<.35?r()*1:0,hd:(r()-.5)*1.5,sp:(r()-.5)*.5}}}
// A new hit gives the body a shove: it tips faster, the head snaps, the arms fling.
function rdHit(rd,who){
 if(!who||who.hitT===undefined||who.hitT===rd.lastHit)return;
 rd.lastHit=who.hitT;const f=Math.min(1.6,who.hitF||.5);
 if(rd.th<.7)rd.a=who.hitA;                              // once mostly down, a new hit no longer changes where they land
 rd.w+=f*1.5;rd.head.v+=f*10;rd.armL.v+=(.6+Math.random())*f*9;rd.armR.v+=(.6+Math.random())*f*9}
// Turn the whole body: first face the way the person faces, then tip it over its feet toward rd.a.
function rdOrient(g,rd,who,th){
 rdAxis.set(Math.sin(rd.a),0,-Math.cos(rd.a));           // the axis that tips "up" toward the fall direction (sim y is 3D z)
 rdTip.setFromAxisAngle(rdAxis,th);rdYaw.setFromAxisAngle(rdUp,-(who?who.a:0));
 g.quaternion.copy(rdTip).multiply(rdYaw)}
// How the push looks from inside the body: fx forward, fz to the right side
function rdLocal(rd,who){const rel=rd.a-(who?who.a:0);return[Math.cos(rel),Math.sin(rel)]}

/* A flinch on a hit that did not kill: overlaid on the walking or running pose for half a second. */
function hitFlinch(B,who){
 const t=S.time-who.hitT;if(!(t>=0&&t<.6))return;
 const e=t<.06?t/.06:Math.exp(-(t-.06)*7),t2=t-.07,e2=t2<0?0:t2<.06?t2/.06:Math.exp(-(t2-.06)*6);   // the head follows a beat later
 const f=Math.min(1.5,who.hitF||.5),rel=who.hitA-who.a,fx=Math.cos(rel),fz=Math.sin(rel);
 B.spine.rotation.z-=fx*.22*f*e;B.spine.rotation.x+=fz*.22*f*e;
 B.chest.rotation.z-=fx*.3*f*e;B.chest.rotation.x+=fz*.26*f*e;
 B.head.rotation.z-=fx*.45*f*e2;B.head.rotation.x+=fz*.35*f*e2;
 B.uaL.rotation.z+=.55*e;B.uaR.rotation.z+=.55*e;B.uaL.rotation.x+=.35*e;B.uaR.rotation.x-=.35*e;B.faL.rotation.z+=.7*e;B.faR.rotation.z+=.7*e}

/* Shot dead, still standing: overlaid on the (stumbling) walk pose until the simulation says 'dead'. */
function rdReel(g,dt,who){
 const u=g.userData,B=u.B,rd=u.rd||(u.rd=newRagdoll(who));rdHit(rd,who);
 const n=Math.max(1,Math.ceil(dt*60)),h=dt/n;
 for(let i=0;i<n;i++){
  rd.w+=((.1-rd.th)*26-rd.w*4)*h;rd.th=clamp(rd.th+rd.w*h,-.25,.8);   // wobbling, leaning with the shove
  rd.crum=Math.min(.5,rd.crum+h*.7);                                   // the knees start to go
  rdSpring(rd.armL,.3,30,5,h);rdSpring(rd.armR,.3,30,5,h);rdSpring(rd.head,0,40,6,h)}
 const [fx,fz]=rdLocal(rd,who),k=rd.crum;
 B.root.position.y-=k*1.1;
 B.thL.rotation.z+=k*.5;B.thR.rotation.z+=k*.5;B.shL.rotation.z-=k*.9;B.shR.rotation.z-=k*.9;
 B.spine.rotation.z-=.18+fx*.2;B.spine.rotation.x+=fz*.2;B.chest.rotation.z-=.12;
 B.head.rotation.z-=.4+rd.head.x*.04*fx;B.head.rotation.x+=rd.head.x*.04*fz+.15*Math.sin(S.time*5);
 B.uaL.rotation.set(.15+rd.armL.x*.6,0,-.1+rd.armL.x*.4);B.uaR.rotation.set(-.15-rd.armR.x*.6,0,-.1+rd.armR.x*.4);
 B.faL.rotation.z=.3+rd.armL.x*.4;B.faR.rotation.z=.3+rd.armR.x*.4;
 rdOrient(g,rd,who,rd.th)}

/* Falling, lying, and getting back up: the whole pose comes from here. */
function rdBody(g,dt,fallen,who){
 const u=g.userData,B=u.B,rd=u.rd||(u.rd=newRagdoll(who));rdHit(rd,who);
 const n=Math.max(1,Math.ceil(dt*60)),h=dt/n;
 for(let i=0;i<n;i++){
  if(fallen){
   if(!rd.fell){rd.fell=true;rd.w=Math.max(rd.w,.9+Math.min(1.5,who&&who.hitF||.5)*.6)}   // the legs go and the body pitches over
   rd.crum=Math.min(.75,rd.crum+h*4);                                  // knees give way over a fraction of a second
   rd.w+=RD_G*(1+rd.crum*.5)*Math.sin(Math.max(rd.th,.05))*h;          // gravity topples it, faster the further it leans
   rd.w*=1-.4*h;rd.th+=rd.w*h;
   if(rd.th>=RD_FLAT){rd.th=RD_FLAT;
    if(rd.w>0){const hit=rd.w;rd.w=-hit*.22;                          // hits the ground: a small bounce
     rd.head.v-=hit*7;rd.armL.v+=hit*(3+Math.random()*4);rd.armR.v+=hit*(3+Math.random()*4)}}
   if(rd.th<0){rd.th=0;rd.w=Math.abs(rd.w)}
  }else{                                                               // getting up: through a crouch, back on their feet
   rd.th=Math.max(0,rd.th-h*1.5);rd.w=0;rd.fell=false;rd.crum=Math.sin(rd.th/RD_FLAT*Math.PI)*.9}
  const s=rd.th/RD_FLAT,lying=s*s;
  rdSpring(rd.armL,fallen?.7*(1-lying):0,26,4.5,h);rdSpring(rd.armR,fallen?.55*(1-lying):0,24,4.5,h);rdSpring(rd.head,0,30,3.5,h)}
 const s=rd.th/RD_FLAT,L=rd.lie,lie=s*s*s,[fx,fz]=rdLocal(rd,who);
 const prone=fx>0,gz=prone?.35:-.35;   // pushed forward: lands face down; pushed back: on their back. gz turns limbs toward the ground
 // legs: the knees buckle while the body is still upright and straighten as it lands; some bodies keep a knee bent
 const kb=rd.crum*(1-s)*1.05;
 B.root.position.set(0,6.55-6*(1-Math.cos(kb)),0);B.root.rotation.set(0,0,0);
 const kn=prone?0:.5;                   // on the back a bent knee points up; face down the heel lifts instead
 B.thL.rotation.set(0,0,kb+L.kL*kn*lie);B.shL.rotation.z=-2*kb-L.kL*lie;B.ftL.rotation.z=kb*.9+.35*lie;
 B.thR.rotation.set(0,0,kb+L.kR*kn*lie+L.sp*.2*lie);B.shR.rotation.z=-2*kb-L.kR*lie;B.ftR.rotation.z=kb*.9+.35*lie;
 // body: folds at the waist as the knees go, a little twist once down
 B.spine.rotation.set(L.sp*lie,0,-kb*.45*(fx>0?1:.4));B.chest.rotation.set(0,L.sp*.6*lie,-kb*.15);B.neck.rotation.set(0,0,0);
 // arms fling out while falling and drop where they land; the head trails the fall and lolls to one side at rest
 const aL=rd.armL.x,aR=rd.armR.x;
 B.uaL.rotation.set(.2+aL*.9+L.aL*lie,0,aL*.6-fx*.3*(1-lie)+gz*lie);B.uaR.rotation.set(-.2-aR*.9-L.aR*lie,0,aR*.6-fx*.3*(1-lie)+gz*lie);
 B.faL.rotation.z=.25+aL*.4+(prone?L.fL:L.fL*.3)*lie;B.faR.rotation.z=.25+aR*.4+(prone?L.fR:L.fR*.3)*lie;B.haL.rotation.z=.2;B.haR.rotation.z=.2;
 B.head.rotation.set(rd.head.x*.03*fz,L.hd*lie,rd.head.x*.035*fx-.15*lie);
 // lift the body off the pavement by its own thickness as it lies down
 g.position.y=groundY(g.position.x,g.position.z)+Math.sin(rd.th)*1.15;
 rdOrient(g,rd,who,rd.th);
 if(!fallen&&rd.th<=0){u.rd=null;g.rotation.x=0;g.rotation.z=0}}

/* Shot in the leg: they go down (the fall above), then drag themselves along on their elbows, chest up a little,
 head up, legs trailing. The simulation moves them (sim/peds.js 'crawl'); the arms cycle faster while moving. */
function rdEase(bone,x,y,z,k){const r=bone.rotation;r.x+=(x-r.x)*k;r.y+=(y-r.y)*k;r.z+=(z-r.z)*k}
function rdCrawl(g,dt,who){
 const u=g.userData,B=u.B,down=(who.crawlT||0)>=1.8&&u.rd&&u.rd.th>=RD_FLAT-.03;
 if(!down){rdBody(g,dt,true,who);return}                       // still falling
 const rd=u.rd;rd.a=who.a;
 u.cph=(u.cph||0)+dt*(u.sp>.5?3:.7);const ph=u.cph,sL=Math.sin(ph),sR=-sL,k=Math.min(1,dt*7);
 rdEase(B.spine,0,0,.16,k);rdEase(B.chest,0,.12*sL,.1,k);rdEase(B.neck,0,0,.3,k);rdEase(B.head,0,0,.25,k);
 rdEase(B.uaL,.4,0,2.05+.5*sL,k);rdEase(B.faL,0,0,.6-.45*sL,k);rdEase(B.uaR,-.4,0,2.05+.5*sR,k);rdEase(B.faR,0,0,.6-.45*sR,k);
 rdEase(B.thL,0,0,-.05+.12*Math.max(0,sR),k);rdEase(B.shL,0,0,-.1-.55*Math.max(0,sR),k);rdEase(B.ftL,0,0,-.9,k);
 rdEase(B.thR,0,0,.02,k);rdEase(B.shR,0,0,-.15,k);rdEase(B.ftR,0,0,-.9,k);   // the shot leg drags straight
 B.root.position.set(0,6.55,0);B.root.rotation.set(0,0,0);
 g.position.y=groundY(g.position.x,g.position.z)+1.25;
 rdOrient(g,rd,who,RD_FLAT*.95)}
