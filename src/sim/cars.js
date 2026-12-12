/* ---------- cars ---------- */
function mkCar(x,y,dir,kind){const taxi=kind==='ai'&&Math.random()<.22;
 return{id:++carId,x,y,a:dir*Math.PI/2,vx:0,vy:0,v:0,fs:0,dir,kind,taxi,col:kind==='cop'?'#e9edf6':taxi?'#f2c230':pick(CARCOL),hp:100,tile:-1,spd:rnd(-8,14),hit:0,uturn:0,mode:kind==='cop'?'patrol':'',burn:0,wreck:false,wreckT:0,stuck:0,tgt:null,len:kind==='van'?17:15}}
function spawnCar(kind,minD,maxD){for(let i=0;i<40;i++){const [tx,ty]=pick(roads);const x=tx*T+T/2,y=ty*T+T/2,d=Math.hypot(x-P.x,y-P.y);if(d<minD||d>maxD)continue;
 const dirs=laneDirs(tx,ty).filter(dd=>tileAt(tx+DX[dd],ty+DY[dd])===0);if(!dirs.length)continue;
 if(cars.some(c=>Math.hypot(c.x-x,c.y-y)<48))continue;const c=mkCar(x,y,pick(dirs),kind);c.tile=ty*W+tx;cars.push(c);return c}return null}
// Cars parked along the curb: lined up with the traffic, pulled over against the curb (13 units off the lane's
// middle; passing traffic squeezes by, see the look-ahead in aiStep), away from the corners. Breaking into one counts as a car theft.
function spawnParked(minD,maxD){for(let i=0;i<30;i++){const [tx,ty]=pick(roads),lx_=tx%BS,ly=ty%BS;
  const vert=lx_<2&&ly>=3&&ly<=BS-2,horiz=ly<2&&lx_>=3&&lx_<=BS-2;if(!vert&&!horiz)continue;
  const dir=laneDirs(tx,ty)[0],side=vert?(lx_===0?2:0):(ly===0?3:1);if(tileAt(tx+DX[side],ty+DY[side])!==1)continue;
  const x=tx*T+T/2+DX[side]*13,y=ty*T+T/2+DY[side]*13,d=Math.hypot(x-P.x,y-P.y);if(d<minD||d>maxD)continue;
  if(cars.some(c=>Math.hypot(c.x-x,c.y-y)<30))continue;
  const c=mkCar(x,y,dir,'parked');c.parked=true;c.street=true;c.v=0;cars.push(c);return c}return null}
function decide(c,tx,ty){const cand=[],ld=laneDirs(tx,ty),ahead=d=>tileAt(tx+DX[d],ty+DY[d])===0;
 if(ld.includes(c.dir)&&ahead(c.dir))cand.push(c.dir);
 for(const t of [(c.dir+1)%4,(c.dir+3)%4])if(ld.includes(t)&&ahead(t))cand.push(t);
 if(!cand.length)return(c.dir+2)%4;
 if((c.kind==='cop'||c.kind==='ems')&&c.tgt&&(c.mode==='chase'||c.mode==='respond')){let best=cand[0],bd=1e9;for(const d of cand){const dd=Math.hypot(tx+DX[d]-c.tgt.x/T,ty+DY[d]-c.tgt.y/T);if(dd<bd){bd=dd;best=d}}return best}
 if(cand.includes(c.dir)&&Math.random()<.55)return c.dir;return pick(cand)}
function copSees(c){if(hiddenInside())return false;const d=dist(c,P);if(d>300)return false;if(d<80)return true;
 return P.car?S.desc.veh===P.car.id:(S.desc.veh===0&&S.desc.outfit===P.outfit)}
