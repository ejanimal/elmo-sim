/* ======== performance: measure first, then adapt ========
   Press P to see the numbers. The game picks a quality level by itself (AUTO),
   or press O to choose AUTO / HIGH / MEDIUM / LOW yourself. */
const PERF={show:false,frame:0,ms:{sim:0,sync:0,render:0,total:0},fps:60,ftAvg:16.7,
 mode:'auto',level:2,pr:1,prCap:1.5,evalT:0,raiseT:0,pedFar:340,carFar:1300};
const QNAMES=['LOW','MEDIUM','HIGH'];
function pAvg(k,v){PERF.ms[k]=PERF.ms[k]*.92+v*.08}
// What each quality level turns on or off.
function applyLevel(lv,quiet){
 PERF.level=lv;const dev=Math.min(window.devicePixelRatio||1,2);
 PERF.prCap=lv===2?Math.min(dev,1.5):lv===1?Math.min(dev,1):.8;PERF.pr=PERF.prCap;
 renderer.setPixelRatio(PERF.pr);if(composer){composer.setPixelRatio(PERF.pr);sizePost()}
 QUALITY=lv>0?1:0;
 const wantShadow=lv>0,size=lv===2?2048:1024;
 if(sun.castShadow!==wantShadow)sun.castShadow=wantShadow;
 if(sun.shadow.mapSize.x!==size){sun.shadow.mapSize.set(size,size);if(sun.shadow.map){sun.shadow.map.dispose();sun.shadow.map=null}}
 if(bloom)bloom.enabled=lv===2;
 {const cc=lv>0?1:0;if(carMat.clearcoat!==cc){carMat.clearcoat=cc;carMat.needsUpdate=true}}   // the lacquer coat on car paint costs a second reflection: not on LOW
 for(const m of TREE_MESHES)m.castShadow=lv===2;
 for(const m of DETAIL_MESHES){if(lv===0)m.visible=false;m.castShadow=lv===2}            // the 3D window trim (render/buildings.js)
 if(lv===0)scene.environment=null;else envT=99;
 PERF.pedFar=lv===2?340:lv===1?260:200;PERF.carFar=lv===2?1300:lv===1?900:650;LIMITS.peds=lv===2?60:lv===1?45:30;
 if(!quiet)toast('GRAPHICS: '+(PERF.mode==='auto'?'AUTO · ':'')+QNAMES[lv],'#8d95a8')}
// mode: 'auto' (the game picks and keeps adjusting), or 'high' / 'medium' / 'low' held fixed. O and the T settings menu use this.
function setQuality(mode,quiet){PERF.mode=mode;applyLevel(mode==='auto'?PERF.level:mode==='high'?2:mode==='medium'?1:0,quiet)}
function toggleQuality(){const order=['auto','high','medium','low'];setQuality(order[(order.indexOf(PERF.mode)+1)%4])}
// Called once per frame with how long the frame took.
function perfTick(ft){
 PERF.frame++;PERF.ftAvg=PERF.ftAvg*.95+ft*.05;PERF.fps=1000/PERF.ftAvg;PERF.evalT+=ft/1000;PERF.raiseT+=ft/1000;
 // Shadows: HIGH redraws them every frame, MEDIUM every other frame.
 renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=PERF.level===2||PERF.frame%2===0;
 if(PERF.evalT>=1){PERF.evalT=0;
  // Dynamic resolution: slightly lower the pixel count when slow, raise it back when fast.
  let pr=PERF.pr;if(PERF.fps<50)pr-=.1;else if(PERF.fps>58)pr+=.05;pr=clamp(pr,PERF.prCap*.6,PERF.prCap);
  if(Math.abs(pr-PERF.pr)>.01){PERF.pr=pr;renderer.setPixelRatio(pr);if(composer){composer.setPixelRatio(pr);sizePost()}}
  // AUTO mode: step down a level if still slow at the lowest resolution, step up if very fast for a while.
  if(PERF.mode==='auto'&&!S.paused){
   if(PERF.fps<40&&PERF.pr<=PERF.prCap*.61&&PERF.level>0){applyLevel(PERF.level-1);PERF.raiseT=0}
   else if(PERF.fps>59&&PERF.raiseT>12&&PERF.level<2&&PERF.pr>=PERF.prCap){applyLevel(PERF.level+1);PERF.raiseT=0}}}
 if(PERF.show&&PERF.frame%10===0){const i=renderer.info.render;
  PERF.el.textContent='FPS '+PERF.fps.toFixed(0)+'  ('+PERF.ftAvg.toFixed(1)+' ms)\n'+
   'game logic  '+PERF.ms.sim.toFixed(1)+' ms\nupdate 3D   '+PERF.ms.sync.toFixed(1)+' ms\ndraw        '+PERF.ms.render.toFixed(1)+' ms\n'+
   'draw calls  '+i.calls+'\ntriangles   '+(i.triangles/1000).toFixed(0)+'k\n'+
   'quality     '+(PERF.mode==='auto'?'AUTO ':'')+QNAMES[PERF.level]+'  res '+(PERF.pr*100|0)+'%\npeople '+peds.length+'  cars '+cars.length}}
function togglePerf(){PERF.show=!PERF.show;PERF.el.hidden=!PERF.show}
// Shader warm-up: compile every material once at the start, so the first explosion or police light doesn't freeze the game.
function warmUp(){try{renderer.compile(scene,camera)}catch(e){}}
function initPerf(){PERF.el=$('perf');renderer.info.autoReset=false;
 const slow=(navigator.hardwareConcurrency||8)<=4||/Mobi|Android/i.test(navigator.userAgent);
 applyLevel(slow?1:2,true);warmUp()}
