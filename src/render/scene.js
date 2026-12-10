/* ======== 3D: renderer, scene, camera, lights (sky and its colors: render/sky-post.js) ======== */
let renderer;
try{renderer=new THREE.WebGLRenderer({canvas:cv,antialias:true,powerPreference:'high-performance'})}catch(e){$('go').textContent='3D NOT AVAILABLE';throw e}
renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.5));
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(60,1.6,1,5200);
scene.background=new THREE.Color('#101420');scene.fog=new THREE.Fog('#101420',200,1400);
function onResize3(){renderer.setSize(VW,VH,false);camera.aspect=VW/VH;camera.updateProjectionMatrix();if(typeof sizePost==='function')sizePost()}
// 0 = full day, 1 = full night, based on how high the sun is
const NIGHT=h=>clamp(.5-Math.sin((h-6)/24*Math.PI*2)*1.6,0,1);

const hemi=new THREE.HemisphereLight('#bcd4ee','#3a3a40',.8);scene.add(hemi);
const sun=new THREE.DirectionalLight('#fff2d6',1);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);   // map size is then set by quality level (render/perf.js)
const sh=sun.shadow.camera;sh.left=-240;sh.right=240;sh.top=240;sh.bottom=-240;sh.near=100;sh.far=4200;sh.updateProjectionMatrix();sun.shadow.bias=-.0005;sun.shadow.normalBias=.6;
scene.add(sun);scene.add(sun.target);
const spots=[0,1].map(()=>{const s=new THREE.SpotLight('#fff3c8',0,320,.55,.6,1),t=new THREE.Object3D();s.target=t;scene.add(s);scene.add(t);return s});
const copL=[0,1].map(()=>{const l=new THREE.PointLight('#ff2030',0,110,2);scene.add(l);return l});
const selfL=new THREE.PointLight('#ffd9a0',0,130,2);scene.add(selfL);