function aiStep(c,dt){
 if(c.wreck)return;
 const cop=c.kind==='cop';
 if(c.mode==='block'){c.v=0;return}
 if(c.hit>0){c.hit-=dt;c.v=Math.max(0,c.v-320*dt);return}
 let maxv=c.kind==='ems'?(dist(c,c.tgt||c)<200?50:115):cop?(c.mode==='chase'?182:c.mode==='respond'?145:c.mode==='search'?90:70):(c.taxi?76:66)+c.spd;
 // look ahead for traffic, people and the player
 let want=maxv;const hx=DX[c.dir],hy=DY[c.dir];
 const chk=(o,r)=>{const dx=o.x-c.x,dy=o.y-c.y,f=dx*hx+dy*hy,sd=Math.abs(dx*hy-dy*hx);if(f>0&&f<52&&sd<r)want=Math.min(want,f<28?0:want*.35)};
 for(const o of cars)if(o!==c&&!(cop&&c.mode==='chase'&&o===P.car))chk(o,o.street&&o!==P.car?9:16);   // a car parked at the curb is passed
 if(!P.car)if(!(cop&&c.mode==='chase'))chk(P,13);
 for(const p of peds)if(p.state!=='dead'&&Math.abs(p.x-c.x)<60&&Math.abs(p.y-c.y)<60)chk(p,12);
 c.v+=clamp(want-c.v,-300*dt,130*dt);
 // cops reverse course when the target is behind
 c.uturn-=dt;
 if(cop&&c.tgt&&(c.mode==='chase')&&c.uturn<=0){const dx=c.tgt.x-c.x,dy=c.tgt.y-c.y;if(dx*hx+dy*hy<-30&&Math.hypot(dx,dy)<420){c.dir=(c.dir+2)%4;c.uturn=3;c.v*=.5}}
 // stay in the lane
 const tx=Math.floor(c.x/T),ty=Math.floor(c.y/T);
 if(c.dir%2===0){const cy=(Math.floor(ty/BS)*BS+(c.dir===0?1:0))*T+T/2;c.y+=(cy-c.y)*Math.min(1,dt*5)}
 else{const cx=(Math.floor(tx/BS)*BS+(c.dir===1?1:0))*T+T/2;c.x+=(cx-c.x)*Math.min(1,dt*5)}
 c.a+=angDiff(c.a,c.dir*Math.PI/2)*Math.min(1,dt*9);
 c.x+=hx*c.v*dt;c.y+=hy*c.v*dt;
 const id=Math.floor(c.y/T)*W+Math.floor(c.x/T);
 if(id!==c.tile){c.tile=id;const t2x=Math.floor(c.x/T),t2y=Math.floor(c.y/T);
  // off the road (knocked out of its lane): back to the last road tile it was on, turned around. (Stepping back one
  // tile along its heading is not enough: a car pushed sideways could land inside a building.)
  if(tileAt(t2x,t2y)!==0){if(c.lrx!==undefined){c.x=c.lrx;c.y=c.lry}else{c.x-=hx*T;c.y-=hy*T}c.tile=Math.floor(c.y/T)*W+Math.floor(c.x/T);c.dir=(c.dir+2)%4;c.v=0}
  else if(t2x%BS<2&&t2y%BS<2){c.lrx=c.x;c.lry=c.y;c.dir=decide(c,t2x,t2y)}
  else{c.lrx=c.x;c.lry=c.y;if(tileAt(t2x+DX[c.dir],t2y+DY[c.dir])!==0){c.dir=(c.dir+2)%4;c.v*=.3}}}
 if(c.v<3&&!c.hit)c.stuck+=dt;else c.stuck=0;
}
/* Driving. A simple but honest car: the engine pulls hard from a stop and runs out of push near top speed,
 brakes are stronger than the engine, and the car coasts down on its own. Steering is a bicycle model (the car
 turns on a circle set by its wheelbase and how far the wheels are turned), the steering wheel eases in and
 out rather than snapping, and the wheels turn less the faster you go, so the car is nimble in town and
 steady at speed. The tyres grip sideways hard; the handbrake lets the back slide. */
