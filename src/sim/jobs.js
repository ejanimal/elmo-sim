/* ======== side jobs: taxi fares, street races, hidden packages, courier runs, the spray shop ========
 One job runs at a time, in S.job; its target (S.job.target) gets a ring in the street and a dot on the minimap. */

/* ----- hidden packages: twenty boxes tucked into alleys, parks and quiet corners, the same every visit ----- */
const PACKAGES=(()=>{const r=rng(4242),out=[],TRIES=4000;
 for(let i=0;i<TRIES&&out.length<20;i++){const [tx,ty]=sidewalks[Math.floor(r()*sidewalks.length)],b=blockAt(tx,ty),ly=ty%BS;
  const alley=b.alley&&ly===BS/2+1,park=b.kind==='park';if(!alley&&!park&&r()<.85)continue;   // mostly in alleys and parks
  const x=tx*T+T/2+(r()-.5)*14,y=ty*T+T/2+(r()-.5)*14;
  if(out.some(o=>Math.hypot(o.x-x,o.y-y)<900))continue;out.push({x,y})}
 return out})();
const PACKAGE_CASH=100,ALL_PACKAGES_CASH=2000;
function checkPackages(){const o=P.car||P;if(P.inside)return;
 PACKAGES.forEach((k,i)=>{if(S.found.includes(i)||Math.hypot(o.x-k.x,o.y-k.y)>(P.car?16:10))return;
  S.found.push(i);S.cash+=PACKAGE_CASH;markSave();burst(660,.25,'triangle',.08,1.6);
  toast('HIDDEN PACKAGE '+S.found.length+' / '+PACKAGES.length+'  +$'+PACKAGE_CASH,'#ffb62e');
  if(S.found.length===1)say('Pidge: Somebody stashed cash in this city. Twenty boxes. I can smell cardboard a mile off. Kinda.');
  if(S.found.length===PACKAGES.length){S.cash+=ALL_PACKAGES_CASH;toast('ALL PACKAGES FOUND  +$'+ALL_PACKAGES_CASH,'#ffb62e')}})}

/* ----- street races: drive into the checkered ring and stop to race two rivals through the checkpoints ----- */
// Intersections are the corners of the block grid; a race is a run of straight legs between them along roads.
const crossing=(bi,bj)=>({x:bi*BS*T+T,y:bj*BS*T+T});
function roadBetween(a,b){const n=Math.ceil(Math.hypot(b.x-a.x,b.y-a.y)/(T/2));
 for(let i=0;i<=n;i++){const x=a.x+(b.x-a.x)*i/n,y=a.y+(b.y-a.y)*i/n;if(tileAt(Math.floor(x/T),Math.floor(y/T))!==0)return false}return true}
function raceRoute(seed,bi,bj,legs){const r=rng(seed);let tries=0;
 while(tries++<200){const pts=[crossing(bi,bj)],seen=new Set([bi+','+bj]);let ci=bi,cj=bj,last=-1,ok=true;
  for(let l=0;l<legs&&ok;l++){ok=false;
   for(let k=0;k<12;k++){const d=Math.floor(r()*4);if(d===(last+2)%4)continue;const n=2+Math.floor(r()*3),ni=ci+DX[d]*n,nj=cj+DY[d]*n;
    if(ni<0||nj<0||ni>=BW||nj>=BW||seen.has(ni+','+nj))continue;const p=crossing(ni,nj);if(!roadBetween(pts[pts.length-1],p))continue;
    pts.push(p);seen.add(ni+','+nj);ci=ni;cj=nj;last=d;ok=true;break}}
  if(ok)return pts}
 return[crossing(bi,bj),crossing(bi,bj+2)]}
const RACES=[{name:'MIDTOWN SPRINT',route:raceRoute(71,1,3,7),prize:500},{name:'QUEENS LOOP',route:raceRoute(93,11,8,8),prize:600}];
const RACE_RIVALS=2,CHECK_R=45;
function routeLen(rt){let s=0;for(let i=1;i<rt.length;i++)s+=Math.hypot(rt[i].x-rt[i-1].x,rt[i].y-rt[i-1].y);return s}
// where a rival is after s units along the route: position, heading, and how far to the next corner
function routeAt(rt,s){for(let i=1;i<rt.length;i++){const a=rt[i-1],b=rt[i],L=Math.hypot(b.x-a.x,b.y-a.y);
  if(s<=L||i===rt.length-1){const k=Math.min(1,s/L);return{x:a.x+(b.x-a.x)*k,y:a.y+(b.y-a.y)*k,a:Math.atan2(b.y-a.y,b.x-a.x),corner:i<rt.length-1?L-s:1e9}}s-=L}}
