
/* ======== camera, input and the game loop ======== */
let camYaw=0,camPitch=.2,camZoom=1,drag=false,lastDrag=-9;
const camT={x:P.x,z:P.y},ray=new THREE.Raycaster(),ndc=new THREE.Vector2(),aimPlane=new THREE.Plane(new THREE.Vector3(0,1,0),-7),aimHit=new THREE.Vector3();
cv.addEventListener('contextmenu',e=>e.preventDefault());
cv.addEventListener('mousedown',e=>{if(e.button===2){drag=true;mouse.down=false}});
addEventListener('mouseup',e=>{if(e.button===2){drag=false;lastDrag=S.time}});
addEventListener('mousemove',e=>{if(drag){camYaw+=e.movementX*.005;camPitch=clamp(camPitch+e.movementY*.004,.04,1.2);lastDrag=S.time}});
cv.addEventListener('wheel',e=>{camZoom=clamp(camZoom*(1+Math.sign(e.deltaY)*.08),.55,1.9);e.preventDefault()},{passive:false});

function updateAim(){
 ndc.set((mouse.x/VW)*2-1,-(mouse.y/VH)*2+1);ray.setFromCamera(ndc,camera);
 if(ray.ray.intersectPlane(aimPlane,aimHit)){aimX=aimHit.x;aimZ=aimHit.z;aimA=Math.atan2(aimZ-P.y,aimX-P.x)}}
function updateCamera(dt){
 const car=P.car,tx=car?car.x:P.x,tz=car?car.y:P.y,h=(car?8:11)+groundY(tx,tz);
 if(S.paused)camYaw+=dt*.12;
 if(keys.q)camYaw-=dt*1.8;if(keys.c)camYaw+=dt*1.8;
 if(car&&car.v>35&&!drag&&S.time-lastDrag>2)camYaw+=angDiff(camYaw,car.a)*Math.min(1,dt*2.2);
 const sp=car?clamp(car.v/260,0,1):0,k=Math.min(1,dt*9);camT.x+=(tx-camT.x)*k;camT.z+=(tz-camT.z)*k;
 const dist0=(car?58+sp*26:34)*camZoom;let d=dist0;
 for(let i=0;i<8;i++){const cx=camT.x-Math.cos(camYaw)*d*Math.cos(camPitch),cz=camT.z-Math.sin(camYaw)*d*Math.cos(camPitch);if(!solidAt(cx,cz)||d<22)break;d-=dist0*.12}
 const sx=(Math.random()-.5)*S.shake*.35,sy=(Math.random()-.5)*S.shake*.35;
 camera.position.set(camT.x-Math.cos(camYaw)*d*Math.cos(camPitch)+sx,h+Math.sin(camPitch)*d+sy,camT.z-Math.sin(camYaw)*d*Math.cos(camPitch));
 camera.lookAt(camT.x+Math.cos(camYaw)*(car?14:6),h+(car?3:2.5),camT.z+Math.sin(camYaw)*(car?14:6));
 const fov=58+sp*14;if(Math.abs(camera.fov-fov)>.05){camera.fov+=(fov-camera.fov)*Math.min(1,dt*3);camera.updateProjectionMatrix()}}

