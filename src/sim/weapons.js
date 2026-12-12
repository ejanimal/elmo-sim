/* ---------- weapons: fists, the stun blaster, real guns from the gun shop, bullets, blood ---------- */
// Scale: Rook is about 13 units tall, so 1 unit is about 0.134 m and gravity (9.8 m/s²) is 73 units/s².
// Bullets fly at their real muzzle speed (a 9mm leaves the barrel at ~360 m/s = 2700 units/s). At that speed a
// bullet moves 45-100 units in one 1/60 s step, so each step it is traced as a line in short pieces and nothing
// it passes through is skipped. They drop under gravity, spread (more the longer you hold the trigger) and
// lose power past their range. Where a bullet hits decides what it does (ZONES below).
const GRAV=73;
const GUNS={
 // power: how much of one full bullet hit a round counts as (a shotgun pellet is a third); rate: seconds between
 // shots; auto: keeps firing while held; mag: rounds per magazine; reload: seconds; speed: muzzle speed (units/s);
 // spread: radians at rest; bloom: spread added per shot up to bloomMax; range: units before power falls off;
 // force: how hard a hit shoves a body; kick: camera shake; loud: how far away people hear it
 fists:  {key:'1',name:'FISTS',        price:0,  ammoPrice:0, melee:true,rate:.4,auto:true,mag:0,reload:0,bloom:0,bloomMax:0,reach:12,force:.3,kick:.6,loud:0},
 stun:   {key:'2',name:'STUN BLASTER', price:0,  ammoPrice:0, power:0, rate:.22,auto:true, mag:0, reload:0,  speed:520, spread:.01, bloom:0,   bloomMax:0,  pellets:1,range:400,force:.35,kick:.4,loud:160},
 pistol: {key:'3',name:'9MM PISTOL',   price:150,ammoPrice:20,power:1, rate:.16,auto:false,mag:12,reload:1.3,speed:2700,spread:.012,bloom:.035,bloomMax:.12,pellets:1,range:300,force:.7, kick:2.5,loud:320},
 shotgun:{key:'4',name:'PUMP SHOTGUN', price:400,ammoPrice:30,power:.34,rate:.85,auto:false,mag:6, reload:2.6,speed:2900,spread:.085,bloom:.04,bloomMax:.1, pellets:9,range:90, force:.32,kick:6,  loud:420},
 smg:    {key:'5',name:'SMG',          price:550,ammoPrice:40,power:1, rate:.075,auto:true,mag:30,reload:1.9,speed:2850,spread:.03, bloom:.018,bloomMax:.16,pellets:1,range:240,force:.5, kick:1.6,loud:340},
 rifle:  {key:'6',name:'ASSAULT RIFLE',price:900,ammoPrice:60,power:1, rate:.11,auto:true,mag:30,reload:2.3,speed:6000,spread:.006,bloom:.014,bloomMax:.08,pellets:1,range:700,force:1.25,kick:3.2,loud:520},
 // a sticky bomb from the bomb shop (shop:'bombs'): fire sticks it to the car in front of you or drops it at your feet;
 // it goes off after BOMB_FUSE. mag: how many you carry (no magazine, no reload)
 bomb:   {key:'7',name:'STICKY BOMB',  price:300,ammoPrice:250,shop:'bombs',bomb:true,rate:.7,auto:false,mag:2,reload:0,bloom:0,bloomMax:0,force:0,kick:0,loud:0}};
// Where a bullet lands on a body, and how many full hits there it takes to kill. A leg hit also drops them:
// they can't stand, so they fall and crawl away.
const ZONES={head:{hits:1,blood:1.5},chest:{hits:3,blood:1},arm:{hits:4,blood:.7},leg:{hits:5,blood:.8,cripple:true}};
const PUNCHES_TO_DROP=6;   // punches that knock someone out for good (the last is an uppercut)
const GUN_IDS=Object.keys(GUNS);
const bullets=[],debris=[];   // debris: blood drops and spent brass, flying under gravity (height z)
const pools=[];               // blood pools under bodies: {x, y, r (now), grow (final r), age, rot}

