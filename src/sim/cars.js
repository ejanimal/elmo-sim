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
 if(c.kind==='cop'&&c.tgt&&(c.mode==='chase'||c.mode==='respond')){let best=cand[0],bd=1e9;for(const d of cand){const dd=Math.hypot(tx+DX[d]-c.tgt.x/T,ty+DY[d]-c.tgt.y/T);if(dd<bd){bd=dd;best=d}}return best}
 if(cand.includes(c.dir)&&Math.random()<.55)return c.dir;return pick(cand)}
function copSees(c){if(hiddenInside())return false;const d=dist(c,P);if(d>300)return false;if(d<80)return true;
 return P.car?S.desc.veh===P.car.id:(S.desc.veh===0&&S.desc.outfit===P.outfit)}
function aiStep(c,dt){
 if(c.wreck)return;
 const cop=c.kind==='cop';
 if(c.mode==='block'){c.v=0;return}
 if(c.hit>0){c.hit-=dt;c.v=Math.max(0,c.v-320*dt);return}
 let maxv=cop?(c.mode==='chase'?182:c.mode==='respond'?145:c.mode==='search'?90:70):(c.taxi?76:66)+c.spd;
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
  if(tileAt(t2x,t2y)!==0){c.x-=hx*T;c.y-=hy*T;c.dir=(c.dir+2)%4;c.v=0}
  else if(t2x%BS<2&&t2y%BS<2)c.dir=decide(c,t2x,t2y);
  else if(tileAt(t2x+DX[c.dir],t2y+DY[c.dir])!==0){c.dir=(c.dir+2)%4;c.v*=.3}}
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
 const a0=c.a;c.a+=yaw*dt;if(carHitsWorld(c.x,c.y,c.a)&&!carHitsWorld(c.x,c.y,a0))c.a=a0;   // can't turn into a wall
 // the body turns first and the velocity follows through the tyres' grip, so a fast turn carries a little slip
 // (and a handbrake turn a lot)
 const vx=hx*fs-hy*ls,vy=hy*fs+hx*ls,nhx=Math.cos(c.a),nhy=Math.sin(c.a);
 fs=vx*nhx+vy*nhy;ls=-vx*nhy+vy*nhx;
 const grip=hb?1.1:9-Math.min(3,Math.abs(fs)/90);ls*=Math.exp(-grip*dt);
 c.vx=nhx*fs-nhy*ls;c.vy=nhy*fs+nhx*ls;
 c.yr=yaw;c.acc=(fs-fs0)/Math.max(dt,1e-4);                                 // for the body roll and pitch (render/sync.js)
 // walls: the car's corners are checked; hitting one kills the speed into it and keeps some of the slide along it
 const stuck=carHitsWorld(c.x,c.y,c.a);
 const nx=c.x+c.vx*dt;if(stuck||!carHitsWorld(nx,c.y,c.a))c.x=nx;else{wallHit(c,Math.abs(c.vx));c.vx*=-.15;c.vy*=.85}
 const ny=c.y+c.vy*dt;if(stuck||!carHitsWorld(c.x,ny,c.a))c.y=ny;else{wallHit(c,Math.abs(c.vy));c.vy*=-.15;c.vx*=.85}
 c.fs=c.vx*Math.cos(c.a)+c.vy*Math.sin(c.a);c.v=Math.hypot(c.vx,c.vy);
}
// Is any corner (or the middle of the nose or tail) of a car at (x, y) facing a inside a building or the river?
function carHitsWorld(x,y,a){const ca=Math.cos(a),sa=Math.sin(a);
 for(const [f,s] of [[10,5],[10,-5],[-10,5],[-10,-5],[10,0],[-10,0]])if(solidAt(x+ca*f-sa*s,y+sa*f+ca*s))return true;
 return false}
