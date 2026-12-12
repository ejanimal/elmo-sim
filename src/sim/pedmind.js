/* ======== what people do with their day ========
 A calm person (state 'walk') has needs that grow while they are out: food, shopping, a sit-down, company.
 chooseAct weighs them against the hour and the weather and picks what to do next (p.act):
   stroll  walk somewhere a few blocks away, stopping now and then at a shop window
   errand  walk to a shop door and go in; they come back out a while later. The bodega, the diner and the gun shop
           are real rooms (sim/interiors.js): people who go in there are inside when you walk in (R.guests)
   sit     take a free seat on a bench (BENCHES, laid out by render/furniture.js), maybe on the phone
   hang    lean on a wall, or join someone already hanging out and talk
 Friends walk side by side, sit together and talk in turns. People walk the sidewalks and cross at the corners,
 and they look both ways first (routeTo, roadClear). They stop to stare at a crash or a body and film it, help
 someone who was knocked down, jump out of the way of a car they see coming, put their hands up when you point
 a gun at them, and turn their head to look at you when you walk past.
 Fields the renderer reads: p.pose ('sit', 'sitphone', 'text', 'talk', 'lean', 'browse', 'film', 'kneel', 'handsup', 'hail')
 (render/person-rig.js crowdPose), p.look ({x, y} to turn the head to), p.seatH (the seat height when sitting). */
const BENCHES=[];   // {x, y, a, seats:[{x, y, by}]}; a: the way a sitter faces (toward the street)
const indoors=[];   // people inside an ordinary shop: {p, t, door}; they are out of `peds` until they walk back out
const CONVOS=[
 ['Did you see the game last night?','Don\'t even talk to me about it.'],
 ['My landlord raised the rent again.','Again? This city, man.'],
 ['You hungry?','I could eat. Diner?'],
 ['I swear that pigeon follows him around.','Pigeons don\'t follow people.'],
 ['Where were you Friday?','Working. Always working.'],
 ['They\'re closing the laundromat.','Where am I supposed to go now?'],
 ['You hear the sirens last night?','Every night. I sleep through it now.'],
 ['That coffee place is fourteen dollars a cup.','For coffee?'],
 ['My cousin got a job at the docks.','Good for him. Pays?'],
 ['Is it gonna rain?','It\'s always gonna rain.']];
const LOOK_LINES=['Did you see that?!','Is he okay?','Oh my god...','Somebody call an ambulance!','I got it all on video.','Every night in this city.'];

// ---------- walking the street grid ----------
// Every block's sidewalk is a ring with four corners. People walk along a ring, and cross the street from a corner
// to the facing corner of the next block, where the crosswalks are. Water blocks (the river) are not walked.
function blockRing(bi,bj){
 if(bi<0||bj<0||bi>=BW||bj>=BW)return null;const b=blocks[bj*BW+bi];if(!b||b.kind==='water')return null;
 const x0=(bi*BS+2)*T+T/2,x1=(bi*BS+BS-1)*T+T/2,y0=(bj*BS+2)*T+T/2,y1=(bj*BS+BS-1)*T+T/2;
 return{bi,bj,x0,x1,y0,y1,open:b.kind==='park'||b.kind==='plaza'}}
function ringCorner(r,c){return{x:c===0||c===3?r.x0:r.x1,y:c<2?r.y0:r.y1}}
// The nearest point on a block's sidewalk ring, and the two corners at the ends of that side.
function ringSide(r,x,y){const cx=clamp(x,r.x0,r.x1),cy=clamp(y,r.y0,r.y1);
 const d=[Math.abs(y-r.y0),Math.abs(x-r.x1),Math.abs(y-r.y1),Math.abs(x-r.x0)];let s=0;for(let i=1;i<4;i++)if(d[i]<d[s])s=i;
 return s===0?{x:cx,y:r.y0,c:[0,1]}:s===1?{x:r.x1,y:cy,c:[1,2]}:s===2?{x:cx,y:r.y1,c:[3,2]}:{x:r.x0,y:cy,c:[0,3]}}
