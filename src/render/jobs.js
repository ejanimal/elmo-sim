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
