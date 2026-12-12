/* ======== the player: walking, driving, and the action keys ======== */
function updatePlayer(dt){
 if(P.hurtT>0)P.hurtT-=dt;                 // the flinch after a hit (render/sync.js)
 if(P.hp<=0){gameOver('DEAD');return}
 updateGun(dt);S.hint='';
 if(P.downT>0){P.downT-=dt;P.trig=false;for(const k in pressed)delete pressed[k];return}   // tackled: on the ground, nothing works
 if(P.inside)updateInside(dt);
 else if(P.car){const c=P.car;
  if(c.wreck){exitCar(true);return}
  playerDrive(c,dt);P.x=c.x;P.y=c.y;P.a=c.a;
  if(c.burn>0){c.burn-=dt;if(c.burn<=0)explode(c)}
 }else{
  const sp=footSpeed(keys.Shift),fx=Math.cos(P.view),fz=Math.sin(P.view);let ix=0,iz=0;
  if(keys.w||keys.ArrowUp){ix+=fx;iz+=fz}if(keys.s||keys.ArrowDown){ix-=fx;iz-=fz}
  if(keys.d||keys.ArrowRight){ix-=fz;iz+=fx}if(keys.a||keys.ArrowLeft){ix+=fz;iz-=fx}
  const l=Math.hypot(ix,iz)||1;ix=ix/l*sp;iz=iz/l*sp;
  const nx=P.x+ix*dt;if(!footBlocked(nx,P.y,5))P.x=nx;const ny=P.y+iz*dt;if(!footBlocked(P.x,ny,5))P.y=ny;   // the sea is open on foot (sim/beach.js)
  const aiming=mouse.down||keys.j;
  if(aiming)P.a=aimA;else if(ix||iz){const ta=Math.atan2(iz,ix);P.a+=angDiff(P.a,ta)*Math.min(1,dt*14)}
 }
 updateSwim();
 if((mouse.down||keys.j)&&!P.inside&&!P.swim)shoot();else P.trig=false;     // no shooting indoors (pointing a gun is how you rob a till)
 const door=walkInDoor();if(door)enterRoom(door);                          // walk up to a door and you are inside
 else if(doorNear())S.hint=doorNear().name;
 if(pressed.e&&!P.inside&&!P.swim){let best=null,bd=46;for(const c of cars){const d=dist(c,P);if(d<bd&&!c.wreck&&c.hp>0){bd=d;best=c}}
  if(P.car)exitCar();else if(best)enterCar(best)}
 if(pressed.h&&P.car&&P.car.taxi){P.duty=!P.duty;toast(P.duty?'TAXI DUTY · FARES WILL WAVE YOU DOWN':'OFF DUTY','#ffb62e');if(!P.duty&&S.job&&S.job.kind==='taxi'&&S.job.stage==='pickup')S.job=null}
 if(pressed.r)startReload();
 for(const id of GUN_IDS)if(pressed[GUNS[id].key])selectGun(id);          // 1 fists, 2 stun blaster, 3-6 guns you own
 if(pressed.b&&nearShop()){S.shop=true;keys.j=false;mouse.down=false}     // the gun shop menu (ui/shop.js); the game waits
 if(pressed.y){S.weather=S.weather==='clear'?'rain':'clear';S.wt=rnd(90,160)}
 if(pressed.z){S.inv=true;keys.j=false;mouse.down=false}                    // the inventory (ui/inventory.js); the game waits
 if(pressed.t){S.settings=true;keys.j=false;mouse.down=false}               // the settings menu (ui/settings.js); the game waits
 if(pressed.g&&!P.car){P.outfit=(P.outfit+1)%OUTFITS.length;toast('NEW JACKET','#8fb4ff')}
 if(pressed.m){AU.muted=!AU.muted;toast(AU.muted?'SOUND OFF':'SOUND ON','#8d95a8')}
 for(const k in pressed)delete pressed[k]}
