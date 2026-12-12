/* ======== the rooms you can walk into (sim/interiors.js has their layout and rules) ========
 Each room is a box far off the map: floor, four walls with a doorway in the street wall, a ceiling with light
 panels, the furniture from the sim's solid list, and decoration. Only the room you are in is shown. Two shared
 lamps move into that room (a fixed number of lights, so no shader rebuild on the way in), and the clerk is an
 ordinary pedestrian body standing behind the counter. */
const ROOM_H=34;
const roomMat=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.7,metalness:.05});
const roomGlowMat=new THREE.MeshBasicMaterial({vertexColors:true,toneMapped:false});
const roomLamps=[0,1].map(()=>{const l=new THREE.PointLight('#ffe6c4',0,190,1.6);scene.add(l);return l});
function floorTex(kind){const c=cvs(256,256),g=c.getContext('2d'),r=rng(77+kind.length);
 if(kind==='bodega'||kind==='diner'){const a=kind==='diner'?['#e8e4dc','#16171a']:['#d9d2bf','#9b2a2a'];
  for(let y=0;y<8;y++)for(let x=0;x<8;x++){g.fillStyle=a[(x+y)&1];g.fillRect(x*32,y*32,32,32)}}
 else if(kind==='lobby'){g.fillStyle='#d8d2c6';g.fillRect(0,0,256,256);g.strokeStyle='rgba(90,80,70,.25)';
  for(let i=0;i<14;i++){g.beginPath();g.moveTo(r()*256,r()*256);g.bezierCurveTo(r()*256,r()*256,r()*256,r()*256,r()*256,r()*256);g.stroke()}
  g.strokeStyle='#a89f90';g.lineWidth=2;g.strokeRect(0,0,128,128);g.strokeRect(128,128,128,128)}
 else{for(let y=0;y<16;y++){g.fillStyle=`hsl(25,35%,${16+r()*8}%)`;g.fillRect(0,y*16,256,15);g.fillStyle='rgba(0,0,0,.4)';g.fillRect(r()*256,y*16,2,16)}}
 for(let i=0;i<900;i++){g.fillStyle=`rgba(0,0,0,${r()*.06})`;g.fillRect(r()*256,r()*256,2,2)}
 const t=texOf(c);return t}
// a sign texture (the menu board, the gun shop banner)
function roomSign(text,sub,col,bg){const c=cvs(256,80),g=c.getContext('2d');g.fillStyle=bg;g.fillRect(0,0,256,80);
 g.fillStyle=col;g.font='bold 34px Impact, Arial Narrow, sans-serif';g.textAlign='center';g.fillText(text,128,40);
 g.font='13px monospace';g.fillText(sub,128,64);return new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(c),toneMapped:false})}
const ROOM_LOOK={
 gun:{wall:'#3b3430',trim:'#1d1a18',sign:['IRONSIDE ARMS','LICENSED DEALER','#ffb547','#120a08']},
 bodega:{wall:'#b8ad94',trim:'#2d6a4f',sign:['DELI · GROCERY','OPEN 24 HOURS','#ffe66b','#1d3b2a']},
 diner:{wall:'#c9bda6',trim:'#b5282f',sign:['BLUE PLATE $12','PIE · COFFEE · EGGS','#ff6b8a','#1a0e14']},
 lobby:{wall:'#5e4b3c',trim:'#2a2018',sign:['THE ALDEN','EST. 1928','#e8c77a','#1b1410']},
 bank:{wall:'#d8d0bc',trim:'#3a3226',sign:['FIRST CITY BANK','SINCE 1899 · FDIC','#e8c77a','#14213d']},
 bombs:{wall:'#4a4438',trim:'#1a1814',sign:['BOOM TOWN','FIREWORKS · DEMOLITION','#ff6a3a','#140a06']}};
