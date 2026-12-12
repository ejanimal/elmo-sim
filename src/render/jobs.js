/* ======== side jobs on screen: the job ring, the race start rings, the hidden packages (sim/jobs.js) ======== */
function beamRing(col,r,h){const g=new THREE.Group();
 g.add(new THREE.Mesh(new THREE.RingGeometry(r*.78,r,32).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:col,transparent:true,opacity:.9,side:THREE.DoubleSide,depthWrite:false})));
 const beam=new THREE.Mesh(new THREE.CylinderGeometry(r*.85,r*.85,h,24,1,true),new THREE.MeshBasicMaterial({color:col,transparent:true,opacity:.14,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,depthWrite:false}));
 beam.position.y=h/2;g.add(beam);g.visible=false;scene.add(g);return g}
const jobRing=beamRing('#ffb62e',26,160);
// race starts: a checkered square on the road and a tall checkered banner pole
const checkerMat=(()=>{const c=cvs(64,64),g=c.getContext('2d');for(let y=0;y<8;y++)for(let x=0;x<8;x++){g.fillStyle=(x+y)&1?'#111':'#f2f2f2';g.fillRect(x*8,y*8,8,8)}
 const t=new THREE.CanvasTexture(c);t.magFilter=THREE.NearestFilter;return new THREE.MeshBasicMaterial({map:t,transparent:true,opacity:.85,depthWrite:false})})();
const raceStarts=RACES.map(R=>{const g=new THREE.Group(),p=R.route[0];
 g.add(new THREE.Mesh(new THREE.PlaneGeometry(40,40).rotateX(-Math.PI/2),checkerMat));
 const flag=new THREE.Mesh(new THREE.PlaneGeometry(18,10),checkerMat);flag.position.set(0,52,0);g.add(flag);g.userData.flag=flag;
 const pole=new THREE.Mesh(new THREE.CylinderGeometry(.6,.6,56,6),new THREE.MeshStandardMaterial({color:'#ccc',metalness:.6,roughness:.4}));pole.position.set(-9,28,0);g.add(pole);
 g.position.set(p.x,.35,p.y);scene.add(g);return g});
// hidden packages: a taped cardboard box with a faint glow, turning slowly; only the ones near you are drawn
const pkgMesh=new THREE.InstancedMesh(merge([colBox(4,3,4,0,1.5,0,'#a07a4a'),colBox(4.1,.5,1,0,3,0,'#d8c088'),colBox(1,.5,4.1,0,3,0,'#d8c088')]),new THREE.MeshStandardMaterial({vertexColors:true,roughness:.85}),PACKAGES.length);
pkgMesh.frustumCulled=false;scene.add(pkgMesh);
const pkgGlow=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex,color:'#ffcf6a',blending:THREE.AdditiveBlending,transparent:true,depthWrite:false,opacity:.55}));pkgGlow.scale.setScalar(26);scene.add(pkgGlow);
const pkgDummy=new THREE.Object3D();
function syncJobs(){
 const J=S.job,t=J&&J.target;jobRing.visible=!!t&&!P.inside;
 if(t){jobRing.position.set(t.x,groundY(t.x,t.y)+.5,t.y);const k=1+Math.sin(S.time*5)*.08;jobRing.scale.set(k,1,k)}
 raceStarts.forEach(g=>{g.visible=!J&&!P.inside;g.userData.flag.rotation.y=Math.sin(S.time*1.3)*.5});
 let n=0,nearest=null,nd=1e9;const o=here();
 PACKAGES.forEach((k,i)=>{if(S.found.includes(i))return;const d=Math.hypot(k.x-o.x,k.y-o.y);if(d>500)return;
  pkgDummy.position.set(k.x,groundY(k.x,k.y),k.y);pkgDummy.rotation.y=S.time*.8+i;pkgDummy.updateMatrix();pkgMesh.setMatrixAt(n++,pkgDummy.matrix);
  if(d<nd){nd=d;nearest=k}});
 pkgMesh.count=n;pkgMesh.instanceMatrix.needsUpdate=true;
 pkgGlow.visible=!!nearest;if(nearest)pkgGlow.position.set(nearest.x,groundY(nearest.x,nearest.y)+3,nearest.y)}
// The courier depot and the spray shop: a lit sign on the wall over each, and their rings on the pavement.
// Same frame as the doors: the group's +x points from the pavement spot to the wall behind it.
function wallSign(text,sub,col,bg,w){const c=cvs(256,96),g=c.getContext('2d');g.fillStyle=bg;g.fillRect(0,0,256,96);g.strokeStyle=col;g.lineWidth=5;g.strokeRect(5,5,246,86);
 g.fillStyle=col;g.font='bold 42px Impact, Arial Narrow, sans-serif';g.textAlign='center';g.fillText(text,128,54);g.font='15px monospace';g.fillText(sub,128,80);
 const m=new THREE.Mesh(new THREE.PlaneGeometry(w,w*.375),new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(c),toneMapped:false}));m.rotation.y=-Math.PI/2;return m}
function placeOnFront(g,spot){g.position.set(spot.x,groundY(spot.x,spot.y),spot.y);g.rotation.y=-spot.a+Math.PI;scene.add(g);return g}
const depotG=placeOnFront(new THREE.Group(),DEPOT),depotRing=beamRing('#5ab0ff',12,40);
{const s=wallSign('SWIFT COURIER','PARCELS · ANYWHERE · FAST','#5ab0ff','#08121e',26);s.position.set(15.4,24,0);depotG.add(s)}
// the spray shop: a roll-up garage door in the wall, striped, and a paint bay ring
const sprayG=placeOnFront(new THREE.Group(),SPRAY),sprayRing=beamRing('#ff5ad1',24,30);
{const s=wallSign('SPRAY SHOP','FIX · PAINT · NO QUESTIONS  $'+SPRAY_COST,'#ff5ad1','#16081a',30);s.position.set(15.4,30,0);sprayG.add(s);
 const c=cvs(64,128),g=c.getContext('2d');g.fillStyle='#8a8f96';g.fillRect(0,0,64,128);for(let y=0;y<128;y+=8){g.fillStyle='#6a6f76';g.fillRect(0,y,64,2);g.fillStyle='#a8adb4';g.fillRect(0,y+2,64,1)}
 const door=new THREE.Mesh(new THREE.BoxGeometry(.6,22,26),new THREE.MeshStandardMaterial({map:new THREE.CanvasTexture(c),roughness:.6,metalness:.5}));door.position.set(15.6,11,0);sprayG.add(door);
 const frame=new THREE.MeshStandardMaterial({color:'#e8c020',roughness:.6});
 for(const z of [-14,14]){const p=new THREE.Mesh(new THREE.BoxGeometry(1.4,23,1.6),frame);p.position.set(15.2,11.5,z);sprayG.add(p)}
 const top=new THREE.Mesh(new THREE.BoxGeometry(1.6,1.6,29.6),frame);top.position.set(15.2,23.2,0);sprayG.add(top)}
function syncSpots(){
 const free=!S.job&&!P.inside&&S.wanted<1;depotRing.visible=free;
 if(free){depotRing.position.set(DEPOT.x,groundY(DEPOT.x,DEPOT.y)+.5,DEPOT.y);const k=1+Math.sin(S.time*4)*.07;depotRing.scale.set(k,1,k)}
 sprayRing.visible=!!P.car;
 if(P.car){sprayRing.position.set(SPRAY.x,groundY(SPRAY.x,SPRAY.y)+.5,SPRAY.y);const k=sprayNear()?1.1:1+Math.sin(S.time*3)*.05;sprayRing.scale.set(k,1,k)}}