function blockIdx(v){return Math.floor(v/T/BS)}
// A list of waypoints from where p is to (tx, ty). A waypoint with cross:true is reached by crossing a street.
function routeTo(p,tx,ty){
 const si=blockIdx(p.x),sj=blockIdx(p.y),ti=blockIdx(tx),tj=blockIdx(ty),rs=blockRing(si,sj),rt=blockRing(ti,tj);
 p.pi=0;p.go=false;p.waitT=0;p.stuck=0;
 if(!rs||!rt||Math.abs(si-ti)>4||Math.abs(sj-tj)>4){p.path=[{x:tx,y:ty}];return}
 const a=ringSide(rs,p.x,p.y),b=ringSide(rt,tx,ty);
 if(si===ti&&sj===tj&&(rs.open||a.c[0]===b.c[0]&&a.c[1]===b.c[1])){p.path=[{x:a.x,y:a.y},{x:b.x,y:b.y},{x:tx,y:ty}];return}
 // Dijkstra over the corners of the blocks around both ends (a few dozen nodes)
 const i0=Math.min(si,ti)-1,i1=Math.max(si,ti)+1,j0=Math.min(sj,tj)-1,j1=Math.max(sj,tj)+1,nw=i1-i0+1;
 const key=(bi,bj,c)=>((bj-j0)*nw+(bi-i0))*4+c,N=nw*(j1-j0+1)*4,START=N,END=N+1;
 const pos=[],ring=[],cost=new Float64Array(N+2).fill(1e9),from=new Int32Array(N+2).fill(-1),cross=new Uint8Array(N+2),done=new Uint8Array(N+2);
 for(let bj=j0;bj<=j1;bj++)for(let bi=i0;bi<=i1;bi++){const r=blockRing(bi,bj);for(let c=0;c<4;c++){const k=key(bi,bj,c);ring[k]=r;pos[k]=r?ringCorner(r,c):null}}
 pos[START]={x:a.x,y:a.y};pos[END]={x:b.x,y:b.y};cost[START]=0;
 const edges=k=>{const out=[];
  if(k===START){for(const c of rs.open?[0,1,2,3]:a.c)out.push([key(si,sj,c),0]);return out}
  if(k===END)return out;
  const c=k%4,cell=(k-c)/4,bi=i0+cell%nw,bj=j0+(cell-cell%nw)/nw,r=ring[k];
  for(const d of r.open?[1,2,3]:[1,3])out.push([key(bi,bj,(c+d)%4),0]);
  // across the street to the next block's facing corner
  const nb=(di,dj,c2)=>{const ni=bi+di,nj=bj+dj;if(ni<i0||ni>i1||nj<j0||nj>j1)return;const k2=key(ni,nj,c2);if(ring[k2])out.push([k2,1])};
  if(c===1)nb(1,0,0);if(c===2){nb(1,0,3);nb(0,1,1)}if(c===0){nb(-1,0,1);nb(0,-1,3)}if(c===3){nb(-1,0,2);nb(0,1,0)}if(c===1)nb(0,-1,2);
  if(bi===ti&&bj===tj&&(r.open||b.c.includes(c)))out.push([END,0]);
  return out};
 for(;;){let k=-1,best=1e9;for(let i=0;i<N+2;i++)if(!done[i]&&cost[i]<best){best=cost[i];k=i}
  if(k<0||k===END)break;done[k]=1;
  for(const[n,cr]of edges(k)){if(!pos[n]||done[n])continue;const c=best+Math.hypot(pos[n].x-pos[k].x,pos[n].y-pos[k].y)+cr*40;
   if(c<cost[n]){cost[n]=c;from[n]=k;cross[n]=cr}}}
 if(from[END]<0){p.path=[{x:tx,y:ty}];return}
 const path=[{x:tx,y:ty}];for(let k=END;k>=0;k=from[k]){path.push({x:pos[k].x,y:pos[k].y,cross:!!cross[k]});if(k===START)break}
 path.reverse();p.path=path}
// Will a car pass close to the line from (ax, ay) to (bx, by) in the next few seconds?
function roadClear(ax,ay,bx,by,secs){
 const lx=bx-ax,ly=by-ay,L2=lx*lx+ly*ly||1;
 for(const c of cars){if(c.wreck)continue;const[vx,vy]=carVel(c);if(vx*vx+vy*vy<64)continue;
  if(Math.abs(c.x-ax)>600||Math.abs(c.y-ay)>600)continue;
  for(let t=0;t<=secs;t+=.35){const x=c.x+vx*t,y=c.y+vy*t,u=clamp(((x-ax)*lx+(y-ay)*ly)/L2,0,1);
   if(Math.hypot(x-ax-lx*u,y-ay-ly*u)<24)return false}}
 return true}