const roomGroups=ROOMS.map(buildRoom);
function buildRoom(R){
 const L=ROOM_LOOK[R.kind],g=new THREE.Group(),r=rng(500+R.id),box=[],glowBox=[],w=R.w,d=R.d,H=ROOM_H;
 g.position.set(R.ox,0,R.oy);g.visible=false;scene.add(g);
 const B=(sx,sy,sz,x,y,z,c)=>box.push(colBox(sx,sy,sz,x,y,z,c));      // x across, y up, z from the back wall
 // floor and ceiling
 const fl=new THREE.Mesh(new THREE.PlaneGeometry(w,d).rotateX(-Math.PI/2),new THREE.MeshStandardMaterial({map:floorTex(R.kind),roughness:R.kind==='lobby'?.25:.6}));
 fl.material.map.repeat.set(w/40,d/40);fl.position.set(w/2,0,d/2);fl.receiveShadow=true;g.add(fl);
 const ce=new THREE.Mesh(new THREE.PlaneGeometry(w,d).rotateX(Math.PI/2),new THREE.MeshStandardMaterial({color:'#d8d4cc',roughness:.9}));ce.position.set(w/2,H,d/2);ce.castShadow=true;g.add(ce);
 for(let x=w/4;x<w;x+=w/4)glowBox.push(colBox(10,.4,24,x,H-.3,d/2,'#fff4dc'));
 // walls (the street wall has the doorway in the middle) with a darker skirting band
 const door=16;
 B(w,H,1,w/2,H/2,-.5,L.wall);B(1,H,d,-.5,H/2,d/2,L.wall);B(1,H,d,w+.5,H/2,d/2,L.wall);
 B((w-door)/2,H,1,(w-door)/4,H/2,d+.5,L.wall);B((w-door)/2,H,1,w-(w-door)/4,H/2,d+.5,L.wall);B(door,H-20,1,w/2,20+(H-20)/2,d+.5,L.wall);
 B(w,3,1.2,w/2,1.5,-.1,L.trim);B(1.2,3,d,.1,1.5,d/2,L.trim);B(1.2,3,d,w-.1,1.5,d/2,L.trim);
 B(2,20,2,w/2-door/2-1,10,d,L.trim);B(2,20,2,w/2+door/2+1,10,d,L.trim);B(door+4,2,2,w/2,21,d,L.trim);
 glowBox.push(colBox(door,20,.3,w/2,10,d+1.2,R.kind==='lobby'?'#3a3326':'#20283a'));   // the street seen through the door: a dark glass glow
 // the furniture the sim knows about
 for(const [x0,y0,x1,y1,h,k] of R.solid){const cx=(x0+x1)/2,cz=(y0+y1)/2,sx=x1-x0,sz=y1-y0;
  if(k==='counter'){B(sx,h-1,sz,cx,(h-1)/2,cz,R.kind==='diner'?'#c7c2b8':'#4a3a2c');B(sx+1,1,sz+1,cx,h-.5,cz,R.kind==='gun'?'#1b1d22':R.kind==='diner'?'#b5282f':'#d8d0bc');
   if(R.kind==='gun')for(let x=x0+4;x<x1-4;x+=10)glowBox.push(colBox(8,.3,sz-2,x+4,h-1.3,cz,'#a9c8e8'))}       // glass display tops
  else if(k==='rack'){B(sx,h,2,cx,h/2+8,1,'#2b2420');
   for(let x=6;x<w-6;x+=7){const y=12+(r()*3|0)*5;B(1,9,1,x,y+8,2.3,'#141518');B(1.3,2.5,1.3,x,y+3.5,2.3,'#4a3324')}}           // long guns on the wall
  else if(k==='shelf'||k==='fridge'){const fridge=k==='fridge';B(sx,h,sz,cx,h/2,cz,fridge?'#c9cdd2':'#8a8f96');
   for(let lvl=2;lvl<h-1;lvl+=3.2)for(let x=x0+1.5;x<x1-1;x+=fridge?2:2.3)for(let z=y0+1;z<y1-1;z+=fridge?2.2:3){
    if(r()<.2)continue;const col=fridge?pick(['#e23b3b','#2f6fe0','#f2b52a','#3fae5a','#f0f0f0']):`hsl(${r()*360|0},${50+r()*30|0}%,${35+r()*25|0}%)`;
    const ph=1.4+r()*1.4;(fridge?glowBox:box).push(colBox(1.6,ph,1.6,x,lvl+ph/2,z,col))}}
  else if(k==='booth'){B(sx,2.5,sz,cx,1.25,cz,'#8c1f26');B(sx,6,2.5,cx,5,y0+1.25,'#a3262e');B(sx,6,2.5,cx,5,y1-1.25,'#a3262e');B(sx-4,.8,sz-7,cx,6,cz,'#e8e2d8');B(1.5,5.5,1.5,cx,2.8,cz,'#9aa0a8')}
  else if(k==='couch'){B(sx,3,sz,cx,1.5,cz,'#4d2f2a');B(2.5,7,sz,x0+1.25,4,cz,'#5a3832');B(sx,4.5,2.5,cx,3,y0+1.25,'#5a3832');B(sx,4.5,2.5,cx,3,y1-1.25,'#5a3832')}
  else if(k==='desk'){B(sx,h,sz,cx,h/2,cz,'#3a2a1e');B(sx+1,.8,sz+1,cx,h+.4,cz,'#6b4a2e');glowBox.push(colBox(3,.5,2,x0+5,h+1,cz,'#ffd48a'))}
  else if(k==='teller'){B(sx,h,sz,cx,h/2,cz,'#5a3a24');B(sx+1,1,sz+1,cx,h+.5,cz,'#2a2a2c');                 // the teller counter, bulletproof glass above
   glowBox.push(colBox(sx,12,.4,cx,h+7,y0+.5,'#9fc4d8'));for(let x=x0;x<=x1;x+=22)B(1,13,1,x,h+6.5,y0+.5,'#b49a5a')}
  else if(k==='vault'){B(sx,h,sz,cx,h/2,cz,'#8a8a8e');                                                         // the vault: a round steel door
   const door=new THREE.CylinderGeometry(11,11,2.5,28).rotateX(Math.PI/2);door.translate(cx,15,y1+1);box.push(ensureC(door,'#b8bcc2'));
   const hub=new THREE.CylinderGeometry(3,3,3.2,16).rotateX(Math.PI/2);hub.translate(cx,15,y1+1.6);box.push(ensureC(hub,'#6a6e74'));
   for(let i=0;i<3;i++){const sp=colBox(9,.8,.8,cx,15,y1+3.3,'#d8dce0',[0,0,i*Math.PI/3]);box.push(sp)}}
  else if(k==='pillar'){B(sx,h,sz,cx,h/2,cz,'#e8e2d4');B(sx+2,2,sz+2,cx,1,cz,'#c8c0ac');B(sx+2,2,sz+2,cx,h-1,cz,'#c8c0ac')}
  else if(k==='bench'){B(sx,1,sz,cx,h,cz,'#5a3a24');B(1,h,sz,x0+1,h/2,cz,'#2a2a2c');B(1,h,sz,x1-1,h/2,cz,'#2a2a2c')}
  else if(k==='crates'){for(let x=x0+3;x<x1-2;x+=6)for(let z=y0+3;z<y1-2;z+=6)for(let lv=0;lv<(r()<.5?2:1);lv++){const col=r()<.5?'#7a5a34':'#5a4a2a';
    B(5.4,5,5.4,x,2.5+lv*5.1,z,col);if(r()<.4)B(5.5,1,1.2,x,2.5+lv*5.1,z,'#c22a1a')}}                                   // crates, some marked red
  else if(k==='elevator'){for(const ex of [w*.3,w*.7]){B(18,24,1,ex,12,.6,'#9a9a9e');B(.4,24,1.2,ex,12,.7,'#444');B(20,2,1.4,ex,25,.5,'#b49a5a');glowBox.push(colBox(4,1.2,.4,ex,27.5,1.1,'#ffb547'))}}}
 // decoration by room
 if(R.kind==='diner'){for(let x=22;x<110;x+=11){B(.8,5,.8,x,2.5,32,'#bbb');B(4,.9,4,x,5.2,32,'#c22a34')}
  for(let x=20;x<112;x+=24)glowBox.push(colBox(14,.6,.6,x,H-6,24,'#ffd9a0'))}
 if(R.kind==='bodega'){B(10,3,6,60,8.5,25.5,'#e8e3d4');glowBox.push(colBox(3,2,.3,70,9,22,'#35e0c2'))}                  // register, lottery screen
 if(R.kind==='lobby'){for(let i=0;i<5;i++)for(let j=0;j<4;j++)B(3.2,2.6,.6,86-i*3.6,10+j*3,99.4,'#b49a5a');                        // mailboxes
  B(5,6,5,80,3,88,'#5a4030');for(let i=0;i<9;i++)B(1.2,6+r()*5,1.2,80+(r()-.5)*4,9,88+(r()-.5)*4,'#2f6b3a')}                  // a potted plant
 if(R.kind==='gun'){B(6,14,4,8,7,40,'#1d1a18');B(6,14,4,102,7,40,'#1d1a18')}
 if(R.kind==='bank'){B(w-4,.2,30,w/2,.1,60,'#8a1f26');for(let x=30;x<w;x+=30)glowBox.push(colBox(10,.6,10,x,H-.4,40,'#fff8e0'))}   // a red carpet, chandeliers
 if(R.kind==='bombs'){for(let i=0;i<8;i++){const x=20+i*7;B(1.6,3,1.6,x,8.5,27.5,i%2?'#d83a2a':'#e8c020');B(.3,1.4,.3,x,10.6,27.5,'#222')}   // fireworks on the counter
  glowBox.push(colBox(4,2,.3,80,20,.4,'#ff3a1a'))}                                                                  // a red warning light                                                  // ammo cabinets
 g.add(new THREE.Mesh(merge(box),roomMat));const gm=new THREE.Mesh(merge(glowBox),roomGlowMat);g.add(gm);
 g.children.forEach(m=>{m.receiveShadow=true});
 // the sign on the back wall
 const s=new THREE.Mesh(new THREE.PlaneGeometry(30,9.4),roomSign(L.sign[0],L.sign[1],L.sign[2],L.sign[3]));
 s.position.set(R.kind==='lobby'?w/2:w/2,R.kind==='gun'?30:26,R.kind==='gun'?2.5:.2);g.add(s);
 return g}