const WHEELBASE=13;
function playerDrive(c,dt){
 const up=keys.w||keys.ArrowUp,dn=keys.s||keys.ArrowDown,lt=keys.a||keys.ArrowLeft,rt=keys.d||keys.ArrowRight,hb=keys[' '];
 const top=c.taxi?240:c.kind==='cop'?265:235,hx=Math.cos(c.a),hy=Math.sin(c.a);
 let fs=c.vx*hx+c.vy*hy,ls=-c.vx*hy+c.vy*hx;          // forward and sideways speed
 const fs0=fs,broken=c.wreck||c.hp<=0;
 if(broken)fs*=Math.exp(-2*dt);
 else if(up&&!dn)fs+=fs<-5?520*dt:250*(1-Math.pow(Math.max(0,fs)/top,2))*dt+(fs<20?60*dt:0);
 else if(dn&&!up)fs-=fs>5?480*dt:150*(1-Math.pow(Math.max(0,-fs)/85,2))*dt;
 else{const slow=(16+Math.abs(fs)*.22)*dt;fs=Math.abs(fs)<=slow?0:fs-Math.sign(fs)*slow}   // rolling and air drag
 if(hb)fs*=Math.exp(-1.6*dt);
 const steerIn=broken?0:(rt?1:0)-(lt?1:0);
 c.steer=(c.steer||0)+(steerIn-(c.steer||0))*Math.min(1,dt*(steerIn?5:9));
 const maxSteer=.55/(1+Math.pow(Math.abs(fs)/45,1.5));                      // less lock at speed
 const yaw=fs/WHEELBASE*Math.tan(c.steer*maxSteer)*(hb?1.4:1);
 c.spin=(c.spin||0)*Math.exp(-(hb?1.2:3.2)*dt);                         // spin from a crash, scrubbed off by the tyres
 const a0=c.a;c.a+=(yaw+c.spin)*dt;if(carHitsWorld(c.x,c.y,c.a)&&!carHitsWorld(c.x,c.y,a0)){c.a=a0;c.spin=0}   // can't turn into a wall
 // the body turns first and the velocity follows through the tyres' grip, so a fast turn carries a little slip
 // (and a handbrake turn a lot)
 const vx=hx*fs-hy*ls,vy=hy*fs+hx*ls,nhx=Math.cos(c.a),nhy=Math.sin(c.a);
 fs=vx*nhx+vy*nhy;ls=-vx*nhy+vy*nhx;
 const grip=hb?1.1:9-Math.min(3,Math.abs(fs)/90);ls*=Math.exp(-grip*dt);
 c.vx=nhx*fs-nhy*ls;c.vy=nhy*fs+nhx*ls;
 c.yr=yaw;c.acc=(fs-fs0)/Math.max(dt,1e-4);                                 // for the body roll and pitch (render/sync.js)
 // walls: the car's corners are checked; hitting one kills the speed into it and keeps some of the slide along it
 const stuck=carHitsWorld(c.x,c.y,c.a);
 const nx=c.x+c.vx*dt;if(stuck||!carHitsWorld(nx,c.y,c.a))c.x=nx;else wallHit(c,-Math.sign(c.vx),0,nx,c.y);
 const ny=c.y+c.vy*dt;if(stuck||!carHitsWorld(c.x,ny,c.a))c.y=ny;else wallHit(c,0,-Math.sign(c.vy),c.x,ny);
 c.fs=c.vx*Math.cos(c.a)+c.vy*Math.sin(c.a);c.v=Math.hypot(c.vx,c.vy);
}
const CAR_HL=14.5,CAR_HW=6.8;                    // half the length and width of a car body
// Is any corner (or a point along the sides) of a car at (x, y) facing a inside a building or the river?
const CAR_PTS=[[CAR_HL,CAR_HW],[CAR_HL,-CAR_HW],[-CAR_HL,CAR_HW],[-CAR_HL,-CAR_HW],[CAR_HL,0],[-CAR_HL,0],[0,CAR_HW],[0,-CAR_HW]];
function carHitsWorld(x,y,a){return!!carWallPoint(x,y,a)}
function carWallPoint(x,y,a){const ca=Math.cos(a),sa=Math.sin(a);
 for(const [f,s] of CAR_PTS){const px=x+ca*f-sa*s,py=y+sa*f+ca*s;if(solidAt(px,py))return[px,py]}return null}