function startRace(R){const rt=R.route,a0=Math.atan2(rt[1].y-rt[0].y,rt[1].x-rt[0].x),rivals=[];
 for(let i=0;i<RACE_RIVALS;i++){const side=i?14:-14,back=-26-i*20;
  const c=mkCar(rt[0].x+Math.cos(a0)*back-Math.sin(a0)*side,rt[0].y+Math.sin(a0)*back+Math.cos(a0)*side,0,'racer');
  c.a=a0;c.rs=back;c.rv=0;c.top=rnd(170,195);c.lane=side*.55;c.col=pick(['#d8243a','#1d7ad8','#e8e8ea']);cars.push(c);rivals.push(c)}
 S.job={kind:'race',race:R,cp:1,rivals,count:3.5,t:0,len:routeLen(rt),target:rt[1],text:R.name+': GET READY'};
 say('Pidge: A street race? With my feathers? Fine. Hit the checkpoints, beat the other two.')}
function updateRace(dt){const J=S.job,rt=J.race.route,c=P.car;
 if(!c||c.wreck){endRace('RACE ABANDONED',0);return}
 if(J.count>0){const before=Math.ceil(J.count);J.count-=dt;const now=Math.ceil(J.count);
  if(now!==before)toast(now>0?String(now):'GO!',now>0?'#fff':'#35e0c2'),burst(now>0?440:880,.18,'square',.06,1);
  for(const r of J.rivals){const p=routeAt(rt,Math.max(0,r.rs));if(r.rs<0){r.x=rt[0].x+Math.cos(p.a)*r.rs-Math.sin(p.a)*r.lane;r.y=rt[0].y+Math.sin(p.a)*r.rs+Math.cos(p.a)*r.lane}}
  return}
 J.t+=dt;
 // rivals: flat out on the straights, braking for each corner
 for(const r of J.rivals){if(r.done)continue;
  const p=routeAt(rt,Math.max(0,r.rs)),want=Math.min(r.top,70+Math.max(0,p.corner-10)*.9);
  r.rv+=clamp(want-r.rv,-260*dt,115*dt);r.rs+=r.rv*dt;
  const q=routeAt(rt,Math.max(0,r.rs));r.a+=angDiff(r.a,q.a)*Math.min(1,dt*7);
  r.x=q.x-Math.sin(q.a)*r.lane;r.y=q.y+Math.cos(q.a)*r.lane;r.v=r.rv;r.vx=Math.cos(r.a)*r.rv;r.vy=Math.sin(r.a)*r.rv;
  if(r.rs>=J.len){r.done=true;r.rv=0;r.v=0;r.vx=r.vy=0;J.ahead=(J.ahead||0)+1}}
 const t=rt[J.cp];
 if(Math.hypot(c.x-t.x,c.y-t.y)<CHECK_R){J.cp++;burst(990,.12,'square',.05,1.2);
  if(J.cp>=rt.length){const place=1+(J.ahead||0);endRace(place===1?'YOU WIN  +$'+J.race.prize:place===2?'2ND PLACE  +$150':'3RD PLACE',place===1?J.race.prize:place===2?150:0);return}
  J.target=rt[J.cp]}
 if(Math.hypot(c.x-J.target.x,c.y-J.target.y)>1600){endRace('RACE ABANDONED',0);return}
 const place=1+J.rivals.filter(r=>r.done||r.rs>progressOf(J,c)).length;
 J.text=J.race.name+' · CHECKPOINT '+J.cp+'/'+(rt.length-1)+' · '+['1ST','2ND','3RD'][Math.min(2,place-1)]+' · '+J.t.toFixed(1)+'s'}
function progressOf(J,c){const rt=J.race.route;let s=0;for(let i=1;i<J.cp;i++)s+=Math.hypot(rt[i].x-rt[i-1].x,rt[i].y-rt[i-1].y);
 return s+Math.max(0,Math.hypot(rt[J.cp].x-rt[J.cp-1].x,rt[J.cp].y-rt[J.cp-1].y)-Math.hypot(rt[J.cp].x-c.x,rt[J.cp].y-c.y))}
