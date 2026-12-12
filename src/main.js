/* ======== the game loop and start-up ======== */
let last=0,acc=0;
function frame(ts){
 requestAnimationFrame(frame);
 if(!last)last=ts;const dt=Math.min(.05,(ts-last)/1000);last=ts;
 const t0=performance.now();renderer.info.reset();
 if(S.slow>0)S.slow-=dt;                                                   // slow motion after a big crash (sim/cars.js)
 if(S.hitstop>0)S.hitstop-=dt;                                             // a punch landing: the game freezes for a few frames
 else if(!S.paused&&!S.shop&&!S.settings&&!S.inv){
  // what the simulation needs from the camera and the mouse, then the keys that belong to the screen, not the game
  P.view=camYaw;updateAim();screenKeys();
  acc+=dt*(S.slow>0?.3:1);let n=0;while(acc>=1/60&&n<4){stepOnce(1/60);acc-=1/60;n++}if(n===4)acc=0}
 const t1=performance.now();
 updateCamera(dt);updateEnv(camT.x,camT.z,dt);syncAll(dt);
 const t2=performance.now();renderFrame();const t3=performance.now();
 if(PERF.frame%3===0)drawMini();hud(dt);
 pAvg('sim',t1-t0);pAvg('sync',t2-t1);pAvg('render',t3-t2);perfTick(Math.min(100,(ts-(frame.prev||ts))||16.7));frame.prev=ts}
function boot(){
 resize();buildWorld();initAtmos();initPost();initPerf();
 populateWorld();
 setStep(0);camT.x=P.x;camT.z=P.y}
addEventListener('resize',resize);
$('go').addEventListener('click',()=>{audioInit();$('start').hidden=true;S.paused=false;last=0;camYaw=0});
boot();requestAnimationFrame(frame);
window.claude?.hot?.snapshot?.(()=>({cash:S.cash,heat:S.heat}));
