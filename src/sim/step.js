/* ======== one fixed 1/60 s simulation step: everything that moves, spawns, despawns ======== */
function updateCars(dt){
 for(let i=cars.length-1;i>=0;i--){const c=cars[i];
  if(c.wreck){wreckTick(c,dt);c.wreckT-=dt;if(c.wreckT<=0&&c!==P.car)cars.splice(i,1);continue}
  if(c.burn>0&&c!==P.car){c.burn-=dt;if(c.burn<=0)explode(c)}
  if(c.crash>0&&c!==P.car){slideCar(c,dt);continue}                       // knocked loose by a crash: sliding
  if(c===P.car||c.kind==='parked'||c.kind==='mine'||c.kind==='racer')continue;   // racers: sim/jobs.js drives them
  aiStep(c,dt);
  if(c.stuck>5&&c.kind==='ai'){c.dir=(c.dir+2)%4;c.stuck=0}
  if(c.kind==='ai'&&dist(c,P)>1100)cars.splice(i,1)}
 for(let i=cars.length-1;i>=0;i--){const c=cars[i];if(c.street&&c!==P.car&&dist(c,P)>1000)cars.splice(i,1)}}
// The streets at the start: traffic, a few patrol cars, people, the yellow taxi by home and cars parked at the curb.
function populateWorld(){
 for(let i=0;i<20;i++)spawnCar('ai',150,800);
 for(let i=0;i<5;i++){const c=spawnCar('cop',400,900);if(c)c.mode='patrol'}
 for(let i=0;i<50;i++)spawnPed(60,700);
 const pk=findFree(2*BS+1,2*BS+6,[0]),pc=mkCar(pk.x,pk.y,1,'parked');pc.col='#f2c230';pc.taxi=true;pc.parked=true;pc.a=Math.PI/2;cars.push(pc);
 for(let i=0;i<16;i++)spawnParked(30,800)}
function stepOnce(dt){
 S.time+=dt;S.hour=(S.hour+dt/180)%24;
 S.wt-=dt;if(S.wt<=0){S.weather=S.weather==='clear'?'rain':'clear';S.wt=rnd(90,180)}
 S.rain+=((S.weather==='rain'?1:0)-S.rain)*Math.min(1,dt*.4);
 updatePlayer(dt);updateDoors(dt);
 if(S.over){S.overT-=dt;if(S.overT<=0)respawn(S.overKind);return}
 updateCars(dt);carCollisions(dt);for(let i=peds.length-1;i>=0;i--)updatePed(peds[i],dt);updateIndoors(dt);updateGuests(dt);updateCarBits(dt);updateBodies(dt);updateGangs(dt);
 updateBolts(dt);updateBombs(dt);updateWantedLevel(dt);copTick(dt);updateEvents(dt);updateStory();updateJobs(dt);
 let nAi=0;for(const c of cars)if(c.kind==='ai')nAi++;
 let nPk=0;for(const c of cars)if(c.street)nPk++;
 if(nAi<22&&Math.random()<dt*3)spawnCar('ai',220,700);
 if(nPk<18&&Math.random()<dt*4)spawnParked(300,850);
 if(peds.length<LIMITS.peds&&Math.random()<dt*6)spawnPed(200,600);
 beachSpawn(dt);                    // beachgoers while you are near Coney Island (sim/beach.js)
 for(let i=peds.length-1;i>=0;i--){const p=peds[i];if(p.state==='dead'?settleBody(p,dt,false):dist(p,P)>900){if(p.act)dropAct(p);peds.splice(i,1)}}   // the dead become corpses (sim/bodies.js)
 for(const p of parts){p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=p.g*dt;p.life-=dt}
 for(let i=parts.length-1;i>=0;i--)if(parts[i].life<=0)parts.splice(i,1);
 if(parts.length>LIMITS.parts)parts.splice(0,parts.length-LIMITS.parts);
 for(let i=blasts.length-1;i>=0;i--){blasts[i].t+=dt;if(blasts[i].t>BLAST_LIFE)blasts.splice(i,1)}
 for(let i=scorches.length-1;i>=0;i--){scorches[i].t-=dt;if(scorches[i].t<=0)scorches.splice(i,1)}
 for(let i=decals.length-1;i>=0;i--){const d=decals[i];d.t-=dt;if(d.grow&&d.r<d.grow)d.r+=(d.grow-d.r)*Math.min(1,dt*.3);if(d.t<=0)decals.splice(i,1)}   // grow: a pool still spreading
 S.shake=Math.max(0,S.shake-dt*30);
 S.heatDecay+=dt;if(S.heatDecay>8){S.heatDecay=0;for(const k in S.heat)S.heat[k]=Math.max(0,S.heat[k]-.15);markSave();flushSave()}
 if(AU.on&&!AU.muted){const t=AU.ctx.currentTime,v=P.car?P.car.v:0;
  AU.eng.n.gain.setTargetAtTime(P.car?.07:0,t,.1);AU.eng.o.frequency.setTargetAtTime(40+v*.5,t,.1);
  const cs=cars.filter(c=>c.kind==='cop'&&!c.wreck&&S.wanted>0).reduce((m,c)=>Math.min(m,dist(c,P)),1e9);
  AU.sir.n.gain.setTargetAtTime(cs<700?clamp(1-cs/700,0,1)*.06:0,t,.15);AU.sir.o.frequency.setTargetAtTime(700+Math.sin(S.time*7)*220,t,.02);
  AU.rain.gain.setTargetAtTime(S.rain*.05,t,.5);AU.wet.gain.setTargetAtTime(.3,t,.5)}}
