
/* ======== 3D: renderer, scene, lights, sky, ground ======== */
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
const sun=new THREE.DirectionalLight('#fff2d6',1);sun.castShadow=true;sun.shadow.mapSize.set(1536,1536);
const sh=sun.shadow.camera;sh.left=-250;sh.right=250;sh.top=250;sh.bottom=-250;sh.near=10;sh.far=1500;sh.updateProjectionMatrix();sun.shadow.bias=-.0008;
scene.add(sun);scene.add(sun.target);
const spots=[0,1].map(()=>{const s=new THREE.SpotLight('#fff3c8',0,320,.55,.6,1),t=new THREE.Object3D();s.target=t;scene.add(s);scene.add(t);return s});
const copL=[0,1].map(()=>{const l=new THREE.PointLight('#ff2030',0,110,2);scene.add(l);return l});
const selfL=new THREE.PointLight('#ffd9a0',0,130,2);scene.add(selfL);

// stars
const starGeo=new THREE.BufferGeometry();
{const a=new Float32Array(900);for(let i=0;i<300;i++){const u=Math.random()*6.283,v=Math.random()*.9+.05,r=3200;a[i*3]=Math.cos(u)*Math.cos(v)*r;a[i*3+1]=Math.sin(v)*r;a[i*3+2]=Math.sin(u)*Math.cos(v)*r}starGeo.setAttribute('position',new THREE.BufferAttribute(a,3))}
const starsMat=new THREE.PointsMaterial({color:'#ffffff',size:2,sizeAttenuation:false,transparent:true,opacity:0,fog:false,depthWrite:false});
const stars=new THREE.Points(starGeo,starsMat);stars.frustumCulled=false;scene.add(stars);

const cDay=new THREE.Color('#8ec0ea'),cDusk=new THREE.Color('#e0875a'),cNight=new THREE.Color('#070a18'),cGrey=new THREE.Color('#505664'),tmpC=new THREE.Color(),cSunLo=new THREE.Color('#ff9a58'),cSunHi=new THREE.Color('#fff4de'),cMoon=new THREE.Color('#7d90e0');
function updateEnv(px,pz){
 const n=NIGHT(S.hour),rain=S.rain,ang=(S.hour-6)/24*Math.PI*2,el=Math.sin(ang);
 if(el>0)tmpC.copy(cDusk).lerp(cDay,clamp(el*2.4,0,1));else tmpC.copy(cDusk).lerp(cNight,clamp(-el*4,0,1));
 tmpC.lerp(cGrey,rain*.45*(1-n*.6));
 scene.background.copy(tmpC);scene.fog.color.copy(tmpC);
 scene.fog.near=220-120*rain;scene.fog.far=1500-650*rain-250*n;
 hemi.intensity=.34+.6*(1-n)*(1-rain*.3);hemi.color.copy(tmpC).lerp(cDay,.4);
 let dx,dy,dz;
 if(el>0){dx=Math.cos(ang)*.9;dy=Math.max(.12,el);dz=.45;sun.color.copy(cSunLo).lerp(cSunHi,clamp(el*3,0,1));sun.intensity=(.2+1.0*clamp(el*2.5,0,1))*(1-rain*.5)}
 else{dx=-.5;dy=.55-el*.3;dz=.5;sun.color.copy(cMoon);sun.intensity=.3*(1-rain*.4)}
 sun.target.position.set(px,0,pz);sun.position.set(px+dx*500,dy*500,pz+dz*500);
 starsMat.opacity=clamp(n*1.2-rain,0,.9);stars.position.copy(camera.position);
 return n}

