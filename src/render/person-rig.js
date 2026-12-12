/* ======== people: police outfits, the gun in the hand, the walk cycle (animPerson) ======== */
const COPS=[
 {top:'#1c2a52',sl:'short',pants:'#121a33',shoe:'#0b0b0d',hair:'#2a1a10',hs:'pcap',hat:'#14203d',badge:'#d8b84a',belt:'#0e0e10',radio:1,collar:'#1c2a52'},
 {top:'#1c2a52',sl:'short',pants:'#121a33',shoe:'#0b0b0d',hair:'#201408',hs:'bun',badge:'#d8b84a',belt:'#0e0e10',radio:1,f:1,collar:'#1c2a52'},
 {top:'#c9b88c',sl:'short',pants:'#4a5238',shoe:'#1a1612',hair:'#3a2a1a',hs:'brim',hat:'#6a5a3a',badge:'#d8b84a',belt:'#1a1a1a',radio:1,collar:'#c9b88c',bulk:1.05},
 {top:'#9db4d6',sl:'long',pants:'#5e6168',shoe:'#18181a',hair:'#1a1612',hs:'short',vest:'#1a2234',tac:1,vestPatch:1,earpiece:1,belt:'#111',collar:'#9db4d6'},
 {top:'#16181c',sl:'short',pants:'#16181c',shoe:'#0b0b0d',hair:'#000',hs:'bald',vest:'#23262c',tac:1,badge:'#d8b84a',belt:'#0e0e10',radio:1,boot:1,bulk:1.1}];
const vcMat=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.85});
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
// who: the sim object (ped or officer) this body belongs to; it carries the hit info read by render/ragdoll.js
function animPerson(g,x,z,dt,state,aim,who){
 const u=g.userData,B=u.B;g.position.x=x;g.position.z=z;
 let v=0;if(u.lx!==null)v=Math.hypot(x-u.lx,z-u.lz)/Math.max(dt,1e-3);u.lx=x;u.lz=z;if(v>160)v=0;
 u.sp+=(Math.min(v,90)-u.sp)*Math.min(1,dt*7);const sp=u.sp;u.t+=dt;
 const stride=10+sp*.16;u.ph=(u.ph+sp*dt*Math.PI*2/stride)%(Math.PI*2);
 const a=sat(sp/11),r=sat((sp-22)/16),p=u.ph,idle=1-a;
 // falling down, lying, getting back up: render/ragdoll.js poses the whole body
 if(state==='crawl'){if(u.blob)u.blob.visible=false;if(u.gun)u.gun.visible=false;rdCrawl(g,dt,who);return}
 const down=state==='down'||state==='dead';
 if(down||(u.rd&&state!=='dying')){if(u.blob)u.blob.visible=false;if(u.gun)u.gun.visible=false;rdBody(g,dt,down,who);if(u.blob&&!u.rd)u.blob.visible=true;return}
 const swim=!!(who&&who.swim);if(u.blob)u.blob.visible=!swim;g.rotation.x=0;g.rotation.z=0;
 g.position.y=swim?waveH(x,z,S.time)-SWIM_SINK:groundY(x,z);   // a swimmer floats with the waves (sim/beach.js)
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
 if(who&&state==='walk')crowdPose(B,u,who,dt,idle);
 if(who&&state==='dying')rdReel(g,dt,who);else if(who&&who.hitT!==undefined)hitFlinch(B,who);
 if(u.gun)u.gun.visible=!!aim;
 if(u.blinkT!==undefined)crowdBlink(u,dt)}

