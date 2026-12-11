/* ---------- weapons: the stun blaster, real guns from the gun shop, bullets, blood ---------- */
// Scale: Rook is about 13 units tall, so 1 unit is about 0.134 m and gravity (9.8 m/s²) is 73 units/s².
// Bullets fly at their real muzzle speed (a 9mm leaves the barrel at ~360 m/s = 2700 units/s). At that speed a
// bullet moves 45-100 units in one 1/60 s step, so each step it is traced as a line in short pieces and nothing
// it passes through is skipped. They drop under gravity, spread (more the longer you hold the trigger),
// lose damage past their range, and a hit to the head does more than double.
const GRAV=73;
const GUNS={
 // dmg per bullet; rate: seconds between shots; auto: keeps firing while held; mag: rounds per magazine;
 // reload: seconds; speed: muzzle speed (units/s); spread: radians at rest; bloom: spread added per shot up to bloomMax;
 // range: units before damage falls off; force: how hard a hit shoves a body; kick: camera shake; loud: who hears it
 stun:   {key:'1',name:'STUN BLASTER',price:0,  ammoPrice:0, dmg:26,rate:.22,auto:true, mag:0, reload:0,  speed:520, spread:.01, bloom:0,   bloomMax:0,  pellets:1,range:400,force:.35,kick:.4,loud:160},
 pistol: {key:'2',name:'9MM PISTOL',  price:150,ammoPrice:20,dmg:34,rate:.16,auto:false,mag:12,reload:1.3,speed:2700,spread:.012,bloom:.035,bloomMax:.12,pellets:1,range:300,force:.7, kick:2.5,loud:320},
 shotgun:{key:'3',name:'PUMP SHOTGUN',price:400,ammoPrice:30,dmg:16,rate:.85,auto:false,mag:6, reload:2.6,speed:2900,spread:.085,bloom:.04,bloomMax:.1, pellets:9,range:90, force:.32,kick:6,  loud:420},
 smg:    {key:'4',name:'SMG',         price:550,ammoPrice:40,dmg:21,rate:.075,auto:true,mag:30,reload:1.9,speed:2850,spread:.03, bloom:.018,bloomMax:.16,pellets:1,range:240,force:.5, kick:1.6,loud:340},
 rifle:  {key:'5',name:'ASSAULT RIFLE',price:900,ammoPrice:60,dmg:48,rate:.11,auto:true,mag:30,reload:2.3,speed:6000,spread:.006,bloom:.014,bloomMax:.08,pellets:1,range:700,force:1.25,kick:3.2,loud:520}};
const GUN_IDS=Object.keys(GUNS);
const bullets=[],debris=[];   // debris: blood drops and spent brass, flying under gravity (height z)

/* ----- the gun shop: a storefront on a sidewalk near where you start ----- */
const SHOP=(()=>{
 const t0=findFree(2*BS+5,2*BS+1,[1]),tx=Math.floor(t0.x/T),ty=Math.floor(t0.y/T);
 // look for a sidewalk tile with a building behind it and street in front, closest to the start
 for(let r=0;r<12;r++)for(let dy=-r;dy<=r;dy++)for(let dx=-r;dx<=r;dx++){if(Math.max(Math.abs(dx),Math.abs(dy))!==r)continue;
  const x=tx+dx,y=ty+dy;if(tileAt(x,y)!==1)continue;
  for(let d=0;d<4;d++)if(tileAt(x+DX[d],y+DY[d])===2&&tileAt(x-DX[d],y-DY[d])!==2)
   return{x:x*T+T/2,y:y*T+T/2,a:Math.atan2(-DY[d],-DX[d])}}   // a: the way the shop front faces (toward the street)
 return{x:t0.x,y:t0.y,a:0}})();