function endRace(msg,prize){const J=S.job;for(const r of J.rivals){r.kind='parked';r.street=true;r.parked=true;r.v=r.vx=r.vy=0;r.dir=((Math.round(r.a/(Math.PI/2))%4)+4)%4}
 if(prize){S.cash+=prize;markSave()}toast(msg,prize?'#35e0c2':'#e0243b');S.job=null;S.raceCool=S.time}
function raceStartNear(){if(!P.car||S.job||S.time-(S.raceCool||-99)<8)return null;
 return RACES.find(R=>Math.hypot(P.car.x-R.route[0].x,P.car.y-R.route[0].y)<40)||null}

/* ----- taxi fares: drive a taxi and people flag you down; take them where they are going before time runs out ----- */
function newFare(){const c=P.car;let best=null;
 for(const p of peds){if(p.state!=='walk'||p.friend||p.fare)continue;const d=Math.hypot(p.x-c.x,p.y-c.y);if(d>140&&d<420&&(!best||Math.random()<.3))best=p}
 if(!best)return;best.fare=true;pedSay(best,pick(['Taxi! TAXI!','Hey, cab!','Over here!']));
 S.job={kind:'taxi',stage:'pickup',ped:best,target:best,text:'TAXI: pick up the fare waving at the yellow ring'}}
function updateTaxi(dt){const J=S.job,c=P.car;
 if(!c||!c.taxi){if(J.stage==='ride')dropFare('Hey! You can\'t just leave me here!',0);S.job=null;return}
 if(J.stage==='pickup'){const p=J.ped;
  if(!peds.includes(p)||p.state!=='walk'){S.job=null;return}
  p.tx=p.x;p.ty=p.y;p.t=99;p.a=Math.atan2(c.y-p.y,c.x-p.x);                     // waits at the curb, watching for you
  if(Math.hypot(c.x-p.x,c.y-p.y)<30&&c.v<18){
   peds.splice(peds.indexOf(p),1);
   const pick_=()=>{for(let i=0;i<60;i++){const [tx,ty]=pick(sidewalks),x=tx*T+T/2,y=ty*T+T/2,d=Math.hypot(x-c.x,y-c.y);if(d>900&&d<2600&&!solidAt(x,y))return{x,y,d}}return null};
   const dst=pick_();if(!dst){S.job=null;return}
   J.stage='ride';J.target={x:dst.x,y:dst.y};J.pay=Math.round(25+dst.d/18);J.timer=dst.d/80+20;J.zone=crossStreet(dst.x,dst.y);
   subtitle('Passenger',pick(['Take me to '+J.zone+', and step on it!',J.zone+', please. I\'m late.','Hi. '+J.zone+'. Don\'t take the scenic route.']))}
  return}
 // riding: get there before the meter runs out; a passenger bails if the police start chasing you
 J.timer-=dt;J.text='TAXI: '+J.zone+' · $'+J.pay+' · '+Math.max(0,Math.ceil(J.timer))+'s';
 if(S.wanted>=1){dropFare('I\'m not getting arrested with you! Let me out!',0);return}
 if(J.timer<=0){dropFare('Forget it, I\'ll walk!',0);return}
 if(Math.hypot(c.x-J.target.x,c.y-J.target.y)<40&&c.v<30){const tip=Math.round(J.timer*1.5);dropFare(pick(['Thanks, keep the change.','Not bad, driver.','Made it! Thanks!']),J.pay+tip)}}
function dropFare(line,pay){const J=S.job,c=P.car||P,q=mkPed(c.x+Math.cos((c.a||0)+Math.PI/2)*16,c.y+Math.sin((c.a||0)+Math.PI/2)*16);
 if(!solidAt(q.x,q.y))peds.push(q);
 subtitle('Passenger',line);
 if(pay){S.cash+=pay;markSave();toast('FARE  +$'+pay,'#ffb62e')}
 S.job=null;S.fareWait=4}

function updateJobs(dt){
 checkPackages();updateSpray();
 if(S.job){if(S.job.kind==='race')updateRace(dt);else if(S.job.kind==='courier')updateCourier(dt);else updateTaxi(dt);return}
 if(courierStartNear()){courierParcel(DEPOT,0);say('Pidge: Back on the clock. Address is on the map. Go, go, go.');return}
 const R=raceStartNear();
 if(R){S.hint=P.car.v<30?'':'STOP IN THE RING TO RACE';if(P.car.v<30)startRace(R);return}
 if(!P.car||!P.car.taxi)return;
 if(!P.duty){S.hint='<kbd>H</kbd> TAXI DUTY';return}                              // H in a taxi: start taking fares
 if(S.wanted<1){S.fareWait=(S.fareWait||3)-dt;if(S.fareWait<=0){S.fareWait=3;newFare()}}}

