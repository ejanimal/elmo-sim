/* ======== gangs in the alleys ========
 Some alleys are a gang's turf (turfs, fixed for the city). A crew of 3-5 hangs out there some of the time, not
 always: whether they are around is rolled again every few minutes. Walk into the alley, or up to them, and they
 warn you off; stay, or hit one of them, and the whole crew fights you with their fists. One of them may carry a
 pistol, and pulls it once guns come out. Gang fights are their own business: nobody calls the police about them
 (sim/peds.js and sim/weapons.js skip crime() for a gang member, p.gang), and a gang member never calls 911.
 Gang members are ordinary peds with p.gang = their turf; updatePed hands them to gangThink. */
const GANGS=[{name:'VIPERS',col:'#2f9a4a'},{name:'JACKALS',col:'#c8342c'},{name:'NINES',col:'#7a4ac8'}];
const turfs=(()=>{const r=rng(4242),list=[];
 for(const b of blocks){if(!b.alley||r()>.4)continue;
  const y=(b.bj*BS+BS/2+1)*T+T/2,x0=(b.bi*BS+3)*T,x1=(b.bi*BS+BS-1)*T;
  list.push({b,x0,x1,y,gang:GANGS[(b.bi+b.bj*3)%GANGS.length],here:r()<.55,rollT:r()*200,crew:[],mode:'idle',warnT:0,guns:false})}
 return list})();
const GANG_WARN=['You lost, courier?','Wrong alley, man.','Turn around. Now.','This ain\'t your street.','Keep walking.'];
const GANG_FIGHT=['Get him!','You asked for it!','Wrong move!','Run his pockets!'];
function turfDist(t,x,y){const cx=clamp(x,t.x0,t.x1);return Math.hypot(x-cx,y-t.y)}
function updateGangs(dt){
 if(P.hurtT>0)P.hurtT-=dt;
 for(const t of turfs){
  t.crew=t.crew.filter(p=>peds.includes(p)&&p.state!=='dead'&&p.state!=='dying');
  t.rollT-=dt;if(t.rollT<=0){t.rollT=rnd(150,300);if(!t.crew.length&&t.mode==='idle')t.here=Math.random()<.55}
  const d=turfDist(t,P.x,P.y),on=!P.car&&!P.inside;
  if(t.here&&!t.crew.length&&d<450&&t.mode==='idle'&&!t.spawned)spawnCrew(t);
  if(d>700){for(const p of t.crew){const i=peds.indexOf(p);if(i>=0)peds.splice(i,1)}t.crew=[];t.mode='idle';t.spawned=false;continue}
  if(t.spawned&&!t.crew.length){t.here=false;t.spawned=false;t.mode='idle';continue}   // all dead or run off: the alley is empty for a while
  // close to them, or in their alley: a warning; then a fight
  const near=t.crew.reduce((m,p)=>Math.min(m,dist(p,P)),1e9);
  if(t.mode==='idle'&&on&&t.crew.length&&(near<55||d<20&&near<150)){t.mode='warn';t.warnT=4.5;const l=t.crew[0];say_(l,pick(GANG_WARN))}
  if(t.mode==='warn'){t.warnT-=dt;
   if(!on||near>170){t.mode='idle';if(t.crew[0])say_(t.crew[0],pick(['Yeah, keep walking.','Smart.','That\'s what I thought.']))}
   else if(t.warnT<=0)startFight(t)}
  if(t.mode==='fight'&&(near>420||P.hp<=0||S.over)){t.mode='idle';t.guns=false}
  if(t.mode==='fight'&&events.some(o=>o.kind==='shot'&&o.t>0&&turfDist(t,o.x,o.y)<250))t.guns=true}}
function spawnCrew(t){t.spawned=true;const n=ri(3,5),cx=rnd(t.x0+60,t.x1-60);
 for(let i=0;i<n;i++){const x=clamp(cx+(i-(n-1)/2)*11+rnd(-2,2),t.x0+10,t.x1-10),y=t.y+rnd(-5,5);
  const p=mkPed(x,y);p.gang=t;p.hp=50;p.brave=rnd(.55,1);p.job='gang';p.friend=null;p.home={x,y};p.armed=i===0&&Math.random()<.5;
  p.idle=pick(['talk','lean','text','talk']);p.atkT=rnd(.3,1.2);p.swing=0;peds.push(p);t.crew.push(p)}}