// One step along p.path. Returns true once the last waypoint is reached.
function walkPath(p,dt,mul){
 const w=p.path&&p.path[p.pi];if(!w)return true;
 if(w.cross&&!p.go){          // at the curb: look both ways, wait for a gap in the traffic
  p.waitT+=dt;p.chkT=(p.chkT||0)-dt;
  const ta=Math.atan2(w.y-p.y,w.x-p.x);p.a+=angDiff(p.a,ta)*Math.min(1,dt*6);
  const side=Math.sin(p.waitT*1.3)>0?1:-1;p.look={x:p.x+Math.cos(ta+side*1.3)*60,y:p.y+Math.sin(ta+side*1.3)*60};
  if(p.chkT<=0){p.chkT=.3;
   const patience=p.job==='courier'?5:8+p.brave*10;
   if(roadClear(p.x,p.y,w.x,w.y,3.6)||p.waitT>patience){p.go=true;p.hurry=p.waitT>patience?1.8:1}}
  if(!p.go)return false}
 if(w.cross&&p.go){p.chkT=(p.chkT||0)-dt;if(p.chkT<=0){p.chkT=.3;if(!roadClear(p.x,p.y,w.x,w.y,1.4))p.hurry=2.3}}   // a car coming: run
 const dx=w.x-p.x,dy=w.y-p.y,d=Math.hypot(dx,dy);
 if(d<3){p.pi++;p.go=false;p.waitT=0;p.hurry=1;return p.pi>=p.path.length}
 const sp=Math.min(p.spd*mul*(p.hurry||1),d/dt),ox=p.x,oy=p.y;
 pedMove(p,dx/d*sp,dy/d*sp,dt);p.a+=angDiff(p.a,Math.atan2(dy,dx))*Math.min(1,dt*8);p.walk+=dt*sp*.3;
 // stuck against something: give up on this plan
 if(Math.hypot(p.x-ox,p.y-oy)<sp*dt*.3){p.stuck+=dt;if(p.stuck>2.5){dropAct(p);return false}}else p.stuck=Math.max(0,p.stuck-dt);
 return false}

// ---------- choosing what to do ----------
function chooseAct(p){
 const n=p.need,h=S.hour,rain=S.weather==='rain',meal=(h>=7&&h<9.5)||(h>=12&&h<14)||(h>=18&&h<21),late=h>=23||h<5;
 const opts=[['stroll',.5],
  ['errand',(n.shop*(p.job==='shopper'?1.7:1)+n.food*(meal?1.6:.7))*(rain?1.6:1)],
  ['sit',p.job==='courier'?0:n.rest*(rain?.1:1)*(late?.6:1)],
  ['hang',p.job==='courier'?0:n.talk*(late||h>=19?1.4:1)*(rain?.35:1)*(p.job==='busker'?2:1)]];
 let best=opts[0],bs=0;for(const o of opts){const s=o[1]*rnd(.5,1.5);if(s>bs){bs=s;best=o}}
 const k=best[0];
 if(k==='errand'&&startErrand(p))return;
 if(k==='sit'&&startSit(p))return;
 if(k==='hang'&&startHang(p))return;
 // stroll: somewhere on a block one to three blocks away (couriers go further, faster)
 const far=p.job==='courier'?3:2;
 for(let i=0;i<6;i++){const r=blockRing(blockIdx(p.x)+ri(-far,far),blockIdx(p.y)+ri(-far,far));if(!r)continue;
  const s=ringSide(r,rnd(r.x0,r.x1),rnd(r.y0,r.y1));p.act={k:'stroll'};routeTo(p,s.x,s.y);return}
 p.act={k:'stroll'};routeTo(p,p.x+rnd(-60,60),p.y+rnd(-60,60))}
function startErrand(p){
 let door=null,room=null;
 // the rooms you can walk into are popular: the bodega and the diner most of all
 for(const R of ROOMS){if(R.kind==='lobby')continue;const d=Math.hypot(R.door.x-p.x,R.door.y-p.y);
  if(d<700&&Math.random()<(R.kind==='gun'?.25:.6)&&R.guests.length<roomSeats(R).length){door=R.door;room=R;break}}
 if(!door){const tx=Math.floor(p.x/T)+ri(-14,14),ty=Math.floor(p.y/T)+ri(-14,14),t=tileAt(tx,ty);if(t!==1)return false;door=storefront(tx,ty);
  if(Math.hypot(door.x-p.x,door.y-p.y)>700)return false}
 p.act={k:'errand',door,room};routeTo(p,door.x,door.y);return true}