// What people do when they stop (sim/pedmind.js sets who.pose): sit, text, talk with their hands, lean on a wall
// with their arms crossed, look at a shop window, film something, kneel by someone hurt, hands up, wave down a
// taxi. The pose blends in as they slow down and out as they set off. who.look turns the head toward a point.
function crowdPose(B,u,who,dt,idle){
 const want=who.swim?'swim':who.pose||null;if(want)u.pn=want;
 u.pw=(u.pw||0)+((want?(want==='swim'?1:idle):0)-(u.pw||0))*Math.min(1,dt*5);   // swimming: the whole time, moving or not
 // the head turns toward what they are looking at (as far as a neck turns)
 let hy=0;if(who.look){hy=clamp(angDiff(who.a,Math.atan2(who.look.y-who.y,who.look.x-who.x)),-1.1,1.1)}
 u.hy=(u.hy||0)+(hy-(u.hy||0))*Math.min(1,dt*4);
 if(Math.abs(u.hy)>.01){B.neck.rotation.y-=u.hy*.4;B.head.rotation.y-=u.hy*.6}
 const w=u.pw;if(w<.01||!u.pn)return;
 const t=u.t,L=(r,x,y,z)=>{r.x+=(x-r.x)*w;r.y+=(y-r.y)*w;r.z+=(z-r.z)*w},Z=(r,z)=>{r.z+=(z-r.z)*w};
 const legs=(th,sh,ft)=>{L(B.thL.rotation,0,0,th);L(B.thR.rotation,0,0,th);Z(B.shL.rotation,sh);Z(B.shR.rotation,sh);Z(B.ftL.rotation,ft);Z(B.ftR.rotation,ft)};
 const phone=()=>{L(B.uaL.rotation,-.3,0,.3);L(B.uaR.rotation,.3,0,.3);Z(B.faL.rotation,1.55);Z(B.faR.rotation,1.55);Z(B.haL.rotation,.25);Z(B.haR.rotation,.25)};
 const head=(z)=>{B.head.rotation.z+=(z-B.head.rotation.z)*w};
 switch(u.pn){
  case'sit':case'sitphone':{const h=who.seatH||3.5,hi=h>4.5;
   B.root.position.y+=(h+.95-B.root.position.y)*w;B.root.position.z*=1-w;L(B.root.rotation,0,0,0);
   legs(1.5,hi?-1.15:-1.5,hi?-.3:0);L(B.spine.rotation,0,0,.1);L(B.chest.rotation,0,0,0);
   if(u.pn==='sitphone'){phone();head(-.45)}else{L(B.uaL.rotation,0,0,.42);L(B.uaR.rotation,0,0,.42);Z(B.faL.rotation,.75);Z(B.faR.rotation,.75)}
   break}
  case'lie':{   // on the back on a beach towel, legs toward the sea; some with their hands behind the head
   B.root.position.y+=(1.05-B.root.position.y)*w;B.root.position.z*=1-w;L(B.root.rotation,0,0,1.5708);
   legs(.02,-.05,.55);L(B.spine.rotation,0,0,0);L(B.chest.rotation,0,0,0);head(-.25);
   if(who.id%2){L(B.uaL.rotation,-.55,0,2.75);L(B.uaR.rotation,.55,0,2.75);Z(B.faL.rotation,2.1);Z(B.faR.rotation,2.1)}
   else{L(B.uaL.rotation,.18,0,.05);L(B.uaR.rotation,-.18,0,.05);Z(B.faL.rotation,.1);Z(B.faR.rotation,.1)}
   break}
  case'swim':{const q=t*2.6+who.id;   // breaststroke arms and a frog kick, chest leaning into the water
   L(B.spine.rotation,0,0,-.35);head(.3);
   L(B.uaL.rotation,-.45-.45*Math.sin(q),0,1.3+.3*Math.cos(q));L(B.uaR.rotation,.45+.45*Math.sin(q),0,1.3+.3*Math.cos(q));
   Z(B.faL.rotation,.35+.4*Math.max(0,Math.cos(q)));Z(B.faR.rotation,.35+.4*Math.max(0,Math.cos(q)));
   legs(.5+.35*Math.sin(q),-.9+.5*Math.sin(q),.6);break}
  case'text':phone();head(-.45);break;
  case'talk':L(B.uaR.rotation,-.05,0,.22+.08*Math.sin(t*1.3));Z(B.faR.rotation,.95+.55*Math.sin(t*3.1));Z(B.haR.rotation,.2);
   L(B.uaL.rotation,.05,0,.12);Z(B.faL.rotation,.45+.35*Math.max(0,Math.sin(t*2.3+1)));
   head(.05*Math.sin(t*2.2));L(B.chest.rotation,0,.08*Math.sin(t*.9),0);break;
  case'lean':L(B.spine.rotation,0,0,.07);L(B.uaL.rotation,-.4,0,.5);L(B.uaR.rotation,.4,0,.55);Z(B.faL.rotation,1.45);Z(B.faR.rotation,1.45);head(.04);break;
  case'browse':L(B.uaL.rotation,.1,0,-.3);L(B.uaR.rotation,-.1,0,-.3);Z(B.faL.rotation,.35);Z(B.faR.rotation,.35);head(-.22);break;
  case'film':L(B.uaR.rotation,.25,0,1.3);Z(B.faR.rotation,.55);L(B.uaL.rotation,-.25,0,1.15);Z(B.faL.rotation,.75);head(.05);break;
  case'kneel':B.root.position.y+=(3.6-B.root.position.y)*w;L(B.root.rotation,0,0,0);
   L(B.thL.rotation,0,0,1.45);Z(B.shL.rotation,-1.5);Z(B.ftL.rotation,.05);L(B.thR.rotation,0,0,-.15);Z(B.shR.rotation,-1.45);Z(B.ftR.rotation,.9);
   L(B.spine.rotation,0,0,-.45);L(B.uaL.rotation,0,0,.9);L(B.uaR.rotation,0,0,1.0);Z(B.faL.rotation,.3);Z(B.faR.rotation,.35);head(-.3);break;
  case'handsup':L(B.uaL.rotation,.45,0,2.35);L(B.uaR.rotation,-.45,0,2.35);Z(B.faL.rotation,1.05);Z(B.faR.rotation,1.05);L(B.chest.rotation,0,0,0);break;
  case'fists':{   // fighting stance, fists up; who.swing (1 to 0) throws a punch with one arm (who.side)
   B.root.position.y+=(6.15-B.root.position.y)*w;legs(.28,-.55,.27);L(B.spine.rotation,0,0,-.12);L(B.chest.rotation,0,.3,0);head(-.1);
   L(B.uaR.rotation,-.2,0,.75);Z(B.faR.rotation,1.95);L(B.uaL.rotation,.2,0,.85);Z(B.faL.rotation,2);
   const q=1-(who.swing||0);if(who.swing>0){let e=q<.35?q/.35:Math.max(0,1-(q-.35)/.65);e=e*e*(3-2*e);const R=who.side===1,ua=R?B.uaR:B.uaL,fa=R?B.faR:B.faL;
    ua.rotation.z+=(1.5-ua.rotation.z)*e*w;ua.rotation.x*=1-e;fa.rotation.z+=(.1-fa.rotation.z)*e*w;B.chest.rotation.y+=(R?.45:-.45)*e*w;B.spine.rotation.z-=.12*e*w}
   break}
  case'carry':L(B.uaL.rotation,0,0,.45);L(B.uaR.rotation,0,0,.45);Z(B.faL.rotation,.7);Z(B.faR.rotation,.7);L(B.spine.rotation,0,0,.05);break;
  case'hail':L(B.uaR.rotation,0,0,2.75);Z(B.faR.rotation,.35+.3*Math.sin(t*9));Z(B.haR.rotation,0);break}}