function startFight(t){if(t.mode==='fight')return;t.mode='fight';if(t.crew.length)say_(pick(t.crew),pick(GANG_FIGHT))}
// A gang member was hit (sim/peds.js hurtPed, sim/weapons.js punch): no fleeing, no 911, the crew fights back.
function gangHurt(p){if(p.state==='flee'||p.state==='wary')p.state='walk';p.call=false;startFight(p.gang);
 if(p.hp<15&&p.brave<.75&&p.state==='walk'){p.state='flee';p.t=0;p.threat={x:P.x,y:P.y};p.call=false;say_(p,pick(['I\'m out!','Forget this!']))}}
// You get hit: health, a jolt of the camera, and Rook flinches (render/sync.js).
function hurtPlayer(d,from){if(P.hp<=0)return;P.hp-=d;P.hurtT=.35;addShake(5);thump(.3);burst(140,.07,'sine',.12,.6);
 if(from)puff(P.x,P.y,3,'#a01828',30,.3)}
function gangThink(p,dt,near){
 const t=p.gang;p.pose=null;p.look=null;p.swing=Math.max(0,p.swing-dt/.4);p.aim=false;
 if(t.mode==='idle'){
  const dx=p.home.x-p.x,dy=p.home.y-p.y,d=Math.hypot(dx,dy);
  if(d>3){pedMove(p,dx/d*12,dy/d*12,dt);p.a=Math.atan2(dy,dx);p.walk+=dt*4;return}
  const mate=t.crew.find(q=>q!==p);
  if(p.idle==='talk'&&mate){p.a+=angDiff(p.a,Math.atan2(mate.y-p.y,mate.x-p.x))*Math.min(1,dt*3);p.pose='talk';talk(p,mate)}
  else p.pose=p.idle;
  if(near<150)p.look={x:P.x,y:P.y};return}
 const ta=Math.atan2(P.y-p.y,P.x-p.x);p.a+=angDiff(p.a,ta)*Math.min(1,dt*8);p.look={x:P.x,y:P.y};
 if(t.mode==='warn'){p.pose='fists';if(near>28){pedMove(p,Math.cos(ta)*9,Math.sin(ta)*9,dt);p.walk+=dt*3}return}
 // the fight. In a car or indoors you are out of reach: they wait for you
 if(P.car||P.inside){p.pose='fists';return}
 if(p.armed&&t.guns){                                // the one with a pistol keeps some distance and shoots
  p.aim=true;const want=70;if(near<want-15)pedMove(p,-Math.cos(ta)*20,-Math.sin(ta)*20,dt);else if(near>want+30)pedMove(p,Math.cos(ta)*26,Math.sin(ta)*26,dt);
  p.atkT-=dt;if(p.atkT<=0&&near<220){p.atkT=rnd(.8,1.5);bang(GUNS.pistol);fx('shot',p.x,p.y,GUNS.pistol.loud,.6);
   const mx=p.x+Math.cos(p.a)*9,my=p.y+Math.sin(p.a)*9;puff(mx,my,4,'#ffd27a',40,.12);
   if(Math.random()<clamp(.55-near/500,.15,.5))hurtPlayer(rnd(9,14),p);else puff(P.x+rnd(-14,14),P.y+rnd(-14,14),3,'#cfc3a8',30,.3)}
  return}
 // the others close in from all sides and swing
 const crew=t.crew.filter(q=>!(q.armed&&t.guns)),k=crew.indexOf(p),n=crew.length||1;
 const around=Math.atan2(p.y-P.y,p.x-P.x)+(k-(n-1)/2)*.35,gx=P.x+Math.cos(around)*10,gy=P.y+Math.sin(around)*10;
 const dx=gx-p.x,dy=gy-p.y,d=Math.hypot(dx,dy);p.pose='fists';
 if(d>2.5){const sp=near>40?32:16;pedMove(p,dx/d*sp,dy/d*sp,dt);p.walk+=dt*sp*.3}
 // only the two closest swing at a time; the rest circle, waiting for an opening
 const closest=crew.slice().sort((x,y)=>dist(x,P)-dist(y,P)).indexOf(p)<2;
 p.atkT-=dt;
 if(p.atkT<=0&&near<14&&closest){p.atkT=rnd(1.3,2.4);p.swing=1;p.side=p.side?0:1;p.strikeT=.17}
 if(p.strikeT>0){p.strikeT-=dt;if(p.strikeT<=0&&dist(p,P)<15)hurtPlayer(rnd(3,6),p)}}