function freeSeat(s){const o=s.by&&pedById(s.by);return!o||o.act?.seat!==s}
function startSit(p,near){
 let best=null,bd=near?60:650;
 for(const b of BENCHES){const d=Math.hypot(b.x-p.x,b.y-p.y);if(d>=bd)continue;
  const s=b.seats.find(freeSeat);if(s){bd=d;best={b,s}}}
 if(!best)return false;best.s.by=p.id;p.act={k:'sit',bench:best.b,seat:best.s};routeTo(p,best.s.x,best.s.y);return true}
function startHang(p){
 // someone already hanging out nearby, with room for one more: go and talk to them
 for(const q of peds){if(q===p||q.state!=='walk'||q.act?.k!=='hang'||!q.act.here||q.act.with||dist(p,q)>320)continue;
  const n=peds.filter(o=>o.act?.with===q.id).length;if(n>=3)continue;
  const ang=q.a+(n===0?0:n===1?1.1:-1.1),x=q.x+Math.cos(ang)*10,y=q.y+Math.sin(ang)*10;
  if(hitsWorld(x,y,4))continue;
  p.act={k:'hang',with:q.id,x,y,t:rnd(20,50)};routeTo(p,x,y);return true}
 // otherwise a wall to lean on, next to a shop
 const tx=Math.floor(p.x/T)+ri(-10,10),ty=Math.floor(p.y/T)+ri(-10,10);if(tileAt(tx,ty)!==1)return false;
 const f=storefront(tx,ty),x=f.x-Math.cos(f.a)*12,y=f.y-Math.sin(f.a)*12;if(hitsWorld(x,y,3))return false;
 p.act={k:'hang',x,y,a:f.a,t:rnd(25,70),phone:Math.random()<.5};routeTo(p,x,y);return true}
function dropAct(p){if(p.act?.seat&&p.act.seat.by===p.id)p.act.seat.by=0;p.act=null;p.path=null;p.pose=null;p.look=null}

// ---------- the step for a calm person ----------
function pedThink(p,dt,near){
 const n=p.need||(p.need={food:Math.random(),shop:Math.random(),rest:Math.random(),talk:Math.random()});
 n.food+=dt/300;n.shop+=dt/240;n.rest+=dt/200;n.talk+=dt/180;
 p.pose=null;p.look=null;
 if(p.fare){if(p.act)dropAct(p);p.pose='hail';const c=P.car;if(c)p.look={x:c.x,y:c.y};return}   // a taxi fare waving you down (sim/jobs.js)
 if(reactGun(p,near,dt)||dodgeCars(p,dt))return;
 noticeTrouble(p,dt);
 // a friend walks with the other one of the pair (the one with the lower id leads)
 const f=p.friend&&pedById(p.friend);if(p.friend&&!f&&!indoors.some(e=>e.p.id===p.friend))p.friend=null;
 if(f&&f.id<p.id&&f.state==='walk'&&dist(p,f)<260&&(!p.act||p.act.k==='stroll'||p.act.k==='follow'))followFriend(p,f,dt);
 else{if(!p.act)chooseAct(p);doAct(p,dt)}
 // a glance at you when you walk past
 if(!p.look&&near<40&&!P.car)p.look={x:P.x,y:P.y};
 if(Math.random()<dt*.03&&near<140&&!p.says&&!p.pose)say_(p,pick(LINES))}
