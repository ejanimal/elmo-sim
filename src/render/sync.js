/* ======== keeping the 3D models in step with the simulation ======== */
const carMesh=new Map(),pedMesh=new Map(),footMesh=new Map();
let plyr=null,plyrOutfit=-1,pidge=null,flip=0;
function syncCars(dt,n){
 const seen=new Set(),cops=[];flip+=dt*6;const ph=Math.floor(flip)%2===0;
 barR.color.set(ph?'#ff2030':'#3a0a10');barB.color.set(ph?'#101840':'#3050ff');
 for(const c of cars){seen.add(c.id);let m=carMesh.get(c.id);if(!m){m=buildCar(c);scene.add(m);carMesh.set(c.id,m)}
  m.visible=c===P.car||Math.abs(c.x-camera.position.x)+Math.abs(c.y-camera.position.z)<PERF.carFar;
  m.position.set(c.x,groundY(c.x,c.y),c.y);m.rotation.y=-c.a;const u=m.userData;
  // body roll in turns and pitch under throttle/brakes (the sim gives yaw rate c.yr and acceleration c.acc)
  m.rotation.order='YXZ';
  const mine=c===P.car,rollTo=mine?clamp(-(c.yr||0)*(c.v||0)*.0004,-.07,.07):0,pitchTo=mine?clamp((c.acc||0)*.00012,-.06,.035):0;
  u.roll=(u.roll||0)+(rollTo-(u.roll||0))*Math.min(1,dt*6);u.pitch=(u.pitch||0)+(pitchTo-(u.pitch||0))*Math.min(1,dt*5);
  m.rotation.x=u.roll;m.rotation.z=u.pitch;
  if(c.dents&&c.dents.length!==u.dentN)dentCar(u,c);
  if(c.wreck&&!u.wrecked){u.wrecked=true;u.body.material=wreckMat;u.hl.visible=false;u.tl.visible=false;u.cone.visible=false}
  if(!c.wreck){const br=c.v<8||(c===P.car&&(keys.s||keys.ArrowDown||keys[' ']));u.tl.material=br?tailOn:tailOff;if(u.s1){u.s1.visible=ph;u.s2.visible=!ph}}
  else if(u.s1){u.s1.visible=false;u.s2.visible=false}
  if(c.kind==='cop'&&!c.wreck)cops.push(c)}
 for(const [id,m] of carMesh)if(!seen.has(id)){scene.remove(m);if(m.userData.ownGeo)m.userData.body.geometry.dispose();carMesh.delete(id)}
 coneM.opacity=clamp(n*.7+S.rain*.15,0,.75);
 cops.sort((a,b)=>dist(a,P)-dist(b,P));
 for(let i=0;i<2;i++){const l=copL[i],c=cops[i];if(c&&S.wanted>0&&dist(c,P)<500){l.position.set(c.x,18,c.y);l.color.set(ph?(i?'#3050ff':'#ff2030'):(i?'#ff2030':'#3050ff'));l.intensity=1.3+NIGHT(S.hour)*1.2}else l.intensity=0}
 const pc=P.car;
 for(let i=0;i<2;i++){const s=spots[i];if(pc&&!pc.wreck){const fx=Math.cos(pc.a),fz=Math.sin(pc.a),side=i?4:-4;
  s.position.set(pc.x+fx*14-fz*side,5,pc.y+fz*14+fx*side);s.target.position.set(pc.x+fx*80-fz*side,0,pc.y+fz*80+fx*side);s.intensity=n*2.2+S.rain*.4}else s.intensity=0}
}
// Crash damage you can see: the body is pushed in where each hit landed (c.dents from sim/cars.js, in the car's
// own frame: f along it, s across). A dented car gets its own copy of the body shape; a smashed nose loses its lights.
function dentCar(u,c){
 if(!u.ownGeo){u.body.geometry=u.body.geometry.clone();u.ownGeo=true;u.dentN=0}
 const pos=u.body.geometry.attributes.position,R=7;
 for(let k=u.dentN||0;k<c.dents.length;k++){const d=c.dents[k],front=Math.abs(d.f)/CAR_HL>Math.abs(d.s)/CAR_HW;
  for(let i=0;i<pos.count;i++){const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i),dd=Math.hypot(x-d.f,z-d.s);if(dd>R)continue;
   const w=(1-dd/R)**2*d.d,n=.85+.3*hash3(x,y,z+k);
   if(front)pos.setX(i,x-Math.sign(d.f)*w*n);else pos.setZ(i,z-Math.sign(d.s)*w*n);
   pos.setY(i,y-w*.18*n)}
  if(front&&d.d>1.2){if(d.f>0)u.nose=(u.nose||0)+d.d;else u.tail=(u.tail||0)+d.d}}
 u.dentN=c.dents.length;pos.needsUpdate=true;u.body.geometry.computeVertexNormals();
 if(u.nose>2.5){u.hl.visible=false;u.cone.visible=false}if(u.tail>2.5)u.tl.visible=false}
