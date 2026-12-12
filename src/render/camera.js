/* ======== chase camera, right-drag orbit, mouse aim ======== */
let camYaw=0,camPitch=.2,camZoom=1,drag=false,lastDrag=-9;
const camT={x:P.x,z:P.y},ray=new THREE.Raycaster(),ndc=new THREE.Vector2(),aimPlane=new THREE.Plane(new THREE.Vector3(0,1,0),-7),aimHit=new THREE.Vector3();
cv.addEventListener('contextmenu',e=>e.preventDefault());
cv.addEventListener('mousedown',e=>{if(e.button===2){drag=true;mouse.down=false}});
addEventListener('mouseup',e=>{if(e.button===2){drag=false;lastDrag=S.time}});
addEventListener('mousemove',e=>{if(drag){camYaw+=e.movementX*.005;camPitch=clamp(camPitch+e.movementY*.004,.04,1.2);lastDrag=S.time}});
cv.addEventListener('wheel',e=>{camZoom=clamp(camZoom*(1+Math.sign(e.deltaY)*.08),.55,1.9);e.preventDefault()},{passive:false});

function updateAim(){
 ndc.set((mouse.x/VW)*2-1,-(mouse.y/VH)*2+1);ray.setFromCamera(ndc,camera);
 if(ray.ray.intersectPlane(aimPlane,aimHit)){aimX=aimHit.x;aimZ=aimHit.z}
 const h=here();aimAtBody();aimA=Math.atan2(aimZ-h.y,aimX-h.x)}
// When the mouse is over a person, aim at that exact spot on them (aimH: its height above the ground), so you
// pick the head, chest, an arm or the legs. Standing bodies are upright cylinders; bodies on the ground are flat
// strips from the feet the way they fell (see bodyHit in sim/weapons.js).
function aimAtBody(){
 aimH=-1;if(P.car||P.inside)return;let best=1e9;const o=ray.ray.origin,d=ray.ray.direction;
 const test=p=>{if(Math.abs(p.x-P.x)>450||Math.abs(p.y-P.y)>450)return;const gy=groundY(p.x,p.y);
  if(lying(p)){if(d.y>-1e-3)return;const t=(gy+1.5-o.y)/d.y;if(t<=0||t>=best)return;
   const hx=o.x+d.x*t,hz=o.z+d.z*t,la=p.hitA===undefined?p.a+Math.PI:p.hitA,ex=Math.cos(la),ey=Math.sin(la);
   const along=clamp((hx-p.x)*ex+(hz-p.y)*ey,0,12.5),qx=hx-p.x-ex*along,qz=hz-p.y-ey*along;
   if(qx*qx+qz*qz<9){best=t;aimX=hx;aimZ=hz;aimH=1.5}return}
  const fx=o.x-p.x,fz=o.z-p.y,qa=d.x*d.x+d.z*d.z,qb=2*(fx*d.x+fz*d.z),qc=fx*fx+fz*fz-2.8*2.8,disc=qb*qb-4*qa*qc;if(disc<0||qa<1e-6)return;
  const t=(-qb-Math.sqrt(disc))/(2*qa);if(t<=0||t>=best)return;const h=o.y+d.y*t-gy;if(h<0||h>13)return;
  best=t;aimX=o.x+d.x*t;aimZ=o.z+d.z*t;aimH=h};
 for(const p of peds)test(p);for(const c of copsOnFoot)test(c)}
function updateCamera(dt){
 if(P.inside)return roomCamera(dt);
 if(camRoom){camRoom=null;camT.x=P.x;camT.z=P.y;camYaw=P.a}   // just walked out: face the street
 const car=P.car,tx=car?car.x:P.x,tz=car?car.y:P.y,h=(car?8:11)+(P.wade&&!car?Math.max(groundY(tx,tz),SEA_LEVEL-1):groundY(tx,tz));   // in the sea: from the surface, not the sea floor
 if(S.paused)camYaw+=dt*.12;
 if(keys.q)camYaw-=dt*1.8;if(keys.c)camYaw+=dt*1.8;
 if(car&&car.v>35&&!drag&&S.time-lastDrag>2)camYaw+=angDiff(camYaw,car.a)*Math.min(1,dt*2.2);
 const sp=car?clamp(car.v/260,0,1):0,k=Math.min(1,dt*9);camT.x+=(tx-camT.x)*k;camT.z+=(tz-camT.z)*k;
 const dist0=(car?58+sp*26:34)*camZoom;let d=dist0;
 for(let i=0;i<8;i++){const cx=camT.x-Math.cos(camYaw)*d*Math.cos(camPitch),cz=camT.z-Math.sin(camYaw)*d*Math.cos(camPitch);if(!solidAt(cx,cz)||seaAt(cx,cz)||d<22)break;d-=dist0*.12}
 const sx=(Math.random()-.5)*S.shake*.35,sy=(Math.random()-.5)*S.shake*.35;
 camera.position.set(camT.x-Math.cos(camYaw)*d*Math.cos(camPitch)+sx,h+Math.sin(camPitch)*d+sy,camT.z-Math.sin(camYaw)*d*Math.cos(camPitch));
 camera.lookAt(camT.x+Math.cos(camYaw)*(car?14:6),h+(car?3:2.5),camT.z+Math.sin(camYaw)*(car?14:6));
 const fov=58+sp*14;if(Math.abs(camera.fov-fov)>.05){camera.fov+=(fov-camera.fov)*Math.min(1,dt*3);camera.updateProjectionMatrix()}}
// Indoors: the same chase camera, kept inside the room's walls and under its ceiling.
let camRoom=null;
function roomCamera(dt){const R=P.inside;
 if(camRoom!==R){camRoom=R;camT.x=P.ix;camT.z=P.iy;camYaw=-Math.PI/2}      // just walked in: face into the room
 if(keys.q)camYaw-=dt*1.8;if(keys.c)camYaw+=dt*1.8;
 const k=Math.min(1,dt*9);camT.x+=(P.ix-camT.x)*k;camT.z+=(P.iy-camT.z)*k;
 const pitch=Math.min(camPitch,.5),inside=(x,z)=>x>R.ox+3&&x<R.ox+R.w-3&&z>R.oy+3&&z<R.oy+R.d-3;
 let d=34*camZoom;while(d>8&&!inside(camT.x-Math.cos(camYaw)*d*Math.cos(pitch),camT.z-Math.sin(camYaw)*d*Math.cos(pitch)))d-=2;
 camera.position.set(camT.x-Math.cos(camYaw)*d*Math.cos(pitch),Math.min(ROOM_H-3,11+Math.sin(pitch)*d),camT.z-Math.sin(camYaw)*d*Math.cos(pitch));
 camera.lookAt(camT.x+Math.cos(camYaw)*6,12,camT.z+Math.sin(camYaw)*6);
 if(Math.abs(camera.fov-62)>.05){camera.fov=62;camera.updateProjectionMatrix()}}