// Hitting a wall: an impulse at the corner that touched (normal nx, ny points away from the wall), so a corner
// clipped at speed swings the car round; most of the speed into the wall is lost, some of the speed along it kept.
function wallHit(c,nx,ny,tx,ty){const p=carWallPoint(tx,ty,c.a)||[c.x,c.y],m=carMass(c),I=carInertia(m);
 const rx=p[0]-c.x,ry=p[1]-c.y,w=(c.yr||0)+(c.spin||0),vx=c.vx-w*ry,vy=c.vy+w*rx,vn=vx*nx+vy*ny;
 if(vn>=0){const vc=c.vx*nx+c.vy*ny;if(vc<0){c.vx-=nx*vc;c.vy-=ny*vc}return}     // only turning against it: just stop going in
 const rn=rx*ny-ry*nx,J=-(1+.15)*vn/(1/m+rn*rn/I);
 c.vx+=J*nx/m;c.vy+=J*ny/m;c.spin=(c.spin||0)+(rx*J*ny-ry*J*nx)/I;
 const vt=c.vx*-ny+c.vy*nx;c.vx-=(-ny)*vt*.15;c.vy-=nx*vt*.15;                 // scraping along the wall
 const s=-vn;if(s<40)return;
 c.hp-=(s-40)*.14;addDent(c,p[0],p[1],s/70);crashFX(c,p[0],p[1],s);if(c===P.car&&s>150)S.slow=Math.max(S.slow||0,.8);addShake(Math.min(14,s/22));thump(Math.min(.6,s/250));
 puff(p[0],p[1],Math.min(16,4+s/14),'#ffd27a',90,.35);if(s>120)puff(p[0],p[1],10,'#cfe6ff',70,.6)}
function hurtCar(c,d,byPlayer){if(c.wreck)return;c.hp-=d;if(c.hp<=0&&!c.burn){c.burn=3.4;c.hit=999;if(byPlayer)crime(2,c.x,c.y)}}
// A car blows up: a fireball and a shock wave. The wreck is thrown up and lands burning (c.fire), people close by die
// (burned: no blood, render/bodies.js chars them), cars near are thrown and damaged, and a black scorch mark stays
// on the road. blastAt is the blast itself; a bomb (sim/weapons.js) uses it too.
const BLAST_KILL=60,BLAST_HURT=110,BLAST_CARS=75;
function explode(c){c.wreck=true;c.wreckT=70;c.burn=0;c.v=0;c.vx=c.vy=0;
 c.vz=rnd(38,52);c.z=c.z||0;c.flipX=rnd(-2.4,2.4);c.flipZ=rnd(-1.6,1.6);c.fire=rnd(18,26);   // up in the air, then burning
 blastAt(c.x,c.y,c);                     // first, while you are still inside: the blast on foot is not on top of this
 if(P.car===c){P.hp-=55;exitCar(true)}}
function blastAt(x,y,src){
 blasts.push({x,y,t:0,id:++blastN});if(blasts.length>6)blasts.shift();
 scorches.push({x,y,r:rnd(26,34),t:SCORCH_LIFE,rot:Math.random()*6.28});if(scorches.length>24)scorches.shift();
 puff(x,y,22,'#ffb347',200,.7);addShake(16);thump(1);burst(70,.9,'sawtooth',.45,.25);burst(45,1.4,'triangle',.3,.2);
 for(const p of peds){if(p.state==='dead'||p.inside)continue;const d=Math.hypot(p.x-x,p.y-y);
  if(d<BLAST_KILL){markHit(p,Math.atan2(p.y-y,p.x-x),1.6);p.hp=0;p.state='dead';p.burned=true}
  else if(d<BLAST_HURT&&upright(p)&&!p.gang){p.state='flee';p.t=0;p.threat={x,y}}}
 for(const o of copsOnFoot)if(o.hp>0&&Math.hypot(o.x-x,o.y-y)<BLAST_KILL){o.hp=0;o.burned=true;o.dyT=0;o.hitA=Math.atan2(o.y-y,o.x-x)}
 for(const o of cars)if(o!==src&&!o.wreck&&dist(o,{x,y})<BLAST_CARS){const dd=dist(o,{x,y});hurtCar(o,45*(1-dd/BLAST_CARS)+10,true);
  const k=Math.atan2(o.y-y,o.x-x),f=(BLAST_CARS-dd)*3.2,[vx,vy]=carVel(o);
  if(o===P.car){o.vx+=Math.cos(k)*f;o.vy+=Math.sin(k)*f;o.spin=(o.spin||0)+rnd(-2,2)}else knock(o,vx+Math.cos(k)*f,vy+Math.sin(k)*f,rnd(-3,3))}
 if(!P.car&&!P.inside){const d=Math.hypot(P.x-x,P.y-y);if(d<BLAST_HURT)P.hp-=Math.round(70*(1-d/BLAST_HURT));if(d<BLAST_HURT*.6)P.hurtT=.6}}
