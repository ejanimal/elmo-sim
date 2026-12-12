/* ---------- pedestrians ---------- */
const PCOL=['#d9a066','#8d5524','#f1c27d','#c68642','#e0ac69'],SHIRT=['#3a64b8','#b83a3a','#3f9a66','#7a4ac2','#d8b53a','#858b98','#2b2d33','#e07a3a'];
const LINES=['Nice night for it.','Watch where you walk!','Is that a pigeon on your shoulder?','Taxi! TAXI!','I have a meeting in ten minutes.','Cold out here.','Hey, I know you.','Not again.','Mind the puddles.'];
function mkPed(x,y){return{id:++pedId,x,y,a:rnd(0,6.28),hp:30,state:'walk',t:rnd(0,3),tx:x,ty:y,col:pick(PCOL),shirt:pick(SHIRT),spd:rnd(10.5,14.5),down:0,brave:Math.random(),friend:null,know:0,says:'',sayT:0,walk:0,phone:0,threat:null,job:pick(['walker','walker','walker','shopper','busker','courier'])}}
function pedSay(p,t){p.says=t;p.sayT=2.4}   // words over someone's head (say() is Pidge)
// On their feet and able to react: not dead, dying or crawling.
const upright=p=>p.state!=='dead'&&p.state!=='dying'&&p.state!=='crawl';
function spawnPed(minD,maxD){if(Math.random()<.35){const d=spawnAtDoor(minD,maxD);if(d)return d}   // some step out of a shop door
 for(let i=0;i<30;i++){const [tx,ty]=pick(sidewalks);const x=tx*T+T/2,y=ty*T+T/2,d=Math.hypot(x-P.x,y-P.y);if(d<minD||d>maxD)continue;
 const p=mkPed(x,y);if(Math.random()<.5&&peds.length){const f=pick(peds);if(!f.friend&&dist(f,p)<400){p.friend=f.id;f.friend=p.id}}peds.push(p);return p}return null}