function doAct(p,dt){
 const A=p.act,rain=S.weather==='rain',mul=rain?1.25:p.job==='courier'?1.25:1;
 if(A.k==='stroll'){
  if(p.stopT>0){p.stopT-=dt;p.a+=angDiff(p.a,p.stopA)*Math.min(1,dt*5);p.pose='browse';return}
  if(walkPath(p,dt,mul)){dropAct(p);return}
  // passing a shop window: some stop and look
  p.winT=(p.winT||0)-dt;
  if(p.winT<=0&&!p.go&&!rain){p.winT=3;for(let d=0;d<4;d++)if(tileAt(Math.floor(p.x/T)+DX[d],Math.floor(p.y/T)+DY[d])===2&&Math.random()<.12){p.stopT=rnd(2,5);p.stopA=Math.atan2(DY[d],DX[d]);break}}
  return}
 if(A.k==='errand'){if(!walkPath(p,dt,mul))return;
  // at the door: in they go (and a friend with them)
  goInside(p,A.door,A.room);return}
 if(A.k==='sit'){
  if(!A.here){if(!walkPath(p,dt,mul))return;A.here=true;A.t=rnd(25,70);A.phone=Math.random()<.4}
  p.x=A.seat.x;p.y=A.seat.y;p.a=A.bench.a;p.seatH=3.5;p.pose=A.phone?'sitphone':'sit';A.t-=dt;n_(p).rest=0;
  const mate=A.bench.seats.find(s=>s!==A.seat&&s.by&&!freeSeat(s));if(mate){const o=pedById(mate.by);talk(p,o);if(!A.phone)p.look={x:o.x,y:o.y}}
  if(A.t<=0||rain){dropAct(p)}return}
 if(A.k==='hang'){
  if(!A.here){if(!walkPath(p,dt,mul))return;A.here=true}
  const q=A.with&&pedById(A.with);if(A.with&&(!q||q.state!=='walk'||q.act?.k!=='hang')){dropAct(p);return}
  A.t-=dt;n_(p).talk=0;
  if(q){const ta=Math.atan2(q.y-p.y,q.x-p.x);p.a+=angDiff(p.a,ta)*Math.min(1,dt*4);p.pose='talk';p.look={x:q.x,y:q.y};talk(q,p)}
  else{const mates=peds.filter(o=>o.act?.with===p.id&&o.act.here);
   if(mates.length){const m=mates[0],ta=Math.atan2(m.y-p.y,m.x-p.x);p.a+=angDiff(p.a,ta)*Math.min(1,dt*4);p.pose='talk';p.look={x:m.x,y:m.y}}
   else{const fr=p.friend&&pedById(p.friend);
    if(fr&&dist(fr,p)<16){p.a+=angDiff(p.a,Math.atan2(fr.y-p.y,fr.x-p.x))*Math.min(1,dt*4);p.pose='talk';p.look={x:fr.x,y:fr.y}}
    else{p.a+=angDiff(p.a,A.a)*Math.min(1,dt*4);p.pose=A.phone?'text':'lean'}}}
  if(A.t<=0||rain&&Math.random()<dt*.1)dropAct(p);return}
 if(A.k==='watch'){             // staring at a crash or a body from a few steps back
  const dx=A.x-p.x,dy=A.y-p.y,d=Math.hypot(dx,dy);A.t-=dt;
  if(d>A.r){pedMove(p,dx/d*p.spd*1.3,dy/d*p.spd*1.3,dt);p.a=Math.atan2(dy,dx);p.walk+=dt*p.spd*.4}
  else{p.a+=angDiff(p.a,Math.atan2(dy,dx))*Math.min(1,dt*4);p.pose=A.film?'film':null;
   if(!p.says&&Math.random()<dt*.15)say_(p,pick(LOOK_LINES))}
  p.look={x:A.x,y:A.y};if(A.t<=0)dropAct(p);return}
 if(A.k==='help'){              // someone knocked down: go and help them up
  const o=pedById(A.id);if(!o||o.state!=='down'){dropAct(p);return}
  const dx=o.x-p.x,dy=o.y-p.y,d=Math.hypot(dx,dy);
  if(d>7){pedMove(p,dx/d*p.spd*1.4,dy/d*p.spd*1.4,dt);p.a=Math.atan2(dy,dx);p.walk+=dt*p.spd*.4;return}
  p.a=Math.atan2(dy,dx);p.pose='kneel';A.t-=dt;
  if(A.t<=0){o.down=Math.min(o.down,.1);say_(o,pick(['Thanks...','I\'m okay. I\'m okay.']));say_(p,pick(['Take it easy.','You alright?']));dropAct(p)}
  return}
 dropAct(p)}
