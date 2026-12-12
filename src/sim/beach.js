/* ======== the beach at Coney Island: the waves, swimming, and the people on the sand ========
   The beach is the south shore west of the river (core/world.js: BEACH_Y0 sand, SEA_Y the waterline, beachY the
   ground). The sea is open water for anyone on foot: past a certain depth you swim instead of wade. Cars cannot go in.
   Beachgoers (p.beach) live here and do beach things: lie on a towel, swim out and bob in the waves, walk along the
   waterline, stand and look at the sea. They still flee, get hurt and die like anyone else (sim/peds.js). */

// The waves: a few long swells rolling in toward the shore (north, -y): [direction, height, wavelength, speed].
// render/beach.js moves the sea's surface with these same numbers, so a swimmer bobs on the wave you see.
const WAVES=[[-Math.PI/2+.12,.7,150,16],[-Math.PI/2-.3,.38,78,11.5],[-Math.PI/2+.45,.2,41,8.3],[-Math.PI/2-.1,.1,22,6.1]];
const SWIM_DEPTH=6.5;          // in water deeper than this you swim; shallower, you wade
const SWIM_SINK=9;             // a swimmer's feet are this far under the surface (only the head and shoulders show)
const BEACH_MAX=22;            // beachgoers at most (fewer on a weak machine: a share of LIMITS.peds)
// Near the shore the swell gets smaller (it has broken by the time it reaches the sand).
function shoreDamp(y){return clamp((y-SEA_Y+12)/110,.25,1)}
function waveH(x,y,t){let h=0;
 for(const [a,amp,len,sp] of WAVES){const k=2*Math.PI/len;h+=amp*Math.sin(k*(x*Math.cos(a)+y*Math.sin(a)-sp*t))}
 return SEA_LEVEL+h*shoreDamp(y)}
function waterDepth(x,y){return waveH(x,y,S.time)-beachY(y)}
// On foot the sea is open (cars and the river are not): blocked only by what is solid and not sea.
const FOOT_CORNERS=[[-1,-1],[1,-1],[-1,1],[1,1]];
function footBlocked(x,y,r){for(const [dx,dy] of FOOT_CORNERS){const cx=x+dx*r,cy=y+dy*r;if(solidAt(cx,cy)&&!seaAt(cx,cy))return true}return false}

// You in the water: wading (slow), then swimming (slower still; no guns, no punches, no cars).
function updateSwim(){
 const was=P.swim;P.wade=!P.car&&!P.inside&&seaAt(P.x,P.y);P.swim=P.wade&&waterDepth(P.x,P.y)>SWIM_DEPTH;
 if(P.swim&&!was){puff(P.x,P.y,10,'#e8f4ff',22,.7,-30);if(!S.swum){S.swum=true;say('Swimming in your clothes. Classy. No guns in the water, Rook.')}}
 if(P.swim)S.hint='SWIMMING';else if(P.wade)S.hint='WADING'}
function footSpeed(run){return P.swim?(run?18:9):P.wade?(run?24:11):(run?48:16)}

// Towels on the sand (most with an umbrella), where sunbathers lie; render/beach.js draws them. Seeded: the
// same beach every visit. by: the id of whoever lies there (0: free).
const BEACH_SPOTS=[];
{const r=rng(4242);for(let x=50;x<BEACH_X1-50;x+=34+r()*48){
 const y=BEACH_Y0+26+r()*(SEA_Y-BEACH_Y0-50);BEACH_SPOTS.push({x,y,a:Math.PI/2+(r()-.5)*.5,umbrella:r()<.65,col:r()*6|0,by:0})}}

function beachCount(){let n=0;for(const p of peds)if(p.beach)n++;return n}
// A beachgoer appears somewhere on the sand (or already in the water) out of your sight.
function spawnBeachPed(minD,maxD){
 for(let i=0;i<20;i++){const swim=Math.random()<.3,x=rnd(30,BEACH_X1-30),y=swim?SEA_Y+rnd(40,170):rnd(BEACH_Y0+12,SEA_Y-8);
  const d=Math.hypot(x-P.x,y-P.y);if(d<minD||d>maxD||footBlocked(x,y,3))continue;
  const p=mkPed(x,y);p.beach=true;p.job='walker';if(swim)p.act={k:'swim',x,y,t:rnd(15,50)};peds.push(p);return p}
 return null}