function updatePlayer(dt){
 if(P.hp<=0){gameOver('DEAD');return}
 P.fire-=dt;updateAim();
 if(P.car){const c=P.car;
  if(c.wreck){exitCar(true);return}
  playerDrive(c,dt);P.x=c.x;P.y=c.y;P.a=c.a;
  if(c.burn>0){c.burn-=dt;if(c.burn<=0)explode(c)}
 }else{
  const sp=keys.Shift?48:16,fx=Math.cos(camYaw),fz=Math.sin(camYaw);let ix=0,iz=0;
  if(keys.w||keys.ArrowUp){ix+=fx;iz+=fz}if(keys.s||keys.ArrowDown){ix-=fx;iz-=fz}
  if(keys.d||keys.ArrowRight){ix-=fz;iz+=fx}if(keys.a||keys.ArrowLeft){ix+=fz;iz-=fx}
  const l=Math.hypot(ix,iz)||1;ix=ix/l*sp;iz=iz/l*sp;
  const nx=P.x+ix*dt;if(!hitsWorld(nx,P.y,5))P.x=nx;const ny=P.y+iz*dt;if(!hitsWorld(P.x,ny,5))P.y=ny;
  const aiming=mouse.down||keys.j;
  if(aiming)P.a=aimA;else if(ix||iz){const ta=Math.atan2(iz,ix);P.a+=angDiff(P.a,ta)*Math.min(1,dt*14)}
 }
 if(mouse.down||keys.j)shoot();
 if(pressed.e){let best=null,bd=46;for(const c of cars){const d=dist(c,P);if(d<bd&&!c.wreck&&c.hp>0){bd=d;best=c}}
  if(P.car)exitCar();else if(best)enterCar(best)}
 if(pressed.f&&!P.car){for(const p of peds)if(p.state==='down'&&dist(p,P)<22){p.hp=Math.max(p.hp,20);p.state='walk';p.know=0;say_(p,'Thanks, mister.');const k=bk(p.x,p.y);S.heat[k]=Math.max(0,(S.heat[k]||0)-1.2);toast('HELPED +RESPECT','#35e0c2');break}}
 if(pressed.r){S.weather=S.weather==='clear'?'rain':'clear';S.wt=rnd(90,160)}
 if(pressed.t&&!P.car){P.outfit=(P.outfit+1)%OUTFITS.length;toast('NEW JACKET','#8fb4ff')}
 if(pressed.o)toggleQuality();
 if(pressed.p)togglePerf();
 if(pressed.m){AU.muted=!AU.muted;toast(AU.muted?'SOUND OFF':'SOUND ON','#8d95a8')}
 for(const k in pressed)delete pressed[k]}
function updateCars(dt){
 for(let i=cars.length-1;i>=0;i--){const c=cars[i];
  if(c.wreck){c.wreckT-=dt;if(c.wreckT<=0&&c!==P.car)cars.splice(i,1);continue}
  if(c.burn>0&&c!==P.car){c.burn-=dt;if(c.burn<=0)explode(c)}
  if(c===P.car||c.kind==='parked'||c.kind==='mine')continue;
  aiStep(c,dt);
  if(c.stuck>5&&c.kind==='ai'){c.dir=(c.dir+2)%4;c.stuck=0}
  if(c.kind==='ai'&&dist(c,P)>1100)cars.splice(i,1)}}
function stepOnce(dt){
 S.time+=dt;S.hour=(S.hour+dt/180)%24;
 S.wt-=dt;if(S.wt<=0){S.weather=S.weather==='clear'?'rain':'clear';S.wt=rnd(90,180)}
 S.rain+=((S.weather==='rain'?1:0)-S.rain)*Math.min(1,dt*.4);
 updatePlayer(dt);if(S.over)return;
 updateCars(dt);carCollisions(dt);for(const p of peds)updatePed(p,dt);
 updateBolts(dt);updateWantedLevel(dt);copTick(dt);updateEvents(dt);updateStory();
 let nAi=0;for(const c of cars)if(c.kind==='ai')nAi++;
 if(nAi<22&&Math.random()<dt*3)spawnCar('ai',220,700);
 if(peds.length<PERF.maxPeds&&Math.random()<dt*6)spawnPed(200,600);
 for(let i=peds.length-1;i>=0;i--){const p=peds[i];if(dist(p,P)>900||(p.state==='dead'&&(p.dd=(p.dd||0)+dt)>40))peds.splice(i,1)}
 for(const p of parts){p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=p.g*dt;p.life-=dt}
 for(let i=parts.length-1;i>=0;i--)if(parts[i].life<=0)parts.splice(i,1);
 if(parts.length>NP)parts.splice(0,parts.length-NP);
 for(let i=decals.length-1;i>=0;i--){decals[i].t-=dt;if(decals[i].t<=0)decals.splice(i,1)}
 S.shake=Math.max(0,S.shake-dt*30);
 S.heatDecay=(S.heatDecay||0)+dt;if(S.heatDecay>8){S.heatDecay=0;for(const k in S.heat)S.heat[k]=Math.max(0,S.heat[k]-.15)}
 if(AU.on&&!AU.muted){const t=AU.ctx.currentTime,v=P.car?P.car.v:0;
  AU.eng.n.gain.setTargetAtTime(P.car?.07:0,t,.1);AU.eng.o.frequency.setTargetAtTime(40+v*.5,t,.1);
  const cs=cars.filter(c=>c.kind==='cop'&&!c.wreck&&S.wanted>0).reduce((m,c)=>Math.min(m,dist(c,P)),1e9);
  AU.sir.n.gain.setTargetAtTime(cs<700?clamp(1-cs/700,0,1)*.06:0,t,.15);AU.sir.o.frequency.setTargetAtTime(700+Math.sin(S.time*7)*220,t,.02);
  AU.rain.gain.setTargetAtTime(S.rain*.05,t,.5);AU.wet.gain.setTargetAtTime(.3,t,.5)}}