/* ----- the gun shop: a storefront on a sidewalk near where you start ----- */
const SHOP=(()=>{const t0=findFree(2*BS+5,2*BS+1,[1]);return storefront(Math.floor(t0.x/T),Math.floor(t0.y/T))})();
function nearShop(){return P.inside?P.inside.kind==='gun':!P.car&&Math.hypot(P.x-SHOP.x,P.y-SHOP.y)<34}
function buyGun(id){const g=GUNS[id];if(!g||!g.price)return;
 const have=P.arms[id];
 if(g.bomb){const cost=have?g.ammoPrice:g.price;if(S.cash<cost){toast('NOT ENOUGH CASH','#e0243b');burst(140,.15,'square',.08,.5);return}   // bombs: two at a time
  S.cash-=cost;if(have)have.mag+=g.mag;else{P.arms[id]={mag:g.mag,res:0};P.gun=id}toast('+'+g.mag+' STICKY BOMBS','#ff6a3a');burst(1200,.06,'square',.06,.8);markSave();return}
 if(!have){if(S.cash<g.price){toast('NOT ENOUGH CASH','#e0243b');burst(140,.15,'square',.08,.5);return}
  S.cash-=g.price;P.arms[id]={mag:g.mag,res:g.mag*2};P.gun=id;P.reloadT=0;toast(g.name+' BOUGHT','#ffb62e')}
 else{if(S.cash<g.ammoPrice){toast('NOT ENOUGH CASH','#e0243b');burst(140,.15,'square',.08,.5);return}
  S.cash-=g.ammoPrice;have.res+=g.mag*2;toast('+'+g.mag*2+' ROUNDS','#ffb62e')}
 burst(1200,.06,'square',.06,.8);markSave()}

/* ----- picking, reloading, firing ----- */
function selectGun(id){if(id===P.gun||(GUNS[id].price&&!P.arms[id])||(GUNS[id].bomb&&P.arms[id].mag<=0))return;   // no bombs left: nothing to hold
 P.gun=id;P.reloadT=0;P.bloom=0;P.fire=Math.min(P.fire,.2);burst(500,.04,'square',.05,1.4)}   // a moment to draw, not the last gun's wait
function startReload(){const g=GUNS[P.gun],m=P.arms[P.gun];if(!m||P.reloadT>0||m.mag>=g.mag||m.res<=0)return;P.reloadT=g.reload;burst(260,.08,'square',.05,1.6)}
function updateGun(dt){
 P.fire-=dt;P.flash=Math.max(0,P.flash-dt);P.punchT=Math.max(0,P.punchT-dt);punchTick(dt);P.kick=Math.max(0,P.kick-dt*7);
 const g=GUNS[P.gun];P.bloom=Math.max(0,P.bloom-dt*(g.bloomMax*3+.02));
 if(P.reloadT>0){P.reloadT-=dt;if(P.reloadT<=0){const m=P.arms[P.gun],n=Math.min(g.mag-m.mag,m.res);m.mag+=n;m.res-=n;markSave();burst(700,.05,'square',.06,.7)}}}