const n_=p=>p.need||(p.need={food:0,shop:0,rest:0,talk:0});
// Walk beside the friend who leads; sit or stand with them when they stop.
function followFriend(p,f,dt){
 const FA=f.act;
 if(FA&&FA.k==='sit'&&FA.here){if(!p.act||p.act.k!=='sit'){dropAct(p);const s=FA.bench.seats.find(s=>s!==FA.seat&&freeSeat(s));
   if(s){s.by=p.id;p.act={k:'sit',bench:FA.bench,seat:s};routeTo(p,s.x,s.y)}else p.act={k:'follow'}}
  if(p.act.k==='sit'){doAct(p,dt);return}}
 if(!p.act||p.act.k!=='follow')p.act={k:'follow'};
 const moving=f.path&&f.pi<f.path.length&&!(FA&&FA.here);
 const side=moving?6:10,tx=f.x-Math.sin(f.a)*side-(moving?Math.cos(f.a)*2:0),ty=f.y+Math.cos(f.a)*side-(moving?Math.sin(f.a)*2:0);
 const dx=tx-p.x,dy=ty-p.y,d=Math.hypot(dx,dy);
 if(d>2.5){const sp=Math.min(p.spd*1.5,d*2.5);pedMove(p,dx/d*sp,dy/d*sp,dt);p.walk+=dt*sp*.3;
  p.a+=angDiff(p.a,moving&&d<12?f.a:Math.atan2(dy,dx))*Math.min(1,dt*8)}
 else{const ta=moving?f.a:Math.atan2(f.y-p.y,f.x-p.x);p.a+=angDiff(p.a,ta)*Math.min(1,dt*5);if(!moving){p.pose='talk';p.look={x:f.x,y:f.y};talk(f,p)}}
 if(moving&&!p.look&&Math.random()<dt*.3)p.look={x:f.x,y:f.y}}
// Two people talking take turns with the lines of one short exchange (shown when you are near).
// Either of the two may call this, any number of times a step: the exchange lives on the one with the lower id.
function talk(a,b){if(!b)return;if(a.id>b.id){const t=a;a=b;b=t}
 const cv=a.cv||(a.cv={c:-1,i:0,next:S.time+rnd(1,4)});if(S.time<cv.next)return;
 if(cv.c<0||cv.i>=2){if(cv.i>=2&&Math.random()<.5){cv.next=S.time+rnd(6,14);cv.c=-1;cv.i=0;return}cv.c=ri(0,CONVOS.length-1);cv.i=0}
 if(dist(a,P)<220)say_(cv.i===0?a:b,CONVOS[cv.c][cv.i]);cv.i++;cv.next=S.time+2.6}

// ---------- going into a shop and coming back out ----------
function goInside(p,door,R){
 dropAct(p);const i=peds.indexOf(p);if(i<0)return;peds.splice(i,1);
 p.need.shop=0;p.need.food*=.3;p.says='';p.sayT=0;
 if(R&&seatGuest(R,p,false))return;
 indoors.push({p,t:rnd(12,45)*(S.weather==='rain'?1.5:1),door});
 // a friend goes in too
 for(const q of peds)if(q.friend===p.id&&q.state==='walk'&&dist(q,p)<60){q.act={k:'errand',door,room:R};routeTo(q,door.x,door.y)}}
function comeOut(p,door){
 p.x=door.x+Math.cos(door.a)*4;p.y=door.y+Math.sin(door.a)*4;p.a=door.a+rnd(-.8,.8);p.state='walk';p.act=null;p.path=null;p.pose=null;p.room=null;
 if(dist(p,P)<900)peds.push(p)}
function updateIndoors(dt){for(let i=indoors.length-1;i>=0;i--){const e=indoors[i];e.t-=dt;if(e.t>0&&dist(e.p,P)<1400)continue;
 indoors.splice(i,1);if(e.t<=0)comeOut(e.p,e.door)}}
// A person who walks out of a shop door instead of appearing on the pavement.
function spawnAtDoor(minD,maxD){for(let i=0;i<12;i++){const [tx,ty]=pick(sidewalks),d0=Math.hypot(tx*T-P.x,ty*T-P.y);if(d0<minD-40||d0>maxD+40)continue;
 const f=storefront(tx,ty),d=Math.hypot(f.x-P.x,f.y-P.y);if(d<minD||d>maxD||tileAt(Math.floor(f.x/T),Math.floor(f.y/T))!==1)continue;
 const p=mkPed(f.x,f.y);comeOut(p,f);return p}return null}

// ---------- the rooms you can walk into: their customers ----------
// Places to be in each room (room coordinates, like ROOMS): where they stand or sit, which way they face, the
// pose, a seat height, and a point to walk through on the way in so they go round the furniture.
const ROOM_SEATS={
 diner:[22,33,44,55,77,88,99,110].map(x=>({x,y:33,a:-Math.PI/2,pose:'sit',h:5.6,via:[{x:65,y:40},{x,y:40}]})),
 bodega:[{x:25,y:52,a:-Math.PI/2,pose:'browse',via:[{x:50,y:52}]},{x:22,y:73,a:-Math.PI/2,pose:'browse',via:[{x:50,y:73}]},
  {x:87,y:48,a:0,pose:'browse',via:[{x:60,y:48}]},{x:87,y:66,a:0,pose:'text',via:[{x:60,y:66}]}],
 gun:[{x:32,y:40,a:-Math.PI/2,pose:'browse',via:[]},{x:84,y:41,a:-Math.PI/2,pose:'browse',via:[]}],
 lobby:[{x:30,y:12,a:-Math.PI/2,pose:'text',via:[]}]};
