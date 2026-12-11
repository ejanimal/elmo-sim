/* ======== keeping the 3D models in step with the simulation ======== */
const carMesh=new Map(),pedMesh=new Map(),footMesh=new Map();
let plyr=null,plyrOutfit=-1,pidge=null,flip=0;
function syncCars(dt,n){
 const seen=new Set(),cops=[];flip+=dt*6;const ph=Math.floor(flip)%2===0;
 barR.color.set(ph?'#ff2030':'#3a0a10');barB.color.set(ph?'#101840':'#3050ff');
 for(const c of cars){seen.add(c.id);let m=carMesh.get(c.id);if(!m){m=buildCar(c);scene.add(m);carMesh.set(c.id,m)}
  m.visible=c===P.car||Math.abs(c.x-camera.position.x)+Math.abs(c.y-camera.position.z)<PERF.carFar;
  m.position.set(c.x,groundY(c.x,c.y),c.y);m.rotation.y=-c.a;const u=m.userData;
  if(c.wreck&&!u.wrecked){u.wrecked=true;u.body.material=wreckMat;u.hl.visible=false;u.tl.visible=false;u.cone.visible=false}
  if(!c.wreck){const br=c.v<8||(c===P.car&&(keys.s||keys.ArrowDown||keys[' ']));u.tl.material=br?tailOn:tailOff;if(u.s1){u.s1.visible=ph;u.s2.visible=!ph}}
  else if(u.s1){u.s1.visible=false;u.s2.visible=false}
  if(c.kind==='cop'&&!c.wreck)cops.push(c)}
 for(const [id,m] of carMesh)if(!seen.has(id)){scene.remove(m);carMesh.delete(id)}
 coneM.opacity=clamp(n*.7+S.rain*.15,0,.75);
 cops.sort((a,b)=>dist(a,P)-dist(b,P));
 for(let i=0;i<2;i++){const l=copL[i],c=cops[i];if(c&&S.wanted>0&&dist(c,P)<500){l.position.set(c.x,18,c.y);l.color.set(ph?(i?'#3050ff':'#ff2030'):(i?'#ff2030':'#3050ff'));l.intensity=1.3+NIGHT(S.hour)*1.2}else l.intensity=0}
 const pc=P.car;
 for(let i=0;i<2;i++){const s=spots[i];if(pc&&!pc.wreck){const fx=Math.cos(pc.a),fz=Math.sin(pc.a),side=i?4:-4;
  s.position.set(pc.x+fx*14-fz*side,5,pc.y+fz*14+fx*side);s.target.position.set(pc.x+fx*80-fz*side,0,pc.y+fz*80+fx*side);s.intensity=n*2.2+S.rain*.4}else s.intensity=0}
}
function syncPeds(dt){
 const seen=new Set();
 for(const p of peds){seen.add(p.id);let m=pedMesh.get(p.id);if(!m){const l=pedLook(p.id);m=buildPerson(l.a,l.sk,l.b,l.h);scene.add(m);pedMesh.set(p.id,m)}
  const dc=Math.hypot(p.x-camera.position.x,p.y-camera.position.z);m.visible=dc<PERF.pedFar;
  if(!m.visible){m.userData.lx=null;continue}
  m.rotation.y=-p.a;const u=m.userData;u.lodT=(u.lodT||0)+dt;
  if(dc<150||u.lodT>.1){animPerson(m,p.x,p.y,u.lodT,p.state);u.lodT=0}else{m.position.x=p.x;m.position.z=p.y}}
 for(const [id,m] of pedMesh)if(!seen.has(id)){scene.remove(m);pedMesh.delete(id)}
 const sf=new Set();
 for(const o of copsOnFoot){sf.add(o);let m=footMesh.get(o);if(!m){m=buildPerson(COPS[footMesh.size%COPS.length],SKIN[(footMesh.size*3+1)%SKIN.length],1);scene.add(m);footMesh.set(o,m)}
  m.rotation.y=-o.a;animPerson(m,o.x,o.y,dt,o.hp<=0?'dead':o.stun>0?'down':'walk')}
 for(const [o,m] of footMesh)if(!sf.has(o)){scene.remove(m);footMesh.delete(o)}
 // Rook uses the people-v2 model (render/person-v2.js); the jacket's plaid takes the outfit colour (T key)
 if(!plyr||plyrOutfit!==P.outfit){
  if(plyr){scene.remove(plyr);disposePerson2(plyr)}
  plyr=buildPerson2(ROOK2,[shade(OUTFITS[P.outfit%OUTFITS.length],1.35),'#14100e','#c9a24a']);addGun(plyr);
  if(!pidge)pidge=buildPidge();plyr.userData.B.chest.add(pidge);pidge.position.set(-.15,1.75,-1.45);pidge.scale.setScalar(.62);
  scene.add(plyr);plyrOutfit=P.outfit}
 plyr.visible=!P.car;animRook(dt);
 pidge.position.y=1.75+(S.msgT>0?Math.abs(Math.sin(S.time*14))*.25:0)}