// Keep the beach busy while you are near it.
function beachSpawn(dt){
 if(P.y<BEACH_Y0-900||P.x>BEACH_X1+700)return;
 const cap=Math.min(BEACH_MAX,Math.round(LIMITS.peds*.4));
 if(beachCount()<cap&&Math.random()<dt*4)spawnBeachPed(180,700)}

// Straight across the sand or the water to a point; true once there.
function beachMove(p,tx,ty,spd,dt){
 const dx=tx-p.x,dy=ty-p.y,d=Math.hypot(dx,dy);if(d<3)return true;
 const sp=Math.min(spd,d/dt),nx=p.x+dx/d*sp*dt,ny=p.y+dy/d*sp*dt;
 if(!footBlocked(nx,p.y,3))p.x=nx;if(!footBlocked(p.x,ny,3))p.y=ny;
 p.a+=angDiff(p.a,Math.atan2(dy,dx))*Math.min(1,dt*6);p.walk+=dt*sp*.3;
 if(Math.hypot(p.x-nx,p.y-ny)>sp*dt*.5){p.stuck=(p.stuck||0)+dt;if(p.stuck>2){p.stuck=0;return true}}   // blocked: give up on that point
 return false}
// What a beachgoer does next.
function beachPlan(p){const q=Math.random();
 if(q<.38){const free=BEACH_SPOTS.filter(s=>!s.by&&Math.abs(s.x-p.x)<500);
  if(free.length){const s=pick(free);s.by=p.id;return{k:'tan',seat:s,t:rnd(40,140)}}}
 if(q<.62)return{k:'swim',x:clamp(p.x+rnd(-120,120),30,BEACH_X1-30),y:SEA_Y+rnd(50,180),t:rnd(15,50)};
 if(q<.85)return{k:'shore',x:clamp(p.x+rnd(-350,350),30,BEACH_X1-30),y:SEA_Y-rnd(4,22)};
 return{k:'look',x:clamp(p.x+rnd(-80,80),30,BEACH_X1-30),y:SEA_Y-rnd(10,40),t:rnd(10,30),film:Math.random()<.4}}
function beachThink(p,dt){
 const A=p.act||(p.act=beachPlan(p));
 const spd=p.swim?7:seaAt(p.x,p.y)?8:p.spd*.8;
 if(A.k==='tan'){
  if(!A.here){if(beachMove(p,A.seat.x,A.seat.y,spd,dt))A.here=true;return}
  p.x=A.seat.x;p.y=A.seat.y;p.a=A.seat.a;p.pose='lie';A.t-=dt;if(A.t<=0)dropAct(p);return}
 if(A.k==='swim'){
  if(!A.here){if(beachMove(p,A.x,A.y,spd,dt))A.here=true;return}
  // bobbing out there, drifting a little, then back to the sand
  A.t-=dt;A.dt=(A.dt||0)-dt;if(A.dt<=0){A.dt=rnd(3,7);A.dx=rnd(-4,4);A.dy=rnd(-3,3)}
  beachMove(p,p.x+A.dx,p.y+A.dy,2,dt);
  if(A.t<=0)p.act={k:'shore',x:p.x+rnd(-60,60),y:rnd(BEACH_Y0+20,SEA_Y-20)};return}
 if(A.k==='shore'){if(beachMove(p,A.x,A.y,spd,dt))dropAct(p);return}
 if(A.k==='look'){
  if(!A.here){if(beachMove(p,A.x,A.y,spd,dt))A.here=true;return}
  p.a+=angDiff(p.a,Math.PI/2)*Math.min(1,dt*3);p.pose=A.film?'film':null;A.t-=dt;if(A.t<=0)dropAct(p)}}