// A blown-up car flies, lands and burns out; its fire hurts anyone standing in it.
function wreckTick(c,dt){
 if(c.vz||c.z>0){c.vz-=95*dt;c.z+=c.vz*dt;c.rx=(c.rx||0)+c.flipX*dt;c.rz=(c.rz||0)+c.flipZ*dt;
  if(c.z<=0){c.z=0;c.vz=Math.abs(c.vz)>12?-c.vz*.25:0;thump(.35);
   if(!c.vz){const r=((c.rx%(2*Math.PI))+2*Math.PI)%(2*Math.PI);c.rx=r>Math.PI/2&&r<1.5*Math.PI?Math.PI:0;c.rz=0}}}   // lands on its wheels or its roof
 if(c.fire>0){c.fire-=dt;if(!P.car&&!P.inside&&dist(P,c)<16&&Math.random()<dt*3)P.hp-=4}}
/* ----- crashes: cars are boxes with mass that trade momentum ------------------------------------------------
 Two cars touching are tested as rotated rectangles (separating axes). The push between them is an impulse at the
 point of contact, so a hit off the middle sets both cars spinning, a heavy car shoves a light one, and the bounce
 is small (crumpling metal soaks up most of the energy). A car knocked hard enough slides and spins freely until its
 tyres bite again (c.crash). Damage follows the impulse, and each hit leaves a dent where it landed (c.dents, in the
 car's own frame; render/sync.js pushes the body in there). */
const CRASH_E=.18,CRASH_MU=.35;
const carMass=c=>c.kind==='cop'?1.25:c.taxi?1.1:c.kind==='racer'?.9:1;
const carInertia=m=>m*((2*CAR_HL)**2+(2*CAR_HW)**2)/12;
// how fast a car is really moving (traffic keeps its speed in v along its lane until something knocks it loose)
function carVel(c){if(c===P.car||c.crash>0||c.kind==='racer'||c.kind==='parked'||c.kind==='mine'||c.wreck)return[c.vx||0,c.vy||0];return[DX[c.dir]*c.v,DY[c.dir]*c.v]}
function carCorners(c){const ca=Math.cos(c.a),sa=Math.sin(c.a),out=[];
 for(const [f,s] of [[CAR_HL,CAR_HW],[CAR_HL,-CAR_HW],[-CAR_HL,-CAR_HW],[-CAR_HL,CAR_HW]])out.push([c.x+ca*f-sa*s,c.y+sa*f+ca*s]);return out}
const insideCar=(c,x,y,m=0)=>{const ca=Math.cos(c.a),sa=Math.sin(c.a),dx=x-c.x,dy=y-c.y;return Math.abs(dx*ca+dy*sa)<CAR_HL+m&&Math.abs(-dx*sa+dy*ca)<CAR_HW+m};
// overlap of two cars: the axis of least overlap (normal from a to b), how deep, and a contact point
function carOverlap(a,b){let best=1e9,nx=0,ny=0;
 for(const c of [a,b])for(const ax of [c.a,c.a+Math.PI/2]){const ux=Math.cos(ax),uy=Math.sin(ax);
  const proj=o=>{let lo=1e9,hi=-1e9;for(const [x,y] of carCorners(o)){const v=x*ux+y*uy;if(v<lo)lo=v;if(v>hi)hi=v}return[lo,hi]};
  const [a0,a1]=proj(a),[b0,b1]=proj(b),o=Math.min(a1,b1)-Math.max(a0,b0);if(o<=0)return null;
  if(o<best){best=o;nx=ux;ny=uy}}
 if((b.x-a.x)*nx+(b.y-a.y)*ny<0){nx=-nx;ny=-ny}
 const pts=[...carCorners(b).filter(([x,y])=>insideCar(a,x,y,.5)),...carCorners(a).filter(([x,y])=>insideCar(b,x,y,.5))];
 let px=(a.x+b.x)/2,py=(a.y+b.y)/2;if(pts.length){px=0;py=0;for(const q of pts){px+=q[0];py+=q[1]}px/=pts.length;py/=pts.length}
 return{nx,ny,depth:best,px,py}}