function pedById(id){return peds.find(p=>p.id===id)}
function pedMove(p,vx,vy,dt){const blocked=p.beach?footBlocked:hitsWorld,nx=p.x+vx*dt;if(!blocked(nx,p.y,4)||tileAt(Math.floor(nx/T),Math.floor(p.y/T))===0)p.x=nx;const ny=p.y+vy*dt;if(!blocked(p.x,ny,4)||tileAt(Math.floor(p.x/T),Math.floor(ny/T))===0)p.y=ny}
function updatePed(p,dt){
 p.sayT-=dt;if(p.sayT<=0)p.says='';
 if(p.beach)p.swim=seaAt(p.x,p.y)&&waterDepth(p.x,p.y)>SWIM_DEPTH;   // out of their depth (sim/beach.js)
 if(p.act&&p.state!=='walk')dropAct(p);       // frightened, hurt, wary: whatever they were doing is forgotten (sim/pedmind.js)
 if(p.kvx||p.kvy)stumble(p,dt);
 if(p.state==='dead')return;
 // shot dead: they stay on their feet for a moment, reeling, before their legs give way
 if(p.state==='dying'){p.dyT-=dt;if(p.dyT<=0){p.state='dead';bodyDown(p)}return}
 if(p.wound)drip(p,dt,p.state==='crawl'?0:1.6,false);
 // shot in the leg: down on the pavement, dragging themselves away from whoever shot them
 if(p.state==='crawl'){p.crawlT+=dt;
  if(p.crawlT>1.8){const ref=p.threat||P,ta=Math.atan2(p.y-ref.y,p.x-ref.x);p.a+=angDiff(p.a,ta)*Math.min(1,dt*.6);p.hitA=p.a;
   pedMove(p,Math.cos(p.a)*3.2,Math.sin(p.a)*3.2,dt);drip(p,dt,2.2,true);
   if(!p.says&&Math.random()<dt*.12)pedSay(p,pick(['Help me...','Please... no...','Somebody help!']))}
  return}
 if(p.stagger>0){p.stagger-=dt;return}      // rocked by a punch
 // run over
 for(const c of cars){if(c.wreck||c.v<45)continue;if(Math.hypot(c.x-p.x,c.y-p.y)<12){p.hp=0;p.state='dead';p.vx=c.vx||DX[c.dir]*c.v;p.vy=c.vy||DY[c.dir]*c.v;markHit(p,Math.atan2(p.vy,p.vx),1.5);puff(p.x,p.y,6,'#a01828',60,.5);bodyDown(p);
  if(c===P.car&&!p.gang){crime(3,p.x,p.y,p)}else if(c.kind==='ai'){c.hit=1.5}
  break}}                                      // one death, however many cars were close
 if(p.state==='dead')return;
 const near=dist(p,P);
 // greetings and memory
 const heat=S.heat[bk(p.x,p.y)]||0;
 if(near<70&&p.state==='walk'&&heat>=2&&p.know<1&&!p.gang){p.know=1;pedSay(p,pick(['That is the courier from the news.','Lock the door, he is back.','Stay away from me.']));p.state='wary';p.t=4}
 if(p.state==='wary'){p.t-=dt;const ax=p.x-P.x,ay=p.y-P.y,d=Math.hypot(ax,ay)||1;pedMove(p,ax/d*p.spd*.7,ay/d*p.spd*.7,dt);if(p.t<=0)p.state='walk'}
 else if(p.state==='flee'){p.t+=dt;const ref=p.threat||P;const ax=p.x-ref.x,ay=p.y-ref.y,d=Math.hypot(ax,ay)||1;pedMove(p,ax/d*34,ay/d*34,dt);p.a=Math.atan2(ay,ax);
  if(p.call&&!p.phone&&p.t>1.5&&p.brave>.35&&!p.called){   // only for something worth calling about (p.call)
  p.called=true;p.phone=3;pedSay(p,'Calling 911!');reportCrime()}
  if(p.t>8||dist(p,ref)>380){p.state='walk';p.t=0}}
 else{ // a calm person: going about their day (sim/pedmind.js)
  if(p.gang){gangThink(p,dt,near)}else{pedThink(p,dt,near);   // gang members: sim/gangs.js
  for(const o of events)if(o.t>0&&(o.kind==='shot'||o.kind==='boom')&&Math.hypot(o.x-p.x,o.y-p.y)<o.r){p.state='flee';p.t=0;p.call=true;p.threat={x:o.x,y:o.y}}}}
 // pushing apart
 if(p.act?.seat&&p.act.here)return;           // sitting on a bench: stays put
 for(const q of peds){if(q===p||q.state==='dead')continue;const dx=p.x-q.x,dy=p.y-q.y,d=Math.hypot(dx,dy);if(d<8&&d>.01){pedMove(p,dx/d*14,dy/d*14,dt)}}
 if(near<8&&!P.car&&p.state!=='flee'){pedMove(p,(p.x-P.x),(p.y-P.y),dt*6)}
}
// hit (from a shot): {a: the way the shot was travelling, f: how hard it shoves, zone: 'head'|'chest'|'arm'|'leg'}
function hurtPed(p,d,src,hit){if(p.state==='dead')return;p.hp-=d;
 const first=!hit||p.hitT!==S.time;   // the pellets of one shotgun blast are one crime
 if(hit){markHit(p,hit.a,hit.f);if(hit.zone)p.wound=true}else puff(p.x,p.y,5,'#a01828',60,.45);
 if(hit&&p.hitF>=1.1&&p.state!=='crawl'&&p.state!=='dying')p.hp=Math.min(p.hp,0);   // knocked off their feet: they don't get back up
 if(p.hp<=0){
  if(p.state==='dying'){p.dyT=Math.min(p.dyT,.15);return}   // shot again while reeling: they go down now
  p.sayT=0;p.says='';if(p.gang)startFight(p.gang);else crime(3,p.x,p.y,p);   // a gang member's death goes unreported, and the crew comes for you (sim/gangs.js)
  if(p.state==='crawl'){p.state='dead';bodyDown(p);return}   // already on the ground
  p.state='dying';
  p.dyT=hit?(hit.zone==='head'?rnd(.05,.2):rnd(.45,1.1)*(1.3-Math.min(1,p.hitF*.5))):.05;
  return}
 if(p.state==='dying')return;
 if(hit&&hit.zone==='leg'&&p.state!=='crawl'){       // the leg gives way: they fall forward, away from the shot, and crawl
  p.state='crawl';p.crawlT=0;p.a=hit.a;p.hitA=hit.a;p.threat=src||{x:P.x,y:P.y};pedSay(p,pick(['My leg!','Aaagh!','I can\'t walk!']))}
 else if(p.state!=='crawl'){p.state='flee';p.t=0;p.call=true;p.threat=src||{x:P.x,y:P.y};if(hit)pedSay(p,pick(['Aagh!','I\'m hit!','Ow!']))}
 if(p.gang){gangHurt(p);return}
 if(first&&(src===P||!src))crime(1.5,p.x,p.y,p)}
// A shove from a shot carries a person a step or two (their own feet catch up in the animation).
function stumble(o,dt){pedMove(o,o.kvx,o.kvy,dt);const k=Math.exp(-dt*4.5);o.kvx*=k;o.kvy*=k;if(Math.abs(o.kvx)+Math.abs(o.kvy)<.5)o.kvx=o.kvy=0}
// Where a body comes to rest, blood pools under the chest (about 5 units from the feet, the way they fell).
function bodyDown(o){const a=o.hitA===undefined?o.a+Math.PI:o.hitA;
 pools.push({x:o.x+Math.cos(a)*5,y:o.y+Math.sin(a)*5,r:1,grow:o.wound?rnd(6,9):rnd(3,5),age:0,rot:Math.random()*6.28})}
// A wounded person drips as they move; a crawling one leaves a smear behind.
function drip(o,dt,rate,smear){if(Math.random()>dt*rate)return;
 const a=o.a;decals.push({x:o.x+Math.cos(a)*(smear?5:0)+rnd(-1,1),y:o.y+Math.sin(a)*(smear?5:0)+rnd(-1,1),r:smear?rnd(.9,1.4):rnd(.25,.55),sx:smear?rnd(2,3):1,t:smear?70:40,rot:smear?a:Math.random()*6.28})}
