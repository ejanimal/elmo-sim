/* ======== the game loop and start-up ======== */
let last=0,acc=0;
function frame(ts){
 requestAnimationFrame(frame);
 if(!last)last=ts;const dt=Math.min(.05,(ts-last)/1000);last=ts;
 const t0=performance.now();renderer.info.reset();
 if(S.slow>0)S.slow-=dt;                                                   // slow motion after a big crash (sim/cars.js)
 if(S.hitstop>0)S.hitstop-=dt;                                             // a punch landing: the game freezes for a few frames
 else if(!S.paused&&!S.shop&&!S.settings){acc+=dt*(S.slow>0?.3:1);let n=0;while(acc>=1/60&&n<4){stepOnce(1/60);acc-=1/60;n++}if(n===4)acc=0}
 const t1=performance.now();
 updateCamera(dt);updateEnv(camT.x,camT.z,dt);syncAll(dt);
 const t2=performance.now();renderFrame();const t3=performance.now();
 if(PERF.frame%3===0)drawMini();hud(dt);
 pAvg('sim',t1-t0);pAvg('sync',t2-t1);pAvg('render',t3-t2);perfTick(Math.min(100,(ts-(frame.prev||ts))||16.7));frame.prev=ts}
function boot(){
 resize();buildWorld();initAtmos();initPost();initPerf();
 for(let i=0;i<20;i++)spawnCar('ai',150,800);
 for(let i=0;i<5;i++){const c=spawnCar('cop',400,900);if(c)c.mode='patrol'}
 for(let i=0;i<50;i++)spawnPed(60,700);
 const pk=findFree(2*BS+1,2*BS+6,[0]),pc=mkCar(pk.x,pk.y,1,'parked');pc.col='#f2c230';pc.taxi=true;pc.parked=true;pc.a=Math.PI/2;cars.push(pc);
 for(let i=0;i<16;i++)spawnParked(30,800);
 setStep(0);camT.x=P.x;camT.z=P.y}
addEventListener('resize',resize);
$('go').addEventListener('click',()=>{audioInit();$('start').hidden=true;S.paused=false;last=0;camYaw=0});
boot();requestAnimationFrame(frame);
window.claude?.hot?.snapshot?.(()=>({cash:S.cash,heat:S.heat}));