/* ----- courier runs: Rook's day job. Walk or drive into the blue ring at the depot and dispatch hands you a
 parcel for an address across town. Get it there before the clock runs out; each parcel delivered in a row pays
 more and the next one comes straight over the radio. Late, and the run is over. ----- */
const DEPOT=storefront(2*BS+8,2*BS+5,[SHOP,...ROOMS.map(R=>R.door)]);
const COURIER_STREAK_MAX=4;
function courierParcel(from,streak){
 for(let i=0;i<80;i++){const [tx,ty]=pick(sidewalks),x=tx*T+T/2,y=ty*T+T/2,d=Math.hypot(x-from.x,y-from.y);
  if(d<700||d>2300||solidAt(x,y))continue;
  const pay=Math.round((40+d/20)*(1+.25*Math.min(streak,COURIER_STREAK_MAX)));
  S.job={kind:'courier',target:{x,y},d,timer:d/62+25,pay,streak,zone:crossStreet(x,y),text:''};
  toast('PARCEL FOR '+S.job.zone,'#5ab0ff');return true}
 return false}
function courierStartNear(){if(S.job||P.inside||S.wanted>=1)return false;const o=P.car||P;
 return Math.hypot(o.x-DEPOT.x,o.y-DEPOT.y)<(P.car?30:16)&&(!P.car||P.car.v<30)}
function updateCourier(dt){const J=S.job,o=P.inside?P:P.car||P;
 J.timer-=dt;J.text='COURIER: '+J.zone+' · $'+J.pay+(J.streak?' · STREAK x'+(J.streak+1):'')+' · '+Math.max(0,Math.ceil(J.timer))+'s';
 if(J.timer<=0){toast('TOO LATE · RUN OVER','#e0243b');say('Pidge: Late again. Dispatch says come back when you can read a clock.');S.job=null;return}
 if(P.inside||Math.hypot(o.x-J.target.x,o.y-J.target.y)>(P.car?40:20)||(P.car&&P.car.v>30))return;
 const tip=Math.round(J.timer*.8);S.cash+=J.pay+tip;markSave();burst(780,.2,'triangle',.08,1.5);
 toast('DELIVERED  +$'+(J.pay+tip),'#35e0c2');
 if(J.streak===0)say('Pidge: Signed for. Dispatch has another one already. They love you. They don\'t say it.');
 const at={x:J.target.x,y:J.target.y};S.job=null;courierParcel(at,J.streak+1)}

/* ----- the spray shop: drive into the paint bay and stop. For $100 the car is fixed, painted a new colour, and
 the police lose its description: any wanted level is wiped. One car per visit: drive out before the next. ----- */
const SPRAY=storefront(3*BS+8,BS+5,[SHOP,DEPOT,...ROOMS.map(R=>R.door)]);
const SPRAY_COST=100,SPRAY_COLORS=['#1d3b6a','#6a1d1d','#2e5a2e','#d8d4cc','#141416','#c46a1a','#5a2e6a','#8a8f96'];
function sprayNear(){return!!P.car&&Math.hypot(P.car.x-SPRAY.x,P.car.y-SPRAY.y)<26}
function updateSpray(){
 if(!sprayNear()){S.sprayed=false;return}
 if(S.sprayed||P.car.wreck)return;
 if(P.car.v>12){S.hint='STOP IN THE PAINT BAY · $'+SPRAY_COST;return}
 S.sprayed=true;
 if(S.cash<SPRAY_COST){toast('SPRAY SHOP: $'+SPRAY_COST+', COME BACK WITH CASH','#e0243b');return}
 respray(P.car);S.cash-=SPRAY_COST;markSave()}
function respray(c){
 c.hp=100;c.burn=0;c.dents=[];c.glass={};c.lost=[];c.crash=0;
 c.col=pick(SPRAY_COLORS.filter(k=>k!==c.col));c.taxi=false;
 c.id=++carId;                                    // a new id: render/sync.js draws it again, clean and in the new colour
 const hadStars=S.wanted>=1;S.wanted=0;S.unseen=0;S.bust=0;S.desc.veh=0;S.status='';
 toast(hadStars?'NEW PAINT · COPS LOST YOU':'FIXED AND RESPRAYED','#35e0c2');
 burst(300,.5,'sawtooth',.05,.6)}