// what a car does after it's been knocked: a body sliding on skidding tyres
function knock(c,vx,vy,spin){if(c===P.car||c.kind==='racer')return;
 c.crash=Math.max(c.crash>0?c.crash:0,.6+Math.min(2.4,Math.hypot(vx,vy)/90));c.vx=vx;c.vy=vy;c.spin=spin}
function slideCar(c,dt){const sp=Math.hypot(c.vx,c.vy);
 if(sp>0){const k=Math.max(0,sp-150*dt)/sp;c.vx*=k;c.vy*=k}c.spin*=Math.exp(-2.6*dt);
 const nx=c.x+c.vx*dt;if(!carHitsWorld(nx,c.y,c.a))c.x=nx;else c.vx*=-.25;
 const ny=c.y+c.vy*dt;if(!carHitsWorld(c.x,ny,c.a))c.y=ny;else c.vy*=-.25;
 const a0=c.a;c.a+=c.spin*dt;if(carHitsWorld(c.x,c.y,c.a))c.a=a0;
 c.v=Math.hypot(c.vx,c.vy);c.crash-=dt;
 if(c.crash<=0||c.v<4){c.crash=0;c.spin=0;
  if(c.kind==='ai'||c.kind==='cop'){c.dir=((Math.round(c.a/(Math.PI/2))%4)+4)%4;c.v=0;c.hit=Math.max(c.hit,1.2)}
  if(c.kind==='parked'||c.kind==='mine'){c.vx=c.vy=0;c.v=0}}}
function addDent(c,px,py,depth){const ca=Math.cos(c.a),sa=Math.sin(c.a),dx=px-c.x,dy=py-c.y;
 (c.dents||(c.dents=[])).push({f:clamp(dx*ca+dy*sa,-CAR_HL,CAR_HL),s:clamp(-dx*sa+dy*ca,-CAR_HW,CAR_HW),d:Math.min(3.2,depth)});
 if(c.dents.length>24)c.dents.shift()}
// A hard hit breaks glass and tears panels off. sp: how fast the two came together at the point of contact.
// c.glass: each window ('front', 'back', 'sideP', 'sideN': the car's +z and -z sides) 1 cracked, 2 smashed out.
// c.lost: panels torn off ('hood', 'bumperF', 'bumperB', 'doorP', 'doorN'), which fly off as carBits.
// c.gv counts the changes, so render/sync.js knows to repaint the body.
const carBits=[];
function crashFX(c,px,py,sp){if(sp<70)return;
 const ca=Math.cos(c.a),sa=Math.sin(c.a),dx=px-c.x,dy=py-c.y,f=dx*ca+dy*sa,s=-dx*sa+dy*ca;
 const zone=Math.abs(f)/CAR_HL>Math.abs(s)/CAR_HW?(f>0?'front':'back'):(s>0?'sideP':'sideN');
 const G=c.glass||(c.glass={}),lvl=sp>105?2:1;let ch=false;
 if((G[zone]||0)<lvl){G[zone]=lvl;ch=true}
 if(sp>105&&!G.front){G.front=1;ch=true}                     // the windshield cracks from the shock
 if(ch){puff(px,py,lvl===2?18:7,'#dff2ff',lvl===2?120:50,.8);glassSound(lvl===2?1:.5)}
 if(sp>150){const L=c.lost||(c.lost=[]);
  const part=zone==='front'?(L.includes('hood')?'bumperF':'hood'):zone==='back'?'bumperB':zone==='sideP'?'doorP':'doorN';
  if(!L.includes(part)){L.push(part);ch=true;throwBit(c,part,sp);if(part[0]==='d')G[zone]=2}}
 if(ch)c.gv=(c.gv||0)+1}
function glassSound(v){burst(3600,.09,'triangle',.05*v,1.7);burst(5200,.14,'sine',.035*v,.6);burst(2400,.2,'square',.02*v,1.3)}
// A torn-off panel: thrown out from where it was, tumbling, bouncing and sliding to a stop on the road.
function throwBit(c,part,sp){const ca=Math.cos(c.a),sa=Math.sin(c.a),[vx,vy]=carVel(c);
 const door=part[0]==='d',out=part==='doorP'?1:-1,lf=part==='hood'?6:part==='bumperF'?CAR_HL:part==='bumperB'?-CAR_HL:0,ls=door?out*CAR_HW:0;
 const nx=door?-sa*out:ca*Math.sign(lf),ny=door?ca*out:sa*Math.sign(lf),k=sp*rnd(.3,.55);
 carBits.push({car:c,part,x:c.x+ca*lf-sa*ls,y:c.y+sa*lf+ca*ls,z:part==='hood'?7:4,vx:vx*.55+nx*k,vy:vy*.55+ny*k,vz:rnd(45,80)+sp*.15,
  a:c.a,rx:door?-Math.PI/2:0,rz:0,wa:rnd(-5,5),wx:rnd(-9,9),wz:rnd(-7,7),t:0,rest:false});
 if(carBits.length>30)carBits.shift()}
