/* ======== the dead stay dead ========
 Nobody who goes down gets back up. A few seconds after dying (once the fall has settled) a person moves from
 `peds` (or `copsOnFoot`) to `corpses`, which keeps them where they fell however far away you go (up to CORPSE_MAX;
 the oldest go first). Left alone, a body decays: render/bodies.js darkens it from DECAY_START and shows only bones
 from BONES_AT (seconds of play).
 A body in the open gets noticed (an onlooker stops by it, sim/pedmind.js; or it is reported with the killing):
 then an ambulance comes a minute or two later (emsCalls). A paramedic and a police officer walk over, the
 paramedic kneels by the body, then the two carry it to the ambulance on a stretcher and it drives away.
 Nobody finds a body in an alley: those are left to rot. */
const corpses=[],CORPSE_MAX=40,DECAY_START=600,BONES_AT=1800;
const emsCalls=[];   // {body, t: seconds until the ambulance sets out, car, crew, phase}
// Called each step for a dead person still in peds/copsOnFoot; returns true once they have been moved over.
function settleBody(o,dt,cop){o.dd=(o.dd||0)+dt;if(o.dd<6)return false;
 const b={id:cop?0:o.id,ref:o,cop,x:o.x,y:o.y,a:o.a,hitA:o.hitA,age:0,gone:false,reported:false,carry:null};
 corpses.push(b);if(corpses.length>CORPSE_MAX){const old=corpses.find(c=>!c.carry);if(old)dropBody(old)}
 if(!inAlley(b.x,b.y)&&(peds.some(p=>p.state!=='dead'&&!p.gang&&dist(p,b)<220)))reportBody(b);
 return true}
function inAlley(x,y){const b=blocks[blockIdx(y)*BW+blockIdx(x)];return!!b&&b.alley&&Math.floor(y/T)%BS===BS/2+1&&tileAt(Math.floor(x/T),Math.floor(y/T))===1}
function reportBody(b){if(b.reported||b.age>=BONES_AT||inAlley(b.x,b.y))return;b.reported=true;emsCalls.push({body:b,t:rnd(50,120),phase:'wait',car:null,crew:[]})}
function dropBody(b){b.gone=true;const i=corpses.indexOf(b);if(i>=0)corpses.splice(i,1)}
function updateBodies(dt){
 for(const b of corpses)b.age+=dt;
 for(let i=emsCalls.length-1;i>=0;i--)if(emsStep(emsCalls[i],dt))emsCalls.splice(i,1)}
// The paramedic and the officer (both drawn by render/bodies.js): {x, y, a, pose, role, walk}
function crewMove(m,tx,ty,dt,sp){const dx=tx-m.x,dy=ty-m.y,d=Math.hypot(dx,dy);if(d<2)return true;
 const s=Math.min(sp*dt,d);m.x+=dx/d*s;m.y+=dy/d*s;m.a=Math.atan2(dy,dx);return false}
// One ambulance call. Returns true when it is over.
function emsStep(E,dt){const b=E.body;
 if(b.gone){if(E.car)E.car.remove=true;return true}
 if(E.phase==='wait'){E.t-=dt;if(E.t>0)return false;
  if(dist(b,P)>1000){dropBody(b);return true}                    // taken away while you were somewhere else
  const c=spawnCar('ems',380,800);if(!c){E.t=5;return false}
  c.mode='respond';c.tgt={x:b.x,y:b.y};E.car=c;E.phase='drive';E.t=90;return false}
 const c=E.car;
 if(!cars.includes(c)||c.wreck||c===P.car){   // the ambulance was wrecked or stolen: the crew walks off, the body stays
  E.crew.length=0;if(b.carry){b.x=b.carry0.x;b.y=b.carry0.y;b.carry=null}b.reported=false;return true}
 if(E.phase==='drive'){E.t-=dt;
  if(dist(c,b)<85&&c.v<60){c.mode='block';c.v=0;E.phase='walk';
   const side=Math.atan2(b.y-c.y,b.x-c.x);
   E.crew=[{role:'medic',x:c.x+Math.cos(side)*8,y:c.y+Math.sin(side)*8,a:side,pose:null,walk:0,id:-1},
    {role:'cop',x:c.x+Math.cos(side)*8-Math.sin(side)*6,y:c.y+Math.sin(side)*8+Math.cos(side)*6,a:side,pose:null,walk:0,id:-2}]}
  else if(E.t<=0&&dist(c,P)>500){c.remove=true;dropBody(b);return true}   // never got through the traffic
  return false}
 const [md,cp]=E.crew,ha=b.hitA===undefined?b.a:b.hitA,hx=b.x+Math.cos(ha+Math.PI)*4,hy=b.y+Math.sin(ha+Math.PI)*4;
 if(E.phase==='walk'){
  const a1=crewMove(md,hx-Math.sin(ha)*5,hy+Math.cos(ha)*5,dt,16),a2=crewMove(cp,b.x+Math.sin(ha)*12,b.y-Math.cos(ha)*12,dt,14);
  if(a2){cp.a=Math.atan2(b.y-cp.y,b.x-cp.x);cp.pose='lean'}
  if(a1){E.phase='kneel';E.t=4;md.a=Math.atan2(b.y-md.y,b.x-md.x)}return false}
 if(E.phase==='kneel'){md.pose='kneel';E.t-=dt;cp.pose='lean';cp.look={x:b.x,y:b.y};
  if(E.t<=0){E.phase='carry';b.carry0={x:b.x,y:b.y};b.carry={x:b.x,y:b.y,a:0};md.pose=null;cp.pose=null;cp.look=null}return false}
 if(E.phase==='carry'){
  // the two carry the stretcher between them, the paramedic at the head end
  const back={x:c.x-Math.cos(c.a)*18,y:c.y-Math.sin(c.a)*18},mid={x:(md.x+cp.x)/2,y:(md.y+cp.y)/2};
  const done=crewMove(md,back.x,back.y,dt,11);const fa=Math.atan2(md.y-cp.y,md.x-cp.x),d=Math.hypot(md.x-cp.x,md.y-cp.y);
  if(d>17)crewMove(cp,md.x-Math.cos(fa)*16,md.y-Math.sin(fa)*16,dt,13);md.pose='carry';cp.pose='carry';cp.a=fa;
  b.carry={x:mid.x,y:mid.y,a:fa};b.x=mid.x;b.y=mid.y;
  if(done){dropBody(b);E.crew.length=0;E.phase='leave';E.t=40;c.mode='respond';c.tgt={x:c.x+Math.cos(c.a)*3000,y:c.y+Math.sin(c.a)*3000};c.hit=0}
  return false}
 if(E.phase==='leave'){E.t-=dt;if(E.t<=0||dist(c,P)>900){c.remove=true;return true}}
 return false}