function shoot(held){
 if(P.fire>0||S.paused||P.hp<=0)return;
 const g=GUNS[P.gun];
 if(!g.auto&&P.trig)return;                      // semi-automatic: one shot per pull of the trigger
 P.trig=true;
 if(g.melee){if(!P.car)punch(g);return}
 if(g.bomb){plantBomb();return}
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
 // aim up or down at the part of the body under the cursor (aimH: its height, set by updateAim); level otherwise
 const MUZZLE_Z=9.4,ad=Math.hypot(aimX-mx,aimZ-my),va0=aimH>=0&&!P.car&&ad>4?Math.atan2(aimH-MUZZLE_Z,ad):0;
 for(let k=0;k<g.pellets;k++){
  const sp=g.spread+P.bloom,ha=a+(Math.random()+Math.random()-1)*sp,va=va0+(Math.random()+Math.random()-1)*sp*.6,v=g.speed*rnd(.97,1.03);
  bullets.push({x:mx,y:my,z:MUZZLE_Z,vx:Math.cos(ha)*v*Math.cos(va),vy:Math.sin(ha)*v*Math.cos(va),vz:Math.sin(va)*v,trav:0,life:.6,power:g.power,range:g.range,force:g.force})}
 P.bloom=Math.min(g.bloomMax,P.bloom+g.bloom);
 addShake(g.kick);bang(g);fx('shot',o.x,o.y,g.loud,1.2);
 // the spent case flies out to the right of the gun
 if(!P.car){const r=a+Math.PI/2+rnd(-.3,.3),s=rnd(25,40);debris.push({x:mx-Math.cos(a)*4,y:my-Math.sin(a)*4,z:9.5,vx:Math.cos(r)*s,vy:Math.sin(r)*s,vz:rnd(20,32),life:3,brass:true})}
 if(m.mag===0&&m.res>0)startReload()}

/* ----- fists: a punch hits the nearest standing person in front of you, within arm's reach -----
 Punches come in a combo: jab, cross, hook, uppercut (P.punchKind; render/sync.js animates each one). The fist
 lands a moment after the button (PUNCH_LAND), when the arm is out: then a short freeze of the game (S.hitstop)
 sells the impact. The punch that knocks someone out is always a big uppercut, in slow motion. */
const PUNCH_KINDS=['jab','cross','hook','upper'],PUNCH_FORCE={jab:.6,cross:1.1,hook:1.05,upper:1.35},PUNCH_LAND=.09;
function punch(g){
 P.fire=g.rate;P.punchT=.3;S.desc.outfit=P.outfit;
 let best=null,bd=g.reach;
 for(const o of peds.concat(copsOnFoot)){if(lying(o)||o.hp<=0||o.state==='dying')continue;
  const d=Math.hypot(o.x-P.x,o.y-P.y);if(d<bd&&Math.abs(angDiff(aimA,Math.atan2(o.y-P.y,o.x-P.x)))<1){bd=d;best=o}}
 // the combo starts over after a pause
 P.punchN=S.time-P.lastPunch>1.1?0:(P.punchN||0)+1;P.lastPunch=S.time;
 P.punchKind=best&&(best.punches||0)+1>=PUNCHES_TO_DROP?'upper':PUNCH_KINDS[P.punchN%4];
 P.punchSide=P.punchKind==='jab'||P.punchKind==='hook'?0:1;
 if(!best){P.a=aimA;burst(220,.07,'triangle',.04,.5);P.landing=null;return}           // a swing at the air
 P.a=Math.atan2(best.y-P.y,best.x-P.x);P.landing={o:best,t:PUNCH_LAND,g}}