function roomSeats(R){return ROOM_SEATS[R.kind]}
function seatGuest(R,p,already){
 const seats=roomSeats(R),taken=R.guests.map(g=>g.gs),free=seats.map((s,i)=>i).filter(i=>!taken.includes(i));
 if(!free.length)return false;const i=pick(free),s=seats[i];
 p.room=R;p.gs=i;p.stay=rnd(20,60);p.state='walk';p.pose=null;p.look=null;p.act=null;
 const at=(o)=>({x:R.ox+o.x,y:R.oy+o.y});
 p.gpath=[...s.via.map(at),at(s)];
 if(already){Object.assign(p,at(s));p.a=s.a;p.gphase='stay';p.gpath=[]}else{p.x=R.exit.x;p.y=R.exit.y;p.a=-Math.PI/2;p.gphase='in'}
 R.guests.push(p);return true}
// When you walk into the bodega or the diner there is usually somebody already there.
function seedGuests(R){if(R.kind!=='bodega'&&R.kind!=='diner')return;
 for(let n=ri(R.kind==='diner'?1:0,R.kind==='diner'?3:2)-R.guests.length;n>0;n--)seatGuest(R,mkPed(R.door.x,R.door.y),true)}
function updateGuests(dt){
 for(const R of ROOMS){if(!R.guests.length)continue;
  const inHere=P.inside===R;
  if(!inHere&&Math.hypot(R.door.x-P.x,R.door.y-P.y)>1400){R.guests.length=0;continue}
  const robbed=R.robbedAt>0&&S.time-R.robbedAt<1,scared=inHere&&events.some(o=>o.kind==='shot'&&o.t>0&&Math.hypot(o.x-R.door.x,o.y-R.door.y)<40);
  for(let i=R.guests.length-1;i>=0;i--){const g=R.guests[i],s=roomSeats(R)[g.gs];g.pose=null;g.look=null;
   if(g.sayT>0){g.sayT-=dt;if(g.sayT<=0)g.says=''}
   if((robbed||scared)&&!g.panic){g.panic=true;g.gphase='out';g.gpath=[...s.via.slice().reverse().map(o=>({x:R.ox+o.x,y:R.oy+o.y})),{x:R.exit.x,y:R.exit.y}];say_(g,pick(['Oh god!','Get out, get out!','Don\'t shoot!']))}
   if(g.gphase==='stay'){g.stay-=dt;g.x=R.ox+s.x;g.y=R.oy+s.y;g.a=s.a;g.seatH=s.h;
    if(R.clerk.handsUp){g.pose='handsup';g.a=Math.atan2(P.iy-g.y,P.ix-g.x)}else{g.pose=s.pose;if(inHere&&Math.hypot(P.ix-g.x,P.iy-g.y)<45)g.look={x:P.ix,y:P.iy}}
    if(g.stay<=0){g.gphase='out';g.gpath=[...s.via.slice().reverse().map(o=>({x:R.ox+o.x,y:R.oy+o.y})),{x:R.exit.x,y:R.exit.y}]}
    continue}
   // walking in or out
   const w=g.gpath[0];if(!w){if(g.gphase==='in'){g.gphase='stay';continue}
    R.guests.splice(i,1);comeOut(g,R.door);if(g.panic){g.panic=false;g.state='flee';g.t=0;g.threat={x:R.door.x,y:R.door.y}}continue}
   const dx=w.x-g.x,dy=w.y-g.y,d=Math.hypot(dx,dy),sp=g.panic?30:11;
   if(d<2){g.gpath.shift();continue}
   const st=Math.min(sp*dt,d);g.x+=dx/d*st;g.y+=dy/d*st;g.a=Math.atan2(dy,dx)}}}