// Rook: ground speed picks standing, walking or running; he looks where the player aims
const rookLook=new THREE.Vector3();
function animRook(dt){const u=plyr.userData;
 let v=0;if(u.lx!==null&&dt>0)v=Math.hypot(P.x-u.lx,P.y-u.lz)/dt;u.lx=P.x;u.lz=P.y;if(v>160)v=0;   // ignore respawn and car-exit jumps
 u.vs=(u.vs||0)+(v-(u.vs||0))*Math.min(1,dt*8);
 const mode=P.hp<=0?'fall':u.vs>30?'run':u.vs>2?'walk':'idle';
 plyr.position.set(P.x,groundY(P.x,P.y),P.y);plyr.rotation.y=-P.a;plyr.updateMatrixWorld();
 rookLook.set(aimX,groundY(aimX,aimZ)+10,aimZ);
 animPerson2(plyr,dt,mode,rookLook,u.vs,(mouse.down||keys.j)&&!P.car)}

/* ---------- particles, bolts, stains, rain ---------- */
const NP=400,pGeo=new THREE.BufferGeometry(),pPos=new Float32Array(NP*3),pCol=new Float32Array(NP*3),colCache={};
pGeo.setAttribute('position',new THREE.BufferAttribute(pPos,3));pGeo.setAttribute('color',new THREE.BufferAttribute(pCol,3));
const pPts=new THREE.Points(pGeo,new THREE.PointsMaterial({size:4,map:glowTex,vertexColors:true,transparent:true,opacity:.85,depthWrite:false}));pPts.frustumCulled=false;scene.add(pPts);
function syncParts(){const n=Math.min(NP,parts.length);
 for(let i=0;i<n;i++){const p=parts[i],k=1-p.life/p.max,c=colCache[p.col]||(colCache[p.col]=new THREE.Color(p.col));pPos[i*3]=p.x;pPos[i*3+1]=3+k*(p.g?24:7);pPos[i*3+2]=p.y;pCol[i*3]=c.r;pCol[i*3+1]=c.g;pCol[i*3+2]=c.b}
 pGeo.setDrawRange(0,n);pGeo.attributes.position.needsUpdate=true;pGeo.attributes.color.needsUpdate=true}
