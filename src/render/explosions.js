/* ======== explosions: fireball, flash, shock ring, smoke column, flying debris, burning wrecks, scorch marks ========
 The simulation lists each blast (sim/cars.js blastAt: blasts[], {x, y, t, id}) and each burn mark (scorches[]).
 Everything here is worked out from a blast's age and id alone (a seeded hash per piece), so nothing needs to be
 remembered between frames and the same blast looks the same however the frames fall. */
const EX_MAX=6,EX_FIRE=12,EX_SMOKE=18,EX_CHUNKS=16,EX_EMBERS=10;
// A puff of fire: bright middle, ragged licks of flame; a puff of smoke: soft, lumpy grey.
function puffTex(fire){const c=cvs(128,128),g=c.getContext('2d'),r=rng(fire?303:304);
 for(let i=0;i<(fire?26:18);i++){const a=r()*6.28,d=r()*(fire?30:26),x=64+Math.cos(a)*d,y=64+Math.sin(a)*d,rad=14+r()*22;
  const gr=g.createRadialGradient(x,y,0,x,y,rad);
  if(fire){gr.addColorStop(0,'rgba(255,250,220,.9)');gr.addColorStop(.35,'rgba(255,190,80,.55)');gr.addColorStop(1,'rgba(255,80,10,0)')}
  else{const k=150+r()*60|0;gr.addColorStop(0,`rgba(${k},${k},${k},.55)`);gr.addColorStop(1,`rgba(${k},${k},${k},0)`)}
  g.fillStyle=gr;g.fillRect(0,0,128,128)}
 return new THREE.CanvasTexture(c)}
