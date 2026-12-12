/* ======== bodies, bones and the ambulance crew (sim/bodies.js) ========
 A corpse keeps the mesh it died in (taken over from syncPeds/syncCops, so the pose it fell into stays). From
 DECAY_START its colours go grey-green and then dark brown; at BONES_AT only a skeleton is left. The paramedic
 and the officer of an ambulance call are drawn here too, with the stretcher they carry the body on. */
const corpseMesh=new Map(),crewMesh=new Map(),stretchMesh=new Map();
const EMS_FIT={top:'#1e2c48',sl:'short',pants:'#1a2238',shoe:'#0c0c0e',hair:'#2a1a10',hs:'short',badge:'#e8e8e8',collar:'#1e2c48',stripe:['#e8e8e8','#c8342c','#e8e8e8']};
const DECAY=[new THREE.Color('#ffffff'),new THREE.Color('#8a8c6c'),new THREE.Color('#3d362c')];
function colSphere(r,x,y,z,c,sx,sy,sz){const g=new THREE.SphereGeometry(r,10,8);g.scale(sx||1,sy||1,sz||1);g.translate(x,y,z);
 const col=new THREE.Color(c),a=new Float32Array(g.attributes.position.count*3);for(let i=0;i<a.length;i+=3){a[i]=col.r;a[i+1]=col.g;a[i+2]=col.b}
 g.setAttribute('color',new THREE.BufferAttribute(a,3));return g}
// A skeleton lying on its back, head toward local +x.
let boneGeo=null;
function bonesGeometry(){if(boneGeo)return boneGeo;const B='#d9d0bb',D='#b3a88f',L=[];
 const bone=(x0,z0,x1,z1,w)=>{const len=Math.hypot(x1-x0,z1-z0);L.push(colBox(len,w,w,(x0+x1)/2,.35,(z0+z1)/2,B,[0,-Math.atan2(z1-z0,x1-x0),0]));
  L.push(colSphere(w*.75,x0,.35,z0,D),colSphere(w*.75,x1,.35,z1,D))};
 L.push(colSphere(1.25,5.4,.95,0,B,1.1,.95,.95),colBox(1,.5,1.5,6.1,.3,0,D));                 // skull and jaw
 L.push(colSphere(.32,5.95,1.2,-.45,'#2a241c'),colSphere(.32,5.95,1.2,.45,'#2a241c'));           // eye sockets
 bone(4.2,0,-.6,0,.45);                                                                             // spine
 for(let i=0;i<5;i++){const x=3.6-i*.55,w=1.3-i*.06;for(const s of [-1,1])L.push(colBox(.22,.22,w*1.1,x,.65,s*w*.45,B,[s*.35,0,0]))}  // ribs
 L.push(colBox(1.4,.5,2.6,-1,.4,0,D));                                                              // pelvis
 for(const s of [-1,1]){bone(3.8,s*1.6,1.4,s*2.3,.34);bone(1.4,s*2.3,-.9,s*2.6,.28);L.push(colBox(.9,.2,.7,-1.5,.25,s*2.7,B));   // arms, hands
  bone(-1.4,s*.7,-4.6,s*.95,.4);bone(-4.6,s*.95,-7.6,s*1.05,.32);L.push(colBox(.6,.35,1.6,-8.1,.35,s*1.05,D,[0,0,0]))}           // legs, feet
 return boneGeo=merge(L)}
const boneMat=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.85});
const stretchGeo=merge([colBox(15,.5,4.4,0,0,0,'#e8e8e8'),colBox(15.6,.35,.35,0,-.1,2.3,'#8a8e94'),colBox(15.6,.35,.35,0,-.1,-2.3,'#8a8e94'),colBox(4,.6,3.6,5.2,.35,0,'#3a6ac8')]);
function takeCorpseMesh(b){let m=null;
 if(b.cop){m=footMesh.get(b.ref);if(m)footMesh.delete(b.ref)}else{m=pedMesh.get(b.id);if(m)pedMesh.delete(b.id)}
 if(!m){const l=b.cop?{a:COPS[0],sk:SKIN[1],b:1,h:1}:b.ref.gang?gangLook(b.ref):pedLook(b.id);m=buildCrowd(l.a,l.sk,l.b,l.h);scene.add(m)}
 return m}