// ---------- noticing what happens around them ----------
// A crash or a body draws onlookers; someone knocked down gets a helping hand from a kind stranger.
function noticeTrouble(p,dt){
 if(p.act&&(p.act.k==='watch'||p.act.k==='help'))return;
 p.ntT=(p.ntT||rnd(0,1))-dt;if(p.ntT>0)return;p.ntT=1;
 if(p.brave<.4||p.act?.k==='errand'&&p.act.room)return;
 for(const o of events)if(o.kind==='crash'&&o.t>0&&Math.hypot(o.x-p.x,o.y-p.y)<o.r+120){watch(p,o.x,o.y,rnd(28,40),rnd(6,14));if(Math.random()<.5)say_(p,'Whoa!');return}
 for(const o of peds){if(o===p||dist(o,p)>170)continue;
  if(o.state==='dead'||o.state==='crawl'){if(watchers(o.x,o.y)<4){watch(p,o.x,o.y,rnd(24,38),rnd(8,16));return}}
  else if(o.state==='down'&&o.down>1.5&&p.brave>.6&&(S.heat[bk(p.x,p.y)]||0)<2&&!peds.some(q=>q.act?.k==='help'&&q.act.id===o.id)){
   dropAct(p);p.act={k:'help',id:o.id,t:2.2};say_(p,pick(['Hey, you okay?','Hold on, I got you.']));return}}}
function watch(p,x,y,r,t){dropAct(p);p.act={k:'watch',x,y,r,t,film:Math.random()<.45}}
function watchers(x,y){let n=0;for(const q of peds)if(q.act?.k==='watch'&&Math.abs(q.act.x-x)<5&&Math.abs(q.act.y-y)<5)n++;return n}
// A real gun in your hand makes people uneasy; pointed at them, the hands go up. When it moves off them they
// back away, or run.
function reactGun(p,near,dt){
 if(P.car||P.inside||!GUNS[P.gun].price||near>90){if(p.handsUp){p.handsUp=0;p.state=p.brave<.5?'flee':'wary';p.t=p.state==='flee'?0:3;p.threat={x:P.x,y:P.y};p.call=false;dropAct(p);return true}return false}
 const toMe=Math.atan2(P.y-p.y,P.x-p.x),aimed=Math.abs(angDiff(aimA,toMe+Math.PI))<.3&&near<80;
 if(aimed){if(!p.handsUp)say_(p,pick(['Whoa, whoa! Easy!','Don\'t shoot!','Okay! Okay!','I don\'t want any trouble!']));p.handsUp=1.2;
  dropAct(p);p.a+=angDiff(p.a,toMe)*.3;p.pose='handsup';p.look={x:P.x,y:P.y};return true}
 if(p.handsUp>0){p.handsUp-=dt;p.pose='handsup';p.look={x:P.x,y:P.y};
  if(p.handsUp<=0){p.handsUp=0;p.state=p.brave<.5?'flee':'wary';p.t=p.state==='flee'?0:3;p.threat={x:P.x,y:P.y};p.call=false;if(p.state==='wary')say_(p,'Easy... easy...')}
  return true}
 if(near<55&&!p.sawGun){p.sawGun=true;say_(p,pick(['Is that a gun?','Whoa. Put that away, man.','Not looking for trouble.']));dropAct(p);p.state='wary';p.t=2.5;return true}
 return false}
// A car coming straight at you: jump out of the way, if you see it in time (not if you are looking at your phone).
function dodgeCars(p,dt){
 p.dgT=(p.dgT||0)-dt;if(p.dgT>0)return false;
 for(const c of cars){if(c.wreck||Math.abs(c.x-p.x)>140||Math.abs(c.y-p.y)>140)continue;const[vx,vy]=carVel(c),v2=vx*vx+vy*vy;if(v2<900)continue;
  const rx=p.x-c.x,ry=p.y-c.y,tca=(rx*vx+ry*vy)/v2;if(tca<.15||tca>1.1)continue;
  const mx=rx-vx*tca,my=ry-vy*tca,miss=Math.hypot(mx,my);if(miss>11)continue;
  p.dgT=1.2;if(p.pose==='text'||p.pose==='sitphone'||Math.random()<.3)return false;     // didn't see it
  const v=Math.sqrt(v2),sx=-vy/v,sy=vx/v,side=mx*sx+my*sy>=0?1:-1;
  p.kvx=sx*side*48;p.kvy=sy*side*48;p.a=Math.atan2(-vy,-vx);dropAct(p);say_(p,pick(['Hey!','Watch it!','Are you crazy?!']));return true}
 return false}