const fireTex=puffTex(true),smokeTex=puffTex(false);
const fireSpr=[],smokeSpr=[],emberSpr=[];
function exSprite(tex,add,list){const m=new THREE.Sprite(new THREE.SpriteMaterial({map:tex,transparent:true,depthWrite:false,blending:add?THREE.AdditiveBlending:THREE.NormalBlending,color:'#ffffff'}));m.visible=false;scene.add(m);list.push(m);return m}
for(let i=0;i<EX_MAX*EX_FIRE;i++)exSprite(fireTex,true,fireSpr);
for(let i=0;i<EX_MAX*EX_SMOKE;i++)exSprite(smokeTex,false,smokeSpr);
for(let i=0;i<EX_MAX*EX_EMBERS;i++)exSprite(glowTex,true,emberSpr);
const exRings=[],exFlash=new THREE.PointLight('#ffb060',0,420,1.6);scene.add(exFlash);
for(let i=0;i<EX_MAX;i++){const m=new THREE.Mesh(new THREE.RingGeometry(.82,1,40).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:'#fff0d0',transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}));m.visible=false;scene.add(m);exRings.push(m)}
// torn metal: dark chunks, some still glowing
const exChunks=new THREE.InstancedMesh(merge([colBox(2.2,.5,1.6,0,0,0,'#2a2a2c'),colBox(.6,1.4,1.2,.9,.6,0,'#3a2c22')]),new THREE.MeshStandardMaterial({vertexColors:true,roughness:.8,metalness:.5}),EX_MAX*EX_CHUNKS);
exChunks.frustumCulled=false;exChunks.castShadow=true;scene.add(exChunks);
const exDummy=new THREE.Object3D(),exCol=new THREE.Color();
const h01=(a,b)=>{const s=Math.sin(a*127.1+b*311.7)*43758.5453;return s-Math.floor(s)};   // a fixed random number per piece
const easeOut=t=>1-(1-t)*(1-t);
function syncBlasts(){
 let nf=0,ns=0,ne=0,nc=0,flash=0;
 blasts.forEach((b,bi)=>{const t=b.t,gy=groundY(b.x,b.y),id=b.id;
  // the fireball: a cluster of fire puffs swelling to ~24 units in half a second, burning out by ~1.6 s
  if(t<1.8)for(let i=0;i<EX_FIRE;i++){const m=fireSpr[nf++],a=h01(id,i)*6.28,e=h01(id,i+50),up=h01(id,i+90);
   const grow=easeOut(Math.min(1,t/.5)),R=(8+e*16)*grow;
   m.visible=true;m.position.set(b.x+Math.cos(a)*R*.7,gy+6+up*18*grow+t*9,b.y+Math.sin(a)*R*.7);
   m.scale.setScalar((14+e*14)*(.5+grow)*(1+t*.3));
   const life=clamp(1-(t-.25)/1.4,0,1);m.material.opacity=life;
   exCol.setRGB(1,.55+.45*life,.2+.6*life*life);m.material.color.copy(exCol);m.material.rotation=a+t*(e-.5)}
  flash=Math.max(flash,clamp(1-t/.45,0,1));
  // the shock wave: a ring of light racing out over the ground
  const ring=exRings[bi];ring.visible=t<.5;if(ring.visible){const k=easeOut(t/.5)*85;ring.position.set(b.x,gy+.6,b.y);ring.scale.set(k,1,k);ring.material.opacity=(1-t/.5)*.7}
  // the smoke: dark puffs rising in a column, growing, drifting with the wind, the last ones gone at BLAST_LIFE
  for(let i=0;i<EX_SMOKE;i++){const born=.1+h01(id,i+200)*4.5,age=t-born,m=smokeSpr[ns++];
   if(age<0||age>8){m.visible=false;continue}
   const e=h01(id,i+300),k=age/8;m.visible=true;
   m.position.set(b.x+(e-.5)*14+age*4,gy+10+age*(9+e*7),b.y+(h01(id,i+400)-.5)*14+age*1.5);
   m.scale.setScalar(24+age*13*(.6+e*.6));
   const shade=.12+k*.28;m.material.color.setRGB(shade,shade,shade*1.05);m.material.opacity=clamp(Math.min(age*2.5,1)*(1-k*k),0,1);m.material.rotation=e*6+age*.2}
  // embers: sparks thrown up and falling
  for(let i=0;i<EX_EMBERS;i++){const m=emberSpr[ne++];if(t>2.4){m.visible=false;continue}
   const a=h01(id,i+500)*6.28,v=40+h01(id,i+600)*70,vz=30+h01(id,i+700)*60,z=vz*t-60*t*t;
   if(z<0){m.visible=false;continue}
   m.visible=true;m.position.set(b.x+Math.cos(a)*v*t,gy+3+z,b.y+Math.sin(a)*v*t);m.scale.setScalar(2.4);m.material.color.set('#ffb050');m.material.opacity=1-t/2.4}
  // debris: chunks flung out, tumbling, bouncing once and lying where they land
  for(let i=0;i<EX_CHUNKS;i++){const a=h01(id,i+800)*6.28,v=30+h01(id,i+900)*90,vz=25+h01(id,i+1000)*55,land=2*vz/90;
   const tt=Math.min(t,land),z=Math.max(0,vz*tt-45*tt*tt),slide=Math.min(t,land+.4),dd=v*(slide<land?slide:land+(slide-land)*.3);
   exDummy.position.set(b.x+Math.cos(a)*dd,gy+.3+z,b.y+Math.sin(a)*dd);
   const spin=Math.min(t,land)*(4+h01(id,i+1100)*8);exDummy.rotation.set(spin,a,spin*.6);exDummy.scale.setScalar(.7+h01(id,i+1200)*.9);
   exDummy.updateMatrix();exChunks.setMatrixAt(nc++,exDummy.matrix)}});
 // burning wrecks: flames licking up from the shell and smoke above it, in the sprites the blasts left free
 for(const c of cars){if(!(c.fire>0)||nf>=fireSpr.length-6||ns>=smokeSpr.length-4)continue;
  if(Math.abs(c.x-camera.position.x)+Math.abs(c.y-camera.position.z)>700)continue;
  const gy=groundY(c.x,c.y)+(c.z||0),k=Math.min(1,c.fire/6);
  for(let i=0;i<6;i++){const m=fireSpr[nf++],f=S.time*(3+i)+i*1.7,ca=Math.cos(c.a),sa=Math.sin(c.a),off=(i/5-.5)*16;
   m.visible=true;m.position.set(c.x+ca*off+Math.sin(f)*1.5,gy+7+Math.abs(Math.sin(f*1.3))*5,c.y+sa*off+Math.cos(f)*1.5);
   m.scale.setScalar((9+Math.sin(f*2.1)*3)*k);m.material.opacity=.85*k;m.material.color.setRGB(1,.6,.3);m.material.rotation=f}
  for(let i=0;i<4;i++){const m=smokeSpr[ns++],age=(S.time*.5+i/4)%1;
   m.visible=true;m.position.set(c.x+age*8,gy+14+age*45,c.y+age*3);m.scale.setScalar(14+age*26);m.material.color.setRGB(.15,.15,.16);m.material.opacity=.6*(1-age)*k}
  flash=Math.max(flash,.12*k)}
 for(let i=nf;i<fireSpr.length;i++)fireSpr[i].visible=false;
 for(let i=ns;i<smokeSpr.length;i++)smokeSpr[i].visible=false;
 for(let i=ne;i<emberSpr.length;i++)emberSpr[i].visible=false;
 for(let i=blasts.length;i<EX_MAX;i++)exRings[i].visible=false;
 exChunks.count=nc;exChunks.instanceMatrix.needsUpdate=true;
 // one light for the flash (the newest blast, or the closest wreck fire)
 const b=blasts[blasts.length-1];
 if(b&&b.t<.45){exFlash.position.set(b.x,groundY(b.x,b.y)+20,b.y);exFlash.intensity=6*flash}
 else{const w=cars.find(c=>c.fire>0&&Math.abs(c.x-camera.position.x)+Math.abs(c.y-camera.position.z)<600);
  if(w){exFlash.position.set(w.x,groundY(w.x,w.y)+10,w.y);exFlash.intensity=(1.2+Math.sin(S.time*17)*.3+Math.sin(S.time*7)*.2)*Math.min(1,w.fire/6)}else exFlash.intensity=0}}