function syncBodies(dt){
 const live=new Set();
 for(const b of corpses){live.add(b);let e=corpseMesh.get(b);
  if(!e){e={m:takeCorpseMesh(b),bones:null,mats:null,k:-1,y0:null};corpseMesh.set(b,e)}
  const m=e.m,near=Math.abs(b.x-camera.position.x)+Math.abs(b.y-camera.position.z)<PERF.pedFar*1.6;
  // let the fall play out and settle (also for a body that died out of sight, which was never animated falling)
  if(near&&!b.carry&&(e.settle=(e.settle||0)+dt)<6)animPerson(m,b.x,b.y,dt,'dead',false,b.ref);
  if(e.y0===null&&b.carry)e.y0=m.position.y;
  // carried away on the stretcher
  if(b.carry){m.position.set(b.carry.x,e.y0+4.4,b.carry.y);let s=stretchMesh.get(b);
   if(!s){s=new THREE.Mesh(stretchGeo,carMat);s.castShadow=true;scene.add(s);stretchMesh.set(b,s)}
   s.position.set(b.carry.x,groundY(b.carry.x,b.carry.y)+4.1,b.carry.y);s.rotation.y=-b.carry.a}
  // rotting: the colours fade toward grey-green and then a dark brown
  const k=clamp((b.age-DECAY_START)/(BONES_AT-DECAY_START),0,1);
  const burned=!!b.ref.burned;                       // killed by a blast: charred black, never bloody
  if((k>0||burned)&&Math.abs(k-e.k)>.01){e.k=k;
   if(!e.mats){e.mats=[];m.traverse(o=>{if(o.material&&!Array.isArray(o.material)){o.material=o.material.clone();e.mats.push(o.material)}})}
   const c=k<.5?DECAY[0].clone().lerp(DECAY[1],k*2):DECAY[1].clone().lerp(DECAY[2],k*2-1);if(burned)c.multiplyScalar(.16);for(const mt of e.mats)mt.color.copy(c)}
  if(b.age>=BONES_AT&&!b.carry){if(!e.bones){e.bones=new THREE.Mesh(bonesGeometry(),boneMat);e.bones.receiveShadow=true;scene.add(e.bones);
    const ha=b.hitA===undefined?b.a+Math.PI:b.hitA;e.bones.position.set(b.x,groundY(b.x,b.y),b.y);e.bones.rotation.y=-(ha+Math.PI)}
   m.visible=false;e.bones.visible=near}
  else m.visible=near}
 for(const[b,e]of corpseMesh)if(!live.has(b)){scene.remove(e.m);dropCrowd(e.m);if(e.mats)for(const mt of e.mats)mt.dispose();if(e.bones)scene.remove(e.bones);corpseMesh.delete(b)}
 for(const[b,s]of stretchMesh)if(!live.has(b)||!b.carry){scene.remove(s);stretchMesh.delete(b)}
 // the ambulance crews
 const crewLive=new Set();
 for(const E of emsCalls)for(const w of E.crew){crewLive.add(w);let m=crewMesh.get(w);
  if(!m){m=w.role==='cop'?buildCrowd(COPS[0],SKIN[4],1.02,1):buildCrowd(EMS_FIT,SKIN[(emsCalls.indexOf(E)*3+2)%SKIN.length],1,1);scene.add(m);crewMesh.set(w,m)}
  m.rotation.y=-w.a;animPerson(m,w.x,w.y,dt,'walk',false,w)}
 for(const[w,m]of crewMesh)if(!crewLive.has(w)){scene.remove(m);dropCrowd(m);crewMesh.delete(w)}}