function punchTick(dt){const L=P.landing;if(!L)return;L.t-=dt;if(L.t>0)return;P.landing=null;
 const best=L.o,g=L.g;if(lying(best)||best.hp<=0||best.state==='dying'||Math.hypot(best.x-P.x,best.y-P.y)>g.reach+4)return;
 const a=Math.atan2(best.y-P.y,best.x-P.x),f=g.force*PUNCH_FORCE[P.punchKind];
 thump(.3+f*.15);burst(120,.06,'sine',.15,.6);burst(70,.05,'square',.08,.4);addShake(g.kick*(.6+f*.5));S.hitstop=.05+f*.03;
 puff(best.x-Math.cos(a)*2,best.y-Math.sin(a)*2,3,'#ffffff',30,.15);
 markHit(best,a,f);best.stagger=.6;                                       // rocked back for a moment: room for the next punch
 best.punches=(best.punches||0)+1;const out=best.punches>=PUNCHES_TO_DROP;if(out)best.punches=0;
 if(copsOnFoot.includes(best)){
  if(out){best.stun=rnd(4,6);addWanted(.5,'KNOCKED OUT AN OFFICER')}else if(best.punches===1)addWanted(.5,'ASSAULTED AN OFFICER');
  crime(1,best.x,best.y);return}
 best.hp=Math.max(1,best.hp-2);
 if(out){S.slow=Math.max(S.slow||0,.5);puff(best.x,best.y,4,'#7a0e18',20,.3);hurtPed(best,999,P,{a,f:g.force*3.2});return}   // knocked out cold: they don't get back up
 if(best.gang){gangHurt(best);return}
 best.state='flee';best.t=0;best.threat={x:P.x,y:P.y};if(best.punches===1)pedSay(best,pick(['Hey!','What the—','Stop it!']))
 crime(.8,best.x,best.y,best)}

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
// A standing body: a cylinder BODY_R wide; legs below the hips (LEG_Z), head above HEAD_Z, arms at the sides.
// A body on the ground: a strip 12 long from the feet the way it fell, 3 high, head at the far end.
const BODY_R=3.4,HEAD_Z=10.9,LEG_Z=6.2,BODY_TOP=13.2,ARM_SIDE=1.55;
// Lying down: dead or crawling (for officers: dead, stunned or crawling)
function lying(o){return o.state?(o.state==='dead'||o.state==='crawl'):(o.crawl||o.stun>0||(o.hp<=0&&!(o.dyT>0)))}
// Which part of the body a bullet at (b.x, b.y, b.z) is in, or null for a miss
function bodyHit(o,b){
 const dx=b.x-o.x,dy=b.y-o.y;
 if(lying(o)){if(b.z>3)return null;
  const la=o.hitA===undefined?o.a+Math.PI:o.hitA,ex=Math.cos(la),ey=Math.sin(la),t=clamp(dx*ex+dy*ey,0,12.5),px=dx-ex*t,py=dy-ey*t;
  return px*px+py*py<9?(t>10?'head':'chest'):null}
 if(b.z>BODY_TOP||dx*dx+dy*dy>=BODY_R*BODY_R)return null;
 if(b.z>HEAD_Z)return'head';if(b.z<LEG_Z)return'leg';
 return Math.abs(-dx*Math.sin(o.a)+dy*Math.cos(o.a))>ARM_SIDE?'arm':'chest'}
// Damage for a hit: the share of a full-health body that zone takes per bullet (a hair over, so 3 chest hits kill)
function zoneDamage(o,zone,b){const fall=b.trav>b.range?Math.max(.35,b.range/b.trav):1;return(o.maxHp||30)/ZONES[zone].hits*1.001*b.power*fall}
function updateBullets(dt){
 for(let i=bullets.length-1;i>=0;i--){const b=bullets[i];b.life-=dt;
  b.px=b.x;b.py=b.y;b.pz=b.z;                     // where this step started, for drawing the tracer
  const len=Math.hypot(b.vx,b.vy)*dt,n=Math.max(1,Math.ceil(len/3));let gone=b.life<=0;
  for(let s=0;s<n&&!gone;s++){const h=dt/n;
   b.x+=b.vx*h;b.y+=b.vy*h;b.z+=b.vz*h;b.vz-=GRAV*h;b.trav+=len/n;
   if(b.z<=0){gone=true;puff(b.x,b.y,3,'#8a8478',40,.35);sparks(b.x,b.y,2);break}
   if(solidAt(b.x,b.y)){gone=true;puff(b.x,b.y,4,'#9a948a',50,.4);sparks(b.x,b.y,4);break}
   const ba=Math.atan2(b.vy,b.vx);
   for(const p of peds){if(Math.abs(p.x-b.x)>16||Math.abs(p.y-b.y)>16)continue;const zone=bodyHit(p,b);if(!zone)continue;
    bleed(b,ZONES[zone].blood*(p.state==='dead'?.4:1));
    if(p.state!=='dead')hurtPed(p,zoneDamage(p,zone,b),P,{a:ba,f:b.force,zone});
    gone=true;break}
   if(gone)break;
   for(const o of copsOnFoot){if(Math.abs(o.x-b.x)>16||Math.abs(o.y-b.y)>16)continue;const zone=bodyHit(o,b);if(!zone)continue;
    bleed(b,ZONES[zone].blood*(o.hp<=0?.4:1));
    if(o.hp>0)hurtCop(o,zoneDamage(o,zone,b),ba,b.force,zone);
    gone=true;break}
   if(gone)break;
   for(const c of cars){if(c.wreck||c===P.car||b.z>9)continue;
    // the car as a box: 22 long, 11 wide, turned to its heading
    const dx=b.x-c.x,dy=b.y-c.y,ca=Math.cos(c.a),sa=Math.sin(c.a);
    if(Math.abs(dx*ca+dy*sa)<11&&Math.abs(-dx*sa+dy*ca)<5.5){hurtCar(c,10*b.power,true);if(c.kind==='ai'){crime(1,c.x,c.y);c.hit=1}sparks(b.x,b.y,6);thump(.06);gone=true;break}}}
  if(gone)bullets.splice(i,1)}}