function updateCarBits(dt){for(let i=carBits.length-1;i>=0;i--){const b=carBits[i];b.t+=dt;
 if(b.t>150||dist(b,P)>1400){carBits.splice(i,1);continue}if(b.rest)continue;
 b.vz-=150*dt;b.x+=b.vx*dt;b.y+=b.vy*dt;b.z+=b.vz*dt;b.a+=b.wa*dt;b.rx+=b.wx*dt;b.rz+=b.wz*dt;
 if(solidAt(b.x,b.y)){b.x-=b.vx*dt;b.y-=b.vy*dt;b.vx*=-.3;b.vy*=-.3}
 if(b.z>.5)continue;b.z=.5;
 if(b.vz<-30){b.vz*=-.3;b.vx*=.6;b.vy*=.6;b.wx*=.45;b.wz*=.45;b.wa*=.5;thump(Math.min(.22,-b.vz/500));puff(b.x,b.y,4,'#ffd27a',40,.25);continue}
 // sliding on the ground: friction, and it settles flat on one face
 const k=Math.exp(-dt*3.5);b.vz=0;b.vx*=k;b.vy*=k;b.wa*=k;b.wx=b.wz=0;
 const flat=v=>v+(Math.round(v/Math.PI)*Math.PI-v)*Math.min(1,dt*8);b.rx=flat(b.rx);b.rz=flat(b.rz);
 if(Math.hypot(b.vx,b.vy)<1.5)b.rest=true}}
