/* ======== STEP 1: atmosphere extras ========
   1) Cheap ambient occlusion: walls get darker where they meet the ground.
   2) Contact shadows: a soft dark patch under every car and person.
   3) A distant skyline so the horizon looks like more city, not empty fog. */

// (1) Teach a material to darken itself near the ground. We add two lines to Three.js's own shader:
//     the vertex shader remembers how high each point is, the fragment shader darkens low points.
function addGroundAO(mat,strength,height){
 mat.onBeforeCompile=sh=>{
  sh.vertexShader='varying float vWY;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vWY=(modelMatrix*vec4(transformed,1.)).y;');
  sh.fragmentShader='varying float vWY;\n'+sh.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\n diffuseColor.rgb*=mix('+(1-strength).toFixed(2)+',1.,smoothstep(0.,'+height.toFixed(1)+',vWY));')};
 mat.needsUpdate=true}

// (2) One soft round shadow texture, reused for everything.
const blobTex=(()=>{const c=cvs(64,64),g=c.getContext('2d'),gr=g.createRadialGradient(32,32,2,32,32,31);
 gr.addColorStop(0,'rgba(0,0,0,.85)');gr.addColorStop(.55,'rgba(0,0,0,.45)');gr.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=gr;g.fillRect(0,0,64,64);return new THREE.CanvasTexture(c)})();
const blobM=new THREE.MeshBasicMaterial({map:blobTex,transparent:true,opacity:.55,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4});
const blobCar=new THREE.PlaneGeometry(40,19).rotateX(-Math.PI/2),blobPed=new THREE.PlaneGeometry(7,7).rotateX(-Math.PI/2);

// (3) Silhouettes of far-away buildings in a ring around the map. The fog turns them into hazy shapes.
function buildSkyline(){const acc=new Acc(false,true),r=rng(808),WT=W*T,HT=H*T,cx=WT/2,cz=HT/2;
 for(let i=0;i<520;i++){const a=r()*Math.PI*2,d=WT*.6+r()*1500,x=cx+Math.cos(a)*d,z=cz+Math.sin(a)*d;
  if(x>-150&&x<WT+150&&z>-150&&z<HT+150)continue;
  if(z>HT-500)continue;                         // south of the city is the open sea (render/beach.js)
  const w=60+r()*150,dd=60+r()*150,h=110+r()*(r()<.15?850:380);acc.box(x-w/2,-12,z-dd/2,x+w/2,h,z+dd/2,r()<.5?'#6a6e76':'#7a7770')}
 const m=acc.mesh(new THREE.MeshLambertMaterial({vertexColors:true}));m.castShadow=false;m.receiveShadow=false}

function initAtmos(){
 FMAT.forEach(m=>addGroundAO(m,.5,12));addGroundAO(shopMat,.35,10);addGroundAO(trimMat,.3,10);
 buildSkyline()}