function sparks(x,y,n){puff(x,y,n,'#ffd27a',90,.18)}
function hurtCop(o,d,a,f,zone){
 const first=o.hitT!==S.time;   // count a shotgun blast as one crime, not nine
 const wasDown=lying(o);o.hp-=d;markHit(o,a,f);
 if(o.hp<=0){if(!(o.dyT>0)){o.dyT=wasDown?.01:zone==='head'?rnd(.05,.2):rnd(.35,.9);addWanted(1.5,'KILLED AN OFFICER');crime(3,o.x,o.y)}}
 else{if(zone==='leg'&&!o.crawl){o.crawl=true;o.crawlT=0;o.a=a}
  else if(o.hitF>=1)o.stun=Math.max(o.stun,rnd(1.6,2.4));
  if(first){addWanted(.8,'SHOT AN OFFICER');crime(2,o.x,o.y)}}}
// The renderer reads hitT/hitA/hitF to flinch and to fall the way the shot pushed them.
function markHit(o,a,f){if(o.hitT===S.time)o.hitF+=f;else o.hitF=f;   // pellets of one shotgun blast add up
 o.hitT=S.time;o.hitA=a;o.kvx=(o.kvx||0)+Math.cos(a)*f*34;o.kvy=(o.kvy||0)+Math.sin(a)*f*34;
 const v=Math.hypot(o.kvx,o.kvy);if(v>55){o.kvx*=55/v;o.kvy*=55/v}}   // a shove is a stumble of a few steps, not a flight

/* ----- blood: a spray out the far side along the bullet's path, a little back toward the shooter ----- */
// Most of it leaves with the bullet out the far side in a cone, in drops of every size (big ones fall short,
// fine ones carry); a little spatters back toward the shooter. A fine red mist hangs for a moment.
function bleed(b,amt){
 amt*=Math.max(.35,b.power);                     // a shotgun pellet bleeds less than a full round
 const a=Math.atan2(b.vy,b.vx),n=Math.round(rnd(6,10)*amt);
 for(let k=0;k<n;k++){const back=k<2,size=rnd(.4,1.6),da=a+(back?Math.PI:0)+rnd(-.35,.35)*(1.6-size*.5),s=rnd(14,48)*(back?.4:1)*Math.min(1,amt)/Math.sqrt(size);
  debris.push({x:b.x,y:b.y,z:b.z,vx:Math.cos(da)*s,vy:Math.sin(da)*s,vz:rnd(-6,18),life:2,blood:true,size})}
 puff(b.x,b.y,Math.round(3*amt)+1,'#6e0a14',22,.25)}