function syncRooms(dt){
 const R=P.inside;
 ROOMS.forEach((Q,i)=>{const g=roomGroups[i],on=Q===R;g.visible=on;
  if(!g.userData.clerk){if(!on)return;const l=pedLook(Q.clerk.look);g.userData.clerk=buildCrowd(l.a,l.sk,l.b,l.h);scene.add(g.userData.clerk)}  // made on first visit (the body needs render/atmos.js)
  const m=g.userData.clerk;m.visible=on;if(!on)return;const c=Q.clerk,dx=P.ix-c.x,dy=P.iy-c.y;
  c.a+=angDiff(c.a,Math.atan2(dy,dx))*Math.min(1,dt*3);m.rotation.y=-c.a;           // the clerk watches you
  animPerson(m,c.x,c.y,dt,'walk',false,c);
  if(c.handsUp){const B=m.userData.B;B.uaL.rotation.z=B.uaR.rotation.z=2.6;B.faL.rotation.z=B.faR.rotation.z=.9;B.chest.rotation.y=0}});
 syncGuests(R,dt);
 roomLamps.forEach((l,i)=>{if(R){l.position.set(R.ox+R.w*(i?.7:.3),ROOM_H-4,R.oy+R.d*.45);l.intensity=.95}else l.intensity=0})}
