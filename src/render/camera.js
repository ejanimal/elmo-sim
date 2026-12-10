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