function syncPeds(dt){
 const seen=new Set();
 for(const p of peds){seen.add(p.id);let m=pedMesh.get(p.id);if(!m){const l=pedLook(p.id);m=buildCrowd(l.a,l.sk,l.b,l.h);scene.add(m);pedMesh.set(p.id,m)}
  const dc=Math.hypot(p.x-camera.position.x,p.y-camera.position.z);m.visible=dc<PERF.pedFar;
  if(!m.visible){m.userData.lx=null;continue}
  m.rotation.y=-p.a;const u=m.userData;u.lodT=(u.lodT||0)+dt;
  if(dc<150||u.lodT>.1){animPerson(m,p.x,p.y,u.lodT,p.state,false,p);u.lodT=0}else{m.position.x=p.x;m.position.z=p.y}}
 for(const [id,m] of pedMesh)if(!seen.has(id)){scene.remove(m);dropCrowd(m);pedMesh.delete(id)}
 const sf=new Set();
 for(const o of copsOnFoot){sf.add(o);let m=footMesh.get(o);if(!m){m=buildCrowd(COPS[footMesh.size%COPS.length],SKIN[(footMesh.size*3+1)%SKIN.length],1);scene.add(m);footMesh.set(o,m)}
  m.rotation.y=-o.a;animPerson(m,o.x,o.y,dt,o.hp<=0?(o.dyT>0?'dying':'dead'):o.crawl?'crawl':o.stun>0?'down':'walk',false,o)}
 for(const [o,m] of footMesh)if(!sf.has(o)){scene.remove(m);dropCrowd(m);footMesh.delete(o)}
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
 const at=here();let v=0;if(u.lx!==null&&dt>0)v=Math.hypot(at.x-u.lx,at.y-u.lz)/dt;u.lx=at.x;u.lz=at.y;if(v>160)v=0;   // ignore respawn and car-exit jumps
 u.vs=(u.vs||0)+(v-(u.vs||0))*Math.min(1,dt*8);
 const mode=P.hp<=0?'fall':u.vs>30?'run':u.vs>2?'walk':'idle';
 plyr.position.set(at.x,groundY(at.x,at.y),at.y);plyr.rotation.y=-P.a;plyr.updateMatrixWorld();
 rookLook.set(aimX,groundY(aimX,aimZ)+10,aimZ);
 const held=(mouse.down||keys.j)&&!P.car,fists=GUNS[P.gun].melee;
 animPerson2(plyr,dt,mode,rookLook,u.vs,held&&!fists);
 if(held&&!fists&&P.kick>0){const B=u.B,k=P.kick*P.kick*Math.min(1,GUNS[P.gun].kick/4);B.uaR.rotation.z+=.35*k;B.faR.rotation.z+=.3*k;B.chest.rotation.z+=.08*k}
 if(fists&&!P.car&&P.hp>0&&(held||P.fire>-1.2))rookFists(u.B)}
// Fists up while fighting (and for a second after the last punch); a punch shoots one arm straight out
// and turns the shoulders into it, left and right in turn.
function rookFists(B){
 B.uaR.rotation.set(-.2,0,.8);B.faR.rotation.set(0,0,1.95);B.haR.rotation.set(0,0,.3);
 B.uaL.rotation.set(.2,0,.9);B.faL.rotation.set(0,0,2);B.haL.rotation.set(0,0,.3);
 if(P.punchT<=0)return;
 const k=Math.sin(Math.PI*(1-P.punchT/.3)),R=P.punchSide===1,ua=R?B.uaR:B.uaL,fa=R?B.faR:B.faL;
 ua.rotation.z+=(1.5-ua.rotation.z)*k;ua.rotation.x*=1-k;fa.rotation.z+=(.08-fa.rotation.z)*k;
 B.chest.rotation.y+=(R?.38:-.38)*k}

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
// One irregular splat texture for every stain: a dark centre with drips and droplets around it.
const splatTex=(()=>{const c=cvs(128,128),g=c.getContext('2d'),R=rng(77);g.fillStyle='#fff';
 const blob=(x,y,r)=>{g.beginPath();g.arc(x,y,r,0,6.3);g.fill()};
 blob(64,64,34);for(let i=0;i<14;i++){const a=R()*6.28,d=24+R()*26,r=3+R()*9;blob(64+Math.cos(a)*d,64+Math.sin(a)*d,r);blob(64+Math.cos(a)*d*.7,64+Math.sin(a)*d*.7,r*1.2)}
 for(let i=0;i<26;i++){const a=R()*6.28,d=40+R()*22;blob(64+Math.cos(a)*d,64+Math.sin(a)*d,1+R()*2.5)}
 const t=new THREE.CanvasTexture(c);return t})();