function nearShop(){return!P.car&&Math.hypot(P.x-SHOP.x,P.y-SHOP.y)<34}
function buyGun(id){const g=GUNS[id];if(!g||id==='stun')return;
 const have=P.arms[id];
 if(!have){if(S.cash<g.price){toast('NOT ENOUGH CASH','#e0243b');burst(140,.15,'square',.08,.5);return}
  S.cash-=g.price;P.arms[id]={mag:g.mag,res:g.mag*2};P.gun=id;P.reloadT=0;toast(g.name+' BOUGHT','#ffb62e')}
 else{if(S.cash<g.ammoPrice){toast('NOT ENOUGH CASH','#e0243b');burst(140,.15,'square',.08,.5);return}
  S.cash-=g.ammoPrice;have.res+=g.mag*2;toast('+'+g.mag*2+' ROUNDS','#ffb62e')}
 burst(1200,.06,'square',.06,.8);markSave()}

/* ----- picking, reloading, firing ----- */
function selectGun(id){if(id===P.gun||(id!=='stun'&&!P.arms[id]))return;P.gun=id;P.reloadT=0;P.bloom=0;P.fire=Math.min(P.fire,.2);burst(500,.04,'square',.05,1.4)}   // a moment to draw, not the last gun's wait
function startReload(){const g=GUNS[P.gun],m=P.arms[P.gun];if(!m||P.reloadT>0||m.mag>=g.mag||m.res<=0)return;P.reloadT=g.reload;burst(260,.08,'square',.05,1.6)}
function updateGun(dt){
 P.fire-=dt;P.flash=Math.max(0,P.flash-dt);P.kick=Math.max(0,P.kick-dt*7);
 const g=GUNS[P.gun];P.bloom=Math.max(0,P.bloom-dt*(g.bloomMax*3+.02));
 if(P.reloadT>0){P.reloadT-=dt;if(P.reloadT<=0){const m=P.arms[P.gun],n=Math.min(g.mag-m.mag,m.res);m.mag+=n;m.res-=n;markSave();burst(700,.05,'square',.06,.7)}}}
function shoot(held){
 if(P.fire>0||S.paused||P.hp<=0)return;
 const g=GUNS[P.gun];
 if(!g.auto&&P.trig)return;                      // semi-automatic: one shot per pull of the trigger
 P.trig=true;
 const o=P.car||P,a=P.car?P.car.a:aimA;
 if(!P.car)P.a=a;
 S.desc.outfit=P.outfit;
 if(P.gun==='stun'){P.fire=g.rate;bolts.push({x:o.x+Math.cos(a)*12,y:o.y+Math.sin(a)*12,vx:Math.cos(a)*520,vy:Math.sin(a)*520,life:.7});
  burst(900,.12,'square',.12,.3);fx('shot',o.x,o.y,g.loud,.8);return}
 const m=P.arms[P.gun];
 if(P.reloadT>0)return;
 if(m.mag<=0){P.fire=.25;burst(1800,.02,'square',.05,1);startReload();return}  // dry click, then reload if there is ammo
 m.mag--;P.fire=g.rate;P.flash=.05;P.kick=1;
 const mx=o.x+Math.cos(a)*(P.car?14:9),my=o.y+Math.sin(a)*(P.car?14:9);
 for(let k=0;k<g.pellets;k++){
  const sp=g.spread+P.bloom,ha=a+(Math.random()+Math.random()-1)*sp,va=(Math.random()+Math.random()-1)*sp*.6,v=g.speed*rnd(.97,1.03);
  bullets.push({x:mx,y:my,z:9.4,vx:Math.cos(ha)*v*Math.cos(va),vy:Math.sin(ha)*v*Math.cos(va),vz:Math.sin(va)*v,trav:0,life:.6,dmg:g.dmg,range:g.range,force:g.force})}
 P.bloom=Math.min(g.bloomMax,P.bloom+g.bloom);
 addShake(g.kick);bang(g);fx('shot',o.x,o.y,g.loud,1.2);
 // the spent case flies out to the right of the gun
 if(!P.car){const r=a+Math.PI/2+rnd(-.3,.3),s=rnd(25,40);debris.push({x:mx-Math.cos(a)*4,y:my-Math.sin(a)*4,z:9.5,vx:Math.cos(r)*s,vy:Math.sin(r)*s,vz:rnd(20,32),life:3,brass:true})}
 if(m.mag===0&&m.res>0)startReload()}