function updateDebris(dt){
 for(let i=debris.length-1;i>=0;i--){const d=debris[i];d.life-=dt;
  const drag=Math.exp(-dt*1.2);d.vx*=drag;d.vy*=drag;
  d.x+=d.vx*dt;d.y+=d.vy*dt;d.z+=d.vz*dt;d.vz-=GRAV*dt;
  if(solidAt(d.x,d.y)){d.life=0}
  else if(d.z<=.2){
   if(d.blood){const v=Math.hypot(d.vx,d.vy);   // lands: a spot on the pavement, stretched out the way the drop was flying
    decals.push({x:d.x,y:d.y,r:d.size*rnd(.5,.8),sx:1+Math.min(2.5,v/25),t:60,rot:Math.atan2(d.vy,d.vx)});d.life=0}
   else if(d.vz<-8){d.z=.2;d.vz*=-.35;d.vx*=.6;d.vy*=.6;if(Math.random()<.5)burst(rnd(2800,3600),.03,'triangle',.02,1)}   // brass bounces and tinkles
   else{d.z=.2;d.vz=0;d.vx*=.8;d.vy*=.8}}
  if(d.life<=0)debris.splice(i,1)}
 if(debris.length>260)debris.splice(0,debris.length-260);
 if(decals.length>150)decals.splice(0,decals.length-150);
 // pools under bodies spread for a while (blood keeps coming), and slowly darken as they dry (the renderer reads age)
 for(let i=pools.length-1;i>=0;i--){const q=pools[i];q.age+=dt;if(q.r<q.grow)q.r+=(q.grow-q.r)*Math.min(1,dt*.25);if(q.age>120)pools.splice(i,1)}
 if(pools.length>24)pools.splice(0,pools.length-24)}

/* ----- sticky bombs: stuck to a car (it rides along) or lying on the ground; a fast beep, then a blast ----- */
const bombs=[],BOMB_FUSE=4;
function plantBomb(){const m=P.arms.bomb;if(!m||m.mag<=0)return;
 m.mag--;P.fire=GUNS.bomb.rate;markSave();burst(1500,.05,'square',.06,1.2);
 const o=P.car||P,a=P.car?P.car.a+Math.PI:P.a;          // from a car: dropped behind it
 let best=null,bd=30;if(!P.car)for(const c of cars){if(c.wreck)continue;const d=dist(c,P),fa=Math.abs(angDiff(P.a,Math.atan2(c.y-P.y,c.x-P.x)));if(d<bd&&fa<1.1){bd=d;best=c}}
 if(best){const ca=Math.cos(best.a),sa=Math.sin(best.a),dx=P.x-best.x,dy=P.y-best.y;
  const f=clamp(dx*ca+dy*sa,-CAR_HL+4,CAR_HL-4),sd=(-dx*sa+dy*ca>=0?1:-1)*(CAR_HW+.4);   // on the door on your side
  bombs.push({car:best,f,s:sd,x:best.x+ca*f-sa*sd,y:best.y+sa*f+ca*sd,fuse:BOMB_FUSE});toast('BOMB STUCK ON','#ff6a3a')}
 else bombs.push({car:null,x:o.x+Math.cos(a)*(P.car?16:8),y:o.y+Math.sin(a)*(P.car?16:8),fuse:BOMB_FUSE});
 if(m.mag===0&&P.gun==='bomb')P.gun='fists'}
function updateBombs(dt){
 for(let i=bombs.length-1;i>=0;i--){const b=bombs[i];
  if(b.car&&!cars.includes(b.car))b.car=null;          // the car is gone (despawned far away): the bomb stays where it was
  if(b.car){const c=b.car,ca=Math.cos(c.a),sa=Math.sin(c.a);b.x=c.x+ca*b.f-sa*b.s;b.y=c.y+sa*b.f+ca*b.s}
  const before=b.fuse;b.fuse-=dt;
  const beat=b.fuse>1.5?.5:.15;if(Math.floor(before/beat)!==Math.floor(b.fuse/beat)&&dist(b,here())<500)burst(1700,.03,'square',.05,1);   // the beeping speeds up
  if(b.fuse>0)continue;
  bombs.splice(i,1);
  if(b.car&&!b.car.wreck)explode(b.car);else blastAt(b.x,b.y,null);
  crime(3,b.x,b.y);addWanted(1,'EXPLOSION')}}