const NB=24,bGeo=new THREE.BufferGeometry(),bPos=new Float32Array(NB*6);bGeo.setAttribute('position',new THREE.BufferAttribute(bPos,3));
const bPts=new THREE.Points(bGeo,new THREE.PointsMaterial({map:glowTex,color:'#8fe8ff',size:13,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}));bPts.frustumCulled=false;scene.add(bPts);
function syncBolts(){const n=Math.min(NB,bolts.length);for(let i=0;i<n;i++){const b=bolts[i];bPos.set([b.x,8,b.y,b.x-b.vx*.012,8,b.y-b.vy*.012],i*6)}bGeo.setDrawRange(0,n*2);bGeo.attributes.position.needsUpdate=true}
const decMesh=[];
for(let i=0;i<40;i++){const m=new THREE.Mesh(new THREE.CircleGeometry(1,14).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:'#2a0c10',transparent:true,opacity:.6,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2}));m.position.y=.25;m.visible=false;scene.add(m);decMesh.push(m)}
function syncDecals(){for(let i=0;i<decMesh.length;i++){const m=decMesh[i],d=decals[decals.length-1-i];if(d){m.visible=true;m.position.x=d.x;m.position.z=d.y;m.position.y=groundY(d.x,d.y)+.25;m.scale.setScalar(d.r);m.material.opacity=clamp(d.t/30,0,.6)}else m.visible=false}}
const NR=1400,rGeo=new THREE.BufferGeometry(),rPos=new Float32Array(NR*6),rOff=new Float32Array(NR*3),rMat=new THREE.LineBasicMaterial({color:'#aac4ff',transparent:true,opacity:0});
for(let i=0;i<NR;i++){rOff[i*3]=(Math.random()-.5)*360;rOff[i*3+1]=Math.random()*170;rOff[i*3+2]=(Math.random()-.5)*360}
rGeo.setAttribute('position',new THREE.BufferAttribute(rPos,3));
const rainLines=new THREE.LineSegments(rGeo,rMat);rainLines.frustumCulled=false;scene.add(rainLines);
function syncRain(dt){rMat.opacity=S.rain*.45;rainLines.visible=S.rain>.05;if(!rainLines.visible)return;
 const cx=camera.position.x,cz=camera.position.z;
 for(let i=0;i<NR;i++){let y=rOff[i*3+1]-dt*380;if(y<0)y+=170;rOff[i*3+1]=y;const x=cx+rOff[i*3],z=cz+rOff[i*3+2];rPos[i*6]=x;rPos[i*6+1]=y;rPos[i*6+2]=z;rPos[i*6+3]=x+1.5;rPos[i*6+4]=y+9;rPos[i*6+5]=z+.5}
 rGeo.attributes.position.needsUpdate=true}

/* ---------- mission marker, aim ring, speech bubbles ---------- */
const marker=new THREE.Group();
marker.add(new THREE.Mesh(new THREE.RingGeometry(20,26,32).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:'#35e0c2',transparent:true,opacity:.9,side:THREE.DoubleSide,depthWrite:false})));
{const beam=new THREE.Mesh(new THREE.CylinderGeometry(22,22,220,24,1,true),new THREE.MeshBasicMaterial({color:'#35e0c2',transparent:true,opacity:.16,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,depthWrite:false}));beam.position.y=110;marker.add(beam)}
marker.visible=false;scene.add(marker);
const aimRing=new THREE.Mesh(new THREE.RingGeometry(3.6,5,20).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:'#8fe8ff',transparent:true,opacity:.8,depthWrite:false}));aimRing.visible=false;scene.add(aimRing);
function syncMarker(){const t=story.target;marker.visible=!!t;if(t){marker.position.set(t.x,.5,t.y);const s=1+Math.sin(S.time*5)*.1;marker.scale.set(s,1,s)}}
const labs=[],tv=new THREE.Vector3();
for(let i=0;i<6;i++){const d=document.createElement('div');d.className='lab3';d.hidden=true;$('app').appendChild(d);labs.push(d)}
function syncLabels(){let k=0;const list=peds.filter(p=>p.says&&p.state!=='dead'&&dist(p,P)<260).sort((a,b)=>dist(a,P)-dist(b,P));
 for(const p of list){if(k>=labs.length)break;tv.set(p.x,17,p.y).project(camera);if(tv.z>1||Math.abs(tv.x)>1.1||Math.abs(tv.y)>1.1)continue;const d=labs[k++];d.hidden=false;d.textContent=p.says;d.style.left=((tv.x*.5+.5)*VW)+'px';d.style.top=((-tv.y*.5+.5)*VH)+'px'}
 for(;k<labs.length;k++)labs[k].hidden=true}
function syncAll(dt){
 const n=NIGHT(S.hour);syncCars(dt,n);syncPeds(dt);syncParts();syncBolts();syncDecals();syncRain(dt);syncMarker();if(PERF.frame%2===0)syncLabels();
 selfL.position.set(P.x,16,P.y);selfL.intensity=(P.car?0:n*.9)+(P.fire>.1?1.6:0);
 aimRing.visible=!P.car&&!S.paused;aimRing.position.set(aimX,groundY(aimX,aimZ)+.4,aimZ);
 updateCity(dt,n)}