// Scorch marks: black, sooty, a little ragged, fading after a few minutes.
const scorchTex=(()=>{const c=cvs(128,128),g=c.getContext('2d'),r=rng(66);
 for(let i=0;i<30;i++){const a=r()*6.28,d=r()*34,x=64+Math.cos(a)*d,y=64+Math.sin(a)*d,rad=10+r()*20,gr=g.createRadialGradient(x,y,0,x,y,rad);
  gr.addColorStop(0,'rgba(255,255,255,.5)');gr.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=gr;g.fillRect(0,0,128,128)}
 for(let i=0;i<40;i++){const a=r()*6.28,d=30+r()*30;g.fillStyle='rgba(255,255,255,.6)';g.fillRect(64+Math.cos(a)*d,64+Math.sin(a)*d,2,2)}
 return new THREE.CanvasTexture(c)})();
const scorchMesh=[];
for(let i=0;i<24;i++){const m=new THREE.Mesh(new THREE.PlaneGeometry(2,2).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:'#050403',alphaMap:scorchTex,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2}));m.visible=false;scene.add(m);scorchMesh.push(m)}
function syncScorches(){for(let i=0;i<scorchMesh.length;i++){const m=scorchMesh[i],d=scorches[i];m.visible=!!d;if(!d)continue;
 m.position.set(d.x,groundY(d.x,d.y)+.22,d.y);m.scale.set(d.r,1,d.r);m.rotation.y=d.rot;m.material.opacity=clamp(d.t/40,0,.92)}}
// Sticky bombs (sim/weapons.js bombs): a small charge with a red light that blinks faster as the fuse runs down;
// the light shows through the car it is stuck to, so you can always see where it is.
const bombMesh=[],bombLight=[],bombGeo=merge([colBox(2.2,1.1,1.4,0,0,0,'#3a3a30'),colBox(.7,1.2,1.5,-.5,0,0,'#c22a1a'),colBox(.7,1.2,1.5,.5,0,0,'#c22a1a')]);
for(let i=0;i<8;i++){const m=new THREE.Mesh(bombGeo,vcMat);m.visible=false;scene.add(m);bombMesh.push(m);
 const l=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex,color:'#ff2a1a',transparent:true,depthWrite:false,depthTest:false,blending:THREE.AdditiveBlending}));l.visible=false;scene.add(l);bombLight.push(l)}
function syncBombs(){for(let i=0;i<bombMesh.length;i++){const b=bombs[i],m=bombMesh[i],l=bombLight[i];m.visible=l.visible=!!b;if(!b)continue;
 const y=groundY(b.x,b.y)+(b.car?3.4:.6);m.position.set(b.x,y,b.y);m.rotation.y=b.car?-b.car.a:0;
 const beat=b.fuse>1.5?.5:.15,on=(b.fuse%beat)>beat*.5;l.position.set(b.x,y+1,b.y);l.scale.setScalar(on?4.5:1.6);l.material.opacity=on?1:.45}}