/* ----- stun bolts: the old slow blue shots ----- */
function updateBolts(dt){
 for(let i=bolts.length-1;i>=0;i--){const b=bolts[i];b.life-=dt;
  const steps=3;let dead=b.life<=0;
  for(let s=0;s<steps&&!dead;s++){b.x+=b.vx*dt/steps;b.y+=b.vy*dt/steps;
   if(solidAt(b.x,b.y)){puff(b.x,b.y,4,'#9be',50,.25);dead=true;break}
   const ba=Math.atan2(b.vy,b.vx);
   for(const p of peds)if(p.state!=='dead'&&Math.hypot(p.x-b.x,p.y-b.y)<7){hurtPed(p,26,P,{a:ba,f:GUNS.stun.force});dead=true;break}
   if(dead)break;
   for(const c of cars)if(!c.wreck&&c!==P.car&&Math.hypot(c.x-b.x,c.y-b.y)<12){hurtCar(c,14,true);if(c.kind==='ai'){crime(1,c.x,c.y);c.hit=1}puff(b.x,b.y,4,'#ffd27a',70,.25);dead=true;break}
   if(dead)break;
   for(const o of copsOnFoot)if(o.hp>0&&Math.hypot(o.x-b.x,o.y-b.y)<7){o.hp-=30;o.stun=2.5;markHit(o,ba,GUNS.stun.force);if(o.hp<=0)o.dyT=rnd(.3,.7);addWanted(.5,'SHOT AN OFFICER');crime(2,o.x,o.y);dead=true;break}}
  if(dead)bolts.splice(i,1)}
 updateBullets(dt);updateDebris(dt)}

/* ----- bullets: traced in short pieces so fast ones never skip through anything ----- */
const BODY_R=3.4,HEAD_Z=10.9,BODY_TOP=13.2;
function updateBullets(dt){
 for(let i=bullets.length-1;i>=0;i--){const b=bullets[i];b.life-=dt;
  b.px=b.x;b.py=b.y;b.pz=b.z;                     // where this step started, for drawing the tracer
  const len=Math.hypot(b.vx,b.vy)*dt,n=Math.max(1,Math.ceil(len/3));let gone=b.life<=0;
  for(let s=0;s<n&&!gone;s++){const h=dt/n;
   b.x+=b.vx*h;b.y+=b.vy*h;b.z+=b.vz*h;b.vz-=GRAV*h;b.trav+=len/n;
   if(b.z<=0){gone=true;puff(b.x,b.y,3,'#8a8478',40,.35);sparks(b.x,b.y,2);break}
   if(solidAt(b.x,b.y)){gone=true;puff(b.x,b.y,4,'#9a948a',50,.4);sparks(b.x,b.y,4);break}
   const dmg=b.dmg*(b.trav>b.range?Math.max(.35,b.range/b.trav):1),ba=Math.atan2(b.vy,b.vx);
   for(const p of peds){if(p.state==='dead'||Math.abs(p.x-b.x)>BODY_R||Math.abs(p.y-b.y)>BODY_R||b.z>BODY_TOP)continue;
    if(Math.hypot(p.x-b.x,p.y-b.y)<BODY_R){const head=b.z>HEAD_Z;bleed(b,head?1.5:1);hurtPed(p,dmg*(head?2.2:1),P,{a:ba,f:b.force,head});gone=true;break}}
   if(gone)break;
   for(const o of copsOnFoot){if(o.hp<=0||Math.abs(o.x-b.x)>BODY_R||Math.abs(o.y-b.y)>BODY_R||b.z>BODY_TOP)continue;
    if(Math.hypot(o.x-b.x,o.y-b.y)<BODY_R){const head=b.z>HEAD_Z;bleed(b,head?1.5:1);hurtCop(o,dmg*(head?2.2:1),ba,b.force);gone=true;break}}
   if(gone)break;
   for(const c of cars){if(c.wreck||c===P.car||b.z>9)continue;
    // the car as a box: 22 long, 11 wide, turned to its heading
    const dx=b.x-c.x,dy=b.y-c.y,ca=Math.cos(c.a),sa=Math.sin(c.a);
    if(Math.abs(dx*ca+dy*sa)<11&&Math.abs(-dx*sa+dy*ca)<5.5){hurtCar(c,dmg*.3,true);if(c.kind==='ai'){crime(1,c.x,c.y);c.hit=1}sparks(b.x,b.y,6);thump(.06);gone=true;break}}}
  if(gone)bullets.splice(i,1)}}