// Out on the street: a lit sign over each door (the gun shop has its own in render/sync.js).
for(const R of ROOMS){if(R.kind==='gun')continue;const L=ROOM_LOOK[R.kind],sg=new THREE.Group();
 const s=new THREE.Mesh(new THREE.PlaneGeometry(22,6.9),roomSign(R.name,L.sign[1],L.sign[2],L.sign[3]));s.position.set(15.5,21,0);s.rotation.y=-Math.PI/2;sg.add(s);
 const awn=new THREE.Mesh(new THREE.BoxGeometry(5,1,20),new THREE.MeshStandardMaterial({color:L.trim,roughness:.8}));awn.position.set(13.5,17.5,0);awn.rotation.z=-.35;sg.add(awn);
 sg.position.set(R.door.x,groundY(R.door.x,R.door.y),R.door.y);sg.rotation.y=-R.door.a+Math.PI;scene.add(sg)}
// The street door of each room, in 3D: a frame standing out from the wall, a stoop, a dark lit doorway behind, and
// the door itself on a hinge, swinging out as R.doorOpen goes from 0 to 1 (sim/interiors.js). Inside, the same
// door swings into the room. A door group's +x points from the pavement spot to the wall (16 units away).
const doorWood=new THREE.MeshStandardMaterial({color:'#3a2618',roughness:.55,metalness:.05});
const doorFrameMat=new THREE.MeshStandardMaterial({color:'#1c1b1a',roughness:.5,metalness:.3});
const doorGlassMat=new THREE.MeshStandardMaterial({color:'#2a3440',emissive:'#ffcf8a',emissiveIntensity:.55,roughness:.1,metalness:.4});
const doorwayMat=new THREE.MeshBasicMaterial({color:'#3a2a18',toneMapped:false});
const brassMat=new THREE.MeshStandardMaterial({color:'#c9a24a',roughness:.3,metalness:.9});
const DOOR_W=10,DOOR_TALL=18;
function doorLeaf(){const leaf=new THREE.Group();
 const add=(geo,mat,x,y,z)=>{const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);m.castShadow=true;leaf.add(m);return m};
 add(new THREE.BoxGeometry(.7,DOOR_TALL,DOOR_W),doorWood,0,DOOR_TALL/2,DOOR_W/2);
 add(new THREE.BoxGeometry(.9,8,DOOR_W-3.4),doorGlassMat,0,DOOR_TALL-6,DOOR_W/2);            // the window in the door
 add(new THREE.BoxGeometry(1,.6,DOOR_W-2.4),doorFrameMat,0,DOOR_TALL-1.6,DOOR_W/2);
 add(new THREE.BoxGeometry(1,3.2,DOOR_W-3.4),doorFrameMat,0,3.6,DOOR_W/2);                    // kick plate
 for(const sx of [-.7,.7])add(new THREE.SphereGeometry(.45,8,6),brassMat,sx,9,DOOR_W-1.4);    // handles, both sides
 return leaf}