const decGeo=new THREE.PlaneGeometry(2.4,2.4).rotateX(-Math.PI/2);
for(let i=0;i<150;i++){const m=new THREE.Mesh(decGeo,new THREE.MeshBasicMaterial({color:'#3a070c',alphaMap:splatTex,transparent:true,opacity:.75,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2}));m.position.y=.25;m.visible=false;scene.add(m);decMesh.push(m)}
function syncDecals(){for(let i=0;i<decMesh.length;i++){const m=decMesh[i],d=decals[decals.length-1-i];if(d){m.visible=true;m.position.x=d.x;m.position.z=d.y;m.position.y=groundY(d.x,d.y)+.25;m.scale.set(d.r*(d.sx||1),1,d.r);m.rotation.y=-(d.rot||0);m.material.opacity=clamp(d.t/30,0,.8)}else m.visible=false}}
// Pools under bodies: a smooth puddle, wet and shiny while fresh (they catch street light), darker and dull as they dry.
const poolTex=(()=>{const c=cvs(128,128),g=c.getContext('2d'),R=rng(91);g.fillStyle='#fff';
 for(let i=0;i<9;i++){const a=R()*6.28,d=R()*22,r=22+R()*16;g.beginPath();g.ellipse(64+Math.cos(a)*d,64+Math.sin(a)*d,r,r*(.6+R()*.4),R()*3,0,6.3);g.fill()}
 const t=new THREE.CanvasTexture(c);return t})();
const poolMesh=[],POOL_FRESH=new THREE.Color('#5c0611'),POOL_DRY=new THREE.Color('#240406');
for(let i=0;i<24;i++){const m=new THREE.Mesh(decGeo,new THREE.MeshStandardMaterial({color:'#5c0611',alphaMap:poolTex,transparent:true,opacity:.92,roughness:.15,metalness:.1,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3}));m.visible=false;scene.add(m);poolMesh.push(m)}
function syncPools(){for(let i=0;i<poolMesh.length;i++){const m=poolMesh[i],q=pools[pools.length-1-i];m.visible=!!q;if(!q)continue;
 const dry=clamp(q.age/90,0,1);m.position.set(q.x,groundY(q.x,q.y)+.27,q.y);m.scale.set(q.r*.6,1,q.r*.5);m.rotation.y=q.rot;
 m.material.color.copy(POOL_FRESH).lerp(POOL_DRY,dry);m.material.roughness=.15+dry*.6;m.material.opacity=.92*clamp((120-q.age)/20,0,1)}}
// A red dot on the body part the mouse is over (where the next bullet will go)
const aimDot=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex,color:'#ff3040',transparent:true,depthTest:false,blending:THREE.AdditiveBlending}));aimDot.scale.setScalar(2.2);aimDot.visible=false;scene.add(aimDot);
// Bullets: a bright streak from where the bullet was at the start of the step to where it is now.
const NBU=64,buGeo=new THREE.BufferGeometry(),buPos=new Float32Array(NBU*6);buGeo.setAttribute('position',new THREE.BufferAttribute(buPos,3));
const buLines=new THREE.LineSegments(buGeo,new THREE.LineBasicMaterial({color:'#ffe2a0',transparent:true,opacity:.9,blending:THREE.AdditiveBlending,depthWrite:false}));buLines.frustumCulled=false;scene.add(buLines);
function syncBullets(){const n=Math.min(NBU,bullets.length);
 for(let i=0;i<n;i++){const b=bullets[i],k=i*6,px=b.px===undefined?b.x:b.px,py=b.py===undefined?b.y:b.py,pz=b.pz===undefined?b.z:b.pz;
  buPos[k]=b.x;buPos[k+1]=b.z+groundY(b.x,b.y);buPos[k+2]=b.y;buPos[k+3]=px;buPos[k+4]=pz+groundY(px,py);buPos[k+5]=py}
 buGeo.setDrawRange(0,n*2);buGeo.attributes.position.needsUpdate=true}