function sparks(x,y,n){puff(x,y,n,'#ffd27a',90,.18)}
function hurtCop(o,d,a,f){
 const first=o.hitT!==S.time;   // count a shotgun blast as one crime, not nine
 o.hp-=d;markHit(o,a,f);
 if(o.hp<=0){if(!(o.dyT>0)){o.dyT=rnd(.35,.9);addWanted(1.5,'KILLED AN OFFICER');crime(3,o.x,o.y)}}
 else{if(o.hitF>=1)o.stun=Math.max(o.stun,rnd(1.6,2.4));if(first){addWanted(.8,'SHOT AN OFFICER');crime(2,o.x,o.y)}}}
// The renderer reads hitT/hitA/hitF to flinch and to fall the way the shot pushed them.
function markHit(o,a,f){if(o.hitT===S.time)o.hitF+=f;else o.hitF=f;   // pellets of one shotgun blast add up
 o.hitT=S.time;o.hitA=a;o.kvx=(o.kvx||0)+Math.cos(a)*f*34;o.kvy=(o.kvy||0)+Math.sin(a)*f*34;
 const v=Math.hypot(o.kvx,o.kvy);if(v>55){o.kvx*=55/v;o.kvy*=55/v}}   // a shove is a stumble of a few steps, not a flight

/* ----- blood: a spray out the far side along the bullet's path, a little back toward the shooter ----- */
function bleed(b,amt){
 amt*=Math.min(1.2,b.dmg/32);                    // a shotgun pellet bleeds less than a rifle round
 const a=Math.atan2(b.vy,b.vx),n=Math.round(rnd(6,10)*amt);
 for(let k=0;k<n;k++){const back=k<2,da=a+(back?Math.PI:0)+rnd(-.4,.4),s=rnd(14,50)*(back?.4:1)*Math.min(1,amt);
  debris.push({x:b.x,y:b.y,z:b.z,vx:Math.cos(da)*s,vy:Math.sin(da)*s,vz:rnd(-6,22),life:2,blood:true})}
 puff(b.x,b.y,3,'#7a0e18',30,.3)}
function updateDebris(dt){
 for(let i=debris.length-1;i>=0;i--){const d=debris[i];d.life-=dt;
  const drag=Math.exp(-dt*1.2);d.vx*=drag;d.vy*=drag;
  d.x+=d.vx*dt;d.y+=d.vy*dt;d.z+=d.vz*dt;d.vz-=GRAV*dt;
  if(solidAt(d.x,d.y)){d.life=0}
  else if(d.z<=.2){
   if(d.blood){decals.push({x:d.x,y:d.y,r:rnd(.5,1.5),t:45,rot:Math.random()*6.28});d.life=0}   // lands: a spot on the pavement
   else if(d.vz<-8){d.z=.2;d.vz*=-.35;d.vx*=.6;d.vy*=.6;if(Math.random()<.5)burst(rnd(2800,3600),.03,'triangle',.02,1)}   // brass bounces and tinkles
   else{d.z=.2;d.vz=0;d.vx*=.8;d.vy*=.8}}
  if(d.life<=0)debris.splice(i,1)}
 if(debris.length>260)debris.splice(0,debris.length-260);
 if(decals.length>150)decals.splice(0,decals.length-150)}