function carCollisions(dt){
 for(let i=0;i<cars.length;i++){const a=cars[i];if(a.wreck&&a.wreckT<=0)continue;
  for(let j=i+1;j<cars.length;j++){const b=cars[j];if(b.wreck&&b.wreckT<=0)continue;
   if(Math.abs(b.x-a.x)>34||Math.abs(b.y-a.y)>34)continue;
   const hit=carOverlap(a,b);if(!hit)continue;
   const {nx,ny,depth,px,py}=hit,pa=a===P.car,pb=b===P.car;
   const ma=a.mode==='block'?20:carMass(a),mb=b.mode==='block'?20:carMass(b),Ia=carInertia(ma),Ib=carInertia(mb);
   // push apart (the lighter car moves more), never into a wall
   const sh=(depth+.05)/(1/ma+1/mb);
   const move=(c,k)=>{const x=c.x+nx*k,y=c.y+ny*k;if(!carHitsWorld(x,y,c.a)){c.x=x;c.y=y}};
   move(a,-sh/ma);move(b,sh/mb);
   // the impulse at the contact point
   const [vax,vay]=carVel(a),[vbx,vby]=carVel(b),wa=pa?(a.yr||0)+(a.spin||0):(a.spin||0),wb=pb?(b.yr||0)+(b.spin||0):(b.spin||0);
   const rax=px-a.x,ray=py-a.y,rbx=px-b.x,rby=py-b.y;
   const rvx=(vbx-wb*rby)-(vax-wa*ray),rvy=(vby+wb*rbx)-(vay+wa*rax),vn=rvx*nx+rvy*ny;
   if(vn>=0)continue;                                                    // already separating
   const rna=rax*ny-ray*nx,rnb=rbx*ny-rby*nx;
   const J=-(1+CRASH_E)*vn/(1/ma+1/mb+rna*rna/Ia+rnb*rnb/Ib);
   // tyre-and-panel friction along the contact
   let tx=rvx-vn*nx,ty=rvy-vn*ny;const tl=Math.hypot(tx,ty);let Jt=0;
   if(tl>1e-3){tx/=tl;ty/=tl;const rta=rax*ty-ray*tx,rtb=rbx*ty-rby*tx;Jt=Math.min(CRASH_MU*J,tl/(1/ma+1/mb+rta*rta/Ia+rtb*rtb/Ib))}
   const ix=J*nx+Jt*tx,iy=J*ny+Jt*ty;
   const nva=[vax-ix/ma,vay-iy/ma],nvb=[vbx+ix/mb,vby+iy/mb];
   const dwa=-(rax*iy-ray*ix)/Ia,dwb=(rbx*iy-rby*ix)/Ib;
   const hard=J>22;
   for(const [c,nv,dw,me] of [[a,nva,dwa,pa],[b,nvb,dwb,pb]]){if(c.wreck||c.mode==='block')continue;
    if(me){c.vx=nv[0];c.vy=nv[1];c.spin=(c.spin||0)+dw}
    else if(hard||c.crash>0||c.kind==='parked'||c.kind==='mine')knock(c,nv[0],nv[1],(c.spin||0)+dw);
    else c.v=Math.max(0,c.v-J/carMass(c)*.8)}                             // a nudge in traffic: just slows it
   // damage, sound, sparks, glass and dents scale with how hard it was
   if(J>14){const dmg=(J-14)*.32;hurtCar(a,dmg*mb/(ma+mb)*2,pb);hurtCar(b,dmg*ma/(ma+mb)*2,pa);
    addDent(a,px,py,J/30);addDent(b,px,py,J/30);crashFX(a,px,py,-vn);crashFX(b,px,py,-vn);
    if((pa||pb)&&-vn>150)S.slow=Math.max(S.slow||0,.8);       // a big one: a moment of slow motion
    thump(Math.min(.7,J/120));if(pa||pb)addShake(Math.min(14,J/9));
    puff(px,py,Math.min(18,4+J/6),'#ffd27a',60+J,.3);if(J>45)puff(px,py,Math.min(16,J/6),'#cfe6ff',40+J*.6,.6);
    if(J>70&&(pa||pb))burst(180,.25,'sawtooth',.08,.3);
    if(pa||pb){const o=pa?b:a;if(!o.wreck&&J>22){if(o.kind==='cop'){crime(3,o.x,o.y);addWanted(.8,'COP HIT')}else if(o.kind!=='parked')crime(1,o.x,o.y)}}}}}
}
function enterCar(c){
 if(P.car||c.wreck||c.hp<=0)return;
 if(c.kind==='ai'||c.kind==='cop'){ // carjack
  if(c.kind==='cop'){crime(3,c.x,c.y);addWanted(1.4,'STOLE A COP CAR')}
  else{if(!c.parked){const q=mkPed(c.x+DY[c.dir]*14,c.y-DX[c.dir]*14);q.state='flee';q.threat={x:c.x,y:c.y};q.t=0;q.brave=.2;peds.push(q);pedSay(q,'My car!');crime(1,c.x,c.y,q)}
   noteTheft(c.x,c.y)}   // one stolen car is nothing to the police; many are (sim/crime.js)
  c.kind=c.kind==='cop'?'cop':'mine';c.mode='';c.hit=0;c.vx=DX[c.dir]*c.v;c.vy=DY[c.dir]*c.v;c.a=Math.atan2(c.vy||DY[c.dir],c.vx||DX[c.dir])}
 if(c.street&&!c.opened){c.opened=true;noteTheft(c.x,c.y);burst(880,.5,'square',.05,.3)}   // breaking into a parked car (its alarm chirps)
 P.car=c;c.fs=0;if(S.wanted>0)S.desc={veh:c.id,outfit:P.outfit};
 if(story.step<=1)setStep(2)}
function exitCar(force){const c=P.car;if(!c)return;if(!force&&c.v>130){toast('TOO FAST','#ffb62e');return}
 const side=Math.cos(c.a),sd2=Math.sin(c.a);
 for(const k of [1,-1]){const nx=c.x-sd2*22*k,ny=c.y+side*22*k;if(!hitsWorld(nx,ny,6)){P.x=nx;P.y=ny;break}}
 if(hitsWorld(P.x,P.y,6)){P.x=c.x;P.y=c.y}
 if(c.kind==='mine'){c.kind='parked';c.dir=((Math.round(c.a/(Math.PI/2))%4)+4)%4}
 c.v=Math.hypot(c.vx,c.vy);P.car=null}