// Blood drops and spent brass in the air
const NDB=260,dbGeo=new THREE.BufferGeometry(),dbPos=new Float32Array(NDB*3),dbCol=new Float32Array(NDB*3);
dbGeo.setAttribute('position',new THREE.BufferAttribute(dbPos,3));dbGeo.setAttribute('color',new THREE.BufferAttribute(dbCol,3));
const dbPts=new THREE.Points(dbGeo,new THREE.PointsMaterial({size:1.1,map:glowTex,vertexColors:true,transparent:true,depthWrite:false}));dbPts.frustumCulled=false;scene.add(dbPts);
const BLOOD_C=new THREE.Color('#8a0a16'),BRASS_C=new THREE.Color('#e0b050');
function syncDebris(){const n=Math.min(NDB,debris.length);
 for(let i=0;i<n;i++){const d=debris[i],c=d.blood?BLOOD_C:BRASS_C;dbPos[i*3]=d.x;dbPos[i*3+1]=d.z+groundY(d.x,d.y);dbPos[i*3+2]=d.y;dbCol[i*3]=c.r;dbCol[i*3+1]=c.g;dbCol[i*3+2]=c.b}
 dbGeo.setDrawRange(0,n);dbGeo.attributes.position.needsUpdate=true;dbGeo.attributes.color.needsUpdate=true}
// Muzzle flash: a bright star at the end of the barrel for a frame or two
const flashSpr=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex,color:'#ffd890',blending:THREE.AdditiveBlending,transparent:true,depthWrite:false}));flashSpr.visible=false;scene.add(flashSpr);
function syncFlash(){flashSpr.visible=P.flash>0;if(!flashSpr.visible)return;
 const o=P.car||P,a=P.car?P.car.a:P.a,r=P.car?15:9.5;
 flashSpr.position.set(o.x+Math.cos(a)*r,groundY(o.x,o.y)+(P.car?6:9.4),o.y+Math.sin(a)*r);flashSpr.scale.setScalar(rnd(4,7)*(P.gun==='shotgun'?1.5:1));flashSpr.material.rotation=Math.random()*6.28}
// The gun shop: a lit sign over the door and a ring on the pavement in front of it.
// The group's +x points from the pavement tile to the building behind it, so the sign hangs on the shop front.
const shopG=new THREE.Group();
{const c=cvs(256,96),g=c.getContext('2d');g.fillStyle='#120a08';g.fillRect(0,0,256,96);g.strokeStyle='#ff9a2e';g.lineWidth=5;g.strokeRect(5,5,246,86);
 g.fillStyle='#ffb547';g.font='bold 46px Impact, Arial Narrow, sans-serif';g.textAlign='center';g.fillText('GUN SHOP',128,58);g.font='15px monospace';g.fillStyle='#ffe2b0';g.fillText('IRONSIDE ARMS  ·  AMMO',128,82);
 const sign=new THREE.Mesh(new THREE.PlaneGeometry(26,9.75),new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(c),toneMapped:false}));sign.position.set(15,24,0);sign.rotation.y=-Math.PI/2;shopG.add(sign);
 const ring=new THREE.Mesh(new THREE.RingGeometry(8,10,32).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:'#ff9a2e',transparent:true,opacity:.75,depthWrite:false}));ring.position.y=.4;shopG.add(ring);shopG.userData.ring=ring;
 const glow=new THREE.PointLight('#ff9a2e',1.2,70,2);glow.position.set(8,18,0);shopG.add(glow)}
shopG.position.set(SHOP.x,groundY(SHOP.x,SHOP.y),SHOP.y);shopG.rotation.y=-SHOP.a+Math.PI;scene.add(shopG);
function syncShop(){const r=shopG.userData.ring,k=nearShop()?1.15:1+Math.sin(S.time*4)*.06;r.scale.set(k,1,k)}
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
 const n=NIGHT(S.hour);syncCars(dt,n);syncPeds(dt);syncParts();syncBolts();syncBullets();syncDebris();syncFlash();syncShop();syncDecals();syncPools();syncRain(dt);syncMarker();syncRooms(dt);syncDoors();syncTrain(n);syncJobs();if(PERF.frame%2===0)syncLabels();
 {const at=here();selfL.position.set(at.x,16,at.y)}selfL.intensity=(P.car?0:n*.9)+(P.flash>0?2.6:P.gun==='stun'&&P.fire>.1?1.6:0);
 aimRing.visible=!P.car&&!S.paused;aimDot.visible=aimRing.visible&&aimH>=0&&!GUNS[P.gun].melee;if(aimDot.visible)aimDot.position.set(aimX,groundY(aimX,aimZ)+aimH,aimZ);aimRing.position.set(aimX,groundY(aimX,aimZ)+.4,aimZ);
 updateCity(dt,n)}