const streetDoors=ROOMS.map(R=>{const g=new THREE.Group(),add=(geo,mat,x,y,z)=>{const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);g.add(m);return m};
 add(new THREE.PlaneGeometry(DOOR_W,DOOR_TALL),doorwayMat,15.96,DOOR_TALL/2,0).rotation.y=-Math.PI/2;
 for(const z of [-DOOR_W/2-.8,DOOR_W/2+.8])add(new THREE.BoxGeometry(1.6,DOOR_TALL+1.5,1.6),doorFrameMat,15.2,(DOOR_TALL+1.5)/2,z);
 add(new THREE.BoxGeometry(2.2,1.8,DOOR_W+4.4),doorFrameMat,15,DOOR_TALL+1.4,0);                // header
 add(new THREE.BoxGeometry(3.2,.9,DOOR_W+5),new THREE.MeshStandardMaterial({color:'#8d8a84',roughness:.9}),14.4,.45,0);   // stoop
 const lamp=add(new THREE.SphereGeometry(.9,10,8),new THREE.MeshBasicMaterial({color:'#ffe0a8',toneMapped:false}),14.2,DOOR_TALL+4,0);lamp.scale.set(1,1.3,1);
 const hinge=new THREE.Group();hinge.position.set(15.4,0,-DOOR_W/2);hinge.add(doorLeaf());g.add(hinge);g.userData.hinge=hinge;
 g.position.set(R.door.x,groundY(R.door.x,R.door.y),R.door.y);g.rotation.y=-R.door.a+Math.PI;scene.add(g);return g});
// the inside of the same door, in each room's street wall (room coordinates: x across, z from the back wall)
const roomDoors=ROOMS.map((R,i)=>{const hinge=new THREE.Group(),leaf=doorLeaf();leaf.rotation.y=Math.PI/2;leaf.scale.set(1,1,1.5);
 hinge.add(leaf);hinge.position.set(R.w/2-7.5,0,R.d-.2);roomGroups[i].add(hinge);return hinge});
function syncDoors(){
 ROOMS.forEach((R,i)=>{const k=R.doorOpen*R.doorOpen*(3-2*R.doorOpen);         // eased
  streetDoors[i].userData.hinge.rotation.y=-k*1.75;roomDoors[i].rotation.y=k*1.5})}

// The customers inside the room you are in (sim/pedmind.js R.guests): the same body and face they had outside.
const guestMesh=new Map();
function syncGuests(R,dt){
 const live=R?R.guests:[];
 for(const g of live){let m=guestMesh.get(g.id);if(!m){const l=pedLook(g.id);m=buildCrowd(l.a,l.sk,l.b,l.h);scene.add(m);guestMesh.set(g.id,m)}
  m.rotation.y=-g.a;animPerson(m,g.x,g.y,dt,'walk',false,g)}
 for(const[id,m]of guestMesh)if(!live.some(g=>g.id===id)){scene.remove(m);dropCrowd(m);guestMesh.delete(id)}}