function wallHit(c,s){if(s<55)return;c.hp-=s*.1;addShake(s/60);thump(Math.min(.5,s/300));puff(c.x,c.y,6,'#ffd27a',90,.35)}
function hurtCar(c,d,byPlayer){if(c.wreck)return;c.hp-=d;if(c.hp<=0&&!c.burn){c.burn=3.4;c.hit=999;if(byPlayer)crime(2,c.x,c.y)}}
function explode(c){c.wreck=true;c.wreckT=70;c.burn=0;c.v=0;c.vx=c.vy=0;puff(c.x,c.y,40,'#ffb347',260,.9);puff(c.x,c.y,26,'#333',120,1.6,-20);addShake(14);thump(.9);burst(90,.6,'sawtooth',.4,.3);
 decals.push({x:c.x,y:c.y,r:30,t:60});
 for(const p of peds)if(p.state!=='dead'&&dist(p,c)<80){p.hp-=60;markHit(p,Math.atan2(p.y-c.y,p.x-c.x),1.4);if(p.hp<=0){p.state='dead';bodyDown(p)}else if(p.state!=='crawl'){p.state='down';p.down=4}}
 for(const o of cars)if(o!==c&&dist(o,c)<70)hurtCar(o,35,P.car===c);
 if(dist(P,c)<75&&!P.car&&!P.inside)P.hp-=45;
 if(P.car===c){P.hp-=55;exitCar(true)}}
function carCollisions(dt){
 for(let i=0;i<cars.length;i++){const a=cars[i];if(a.wreck&&a.wreckT<=0)continue;
  for(let j=i+1;j<cars.length;j++){const b=cars[j];const dx=b.x-a.x,dy=b.y-a.y;let d=Math.hypot(dx,dy);if(d>=24||d<.01)continue;
   // a parked car is a long box, not a circle: measure the gap along and across it, so traffic can pass alongside
   const pk=a.street&&a!==P.car?a:b.street&&b!==P.car?b:null;
   if(pk){const ca=Math.cos(pk.a),sa=Math.sin(pk.a),f=dx*ca+dy*sa,s=-dx*sa+dy*ca;d=Math.hypot(f*24/21,s*24/11);if(d>=24)continue}
   const nx=dx/d,ny=dy/d,push=(24-d)/2;
   const pa=a===P.car,pb=b===P.car;
   const va=pa?a.v:Math.abs(a.v),vb=pb?b.v:Math.abs(b.v);
   const relv=Math.hypot((pa?a.vx:DX[a.dir]*a.v)-(pb?b.vx:DX[b.dir]*b.v),(pa?a.vy:DY[a.dir]*a.v)-(pb?b.vy:DY[b.dir]*b.v));
   if(!a.wreck){if(!pa&&a.mode!=='block'){a.x-=nx*push;a.y-=ny*push}else if(pa&&!hitsWorld(a.x-nx*push,a.y-ny*push,10)){a.x-=nx*push;a.y-=ny*push}}
   if(!b.wreck){if(!pb&&b.mode!=='block'){b.x+=nx*push;b.y+=ny*push}else if(pb&&!hitsWorld(b.x+nx*push,b.y+ny*push,10)){b.x+=nx*push;b.y+=ny*push}}
   if(relv>45){const dmg=relv*.09;hurtCar(a,dmg,pb);hurtCar(b,dmg,pa);thump(Math.min(.6,relv/260));addShake(relv/40);puff((a.x+b.x)/2,(a.y+b.y)/2,8,'#ffd27a',100,.3);
    if(pa||pb){const o=pa?b:a;if(!o.wreck){o.hit=2.2;o.v=0;if(o.kind==='cop'){crime(3,o.x,o.y);addWanted(.8,'COP HIT')}else crime(1,o.x,o.y)}
     const me=pa?a:b;me.vx*=.6;me.vy*=.6}
    else{a.hit=1.5;b.hit=1.5}}
   else if(relv>5&&(pa||pb)){const me=pa?a:b;me.vx*=.9;me.vy*=.9}}}
}
function enterCar(c){
 if(P.car||c.wreck||c.hp<=0)return;
 if(c.kind==='ai'||c.kind==='cop'){ // carjack
  if(c.kind==='cop'){crime(3,c.x,c.y);addWanted(1.4,'STOLE A COP CAR')}
  else{if(!c.parked){const q=mkPed(c.x+DY[c.dir]*14,c.y-DX[c.dir]*14);q.state='flee';q.threat={x:c.x,y:c.y};q.t=0;q.brave=.2;peds.push(q);say_(q,'My car!');crime(1,c.x,c.y,q)}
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