let last=0,acc=0;
function frame(ts){
 requestAnimationFrame(frame);
 if(!last)last=ts;const dt=Math.min(.05,(ts-last)/1000);last=ts;
 const t0=performance.now();renderer.info.reset();
 if(!S.paused){acc+=dt;let n=0;while(acc>=1/60&&n<4){stepOnce(1/60);acc-=1/60;n++}if(n===4)acc=0}
 const t1=performance.now();
 updateCamera(dt);updateEnv2(camT.x,camT.z,dt);syncAll(dt);
 const t2=performance.now();renderFrame();const t3=performance.now();
 if(PERF.frame%3===0)drawMini();hud(dt);
 pAvg('sim',t1-t0);pAvg('sync',t2-t1);pAvg('render',t3-t2);perfTick(Math.min(100,(ts-(frame.prev||ts))||16.7));frame.prev=ts}
function hud(dt){
 $('hpn').textContent=Math.max(0,Math.round(P.hp));$('hp').firstElementChild.style.width=clamp(P.hp,0,100)+'%';
 const c=P.car;$('vlab').style.display=c?'flex':'none';$('vh').style.display=c?'block':'none';if(c){$('vhn').textContent=Math.max(0,Math.round(c.hp));$('vh').firstElementChild.style.width=clamp(c.hp,0,100)+'%'}
 $('hv').firstElementChild.style.width=clamp((1-Math.max(0,P.fire)/.22)*100,0,100)+'%';$('cash').textContent='$'+S.cash;
 const w=Math.floor(S.wanted),st=$('st').children;for(let i=0;i<5;i++)st[i].className=i<w?('on'+(S.seenNow?' blink':'')):'';
 const zn=zoneName(P.x,P.y);if($('zn').textContent!==zn)$('zn').textContent=zn;
 const hh=Math.floor(S.hour),mm=Math.floor((S.hour%1)*60);
 $('clk').textContent=String(hh).padStart(2,'0')+':'+String(mm).padStart(2,'0')+' · '+(S.rain>.5?'RAIN':'CLEAR');
 if(S.msgs.length&&S.msgT<=0){const m=S.msgs.shift();$('tt').textContent=m.replace(/^Pidge:\s*/,'');S.msgT=5;$('talk').style.opacity=1}
 S.msgT-=dt;if(S.msgT<=-6&&!S.msgs.length)$('talk').style.opacity=0;
 if(S.toastT>0){S.toastT-=dt;if(S.toastT<=0)$('toast').style.opacity=0}}
function boot(){
 resize();buildWorld();initAtmos();initPost();initPerf();
 for(let i=0;i<20;i++)spawnCar('ai',150,800);
 for(let i=0;i<5;i++){const c=spawnCar('cop',400,900);if(c)c.mode='patrol'}
 for(let i=0;i<50;i++)spawnPed(60,700);
 const pk=findFree(2*BS+1,2*BS+6,[0]),pc=mkCar(pk.x,pk.y,1,'parked');pc.col='#f2c230';pc.taxi=true;pc.parked=true;pc.a=Math.PI/2;cars.push(pc);
 setStep(0);camT.x=P.x;camT.z=P.y}
addEventListener('resize',resize);
$('go').addEventListener('click',()=>{audioInit();$('start').hidden=true;S.paused=false;last=0;camYaw=0});
boot();requestAnimationFrame(frame);
window.claude?.hot?.snapshot?.(()=>({cash:S.cash,heat:S.heat}));
})();
</script>
