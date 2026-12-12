/* ======== street furniture, bridges, Times Square screens ======== */
function ensureC(g,c){const col=new THREE.Color(c),n=g.attributes.position.count,a=new Float32Array(n*3);for(let i=0;i<n;i++){a[i*3]=col.r;a[i*3+1]=col.g;a[i*3+2]=col.b}g.setAttribute('color',new THREE.BufferAttribute(a,3));return g}
const boards=[],WORDS=['SHOW TONIGHT','ROOFTOP BAR','NEW ARRIVALS','LIVE MUSIC','PIZZA 24/7','TICKETS','OPEN LATE','BROADWAY','CITY NEWS','SUMMER SALE'];
function mkBoard(w,h,x,y,z,ry){const c=cvs(256,Math.max(48,Math.round(256*h/w)));const t=new THREE.CanvasTexture(c),m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map:t}));
 m.position.set(x,y,z);m.rotation.y=ry;scene.add(m);boards.push({c,t,seed:BR()*100})}
function drawBoards(t){for(const b of boards){const g=b.c.getContext('2d'),w=b.c.width,h=b.c.height,ph=Math.floor(t*.9+b.seed),hh=[340,170,45,225,290,10][ph%6];
 const gr=g.createLinearGradient(0,0,w,h);gr.addColorStop(0,'hsl('+hh+',80%,22%)');gr.addColorStop(1,'hsl('+((hh+50)%360)+',85%,40%)');g.fillStyle=gr;g.fillRect(0,0,w,h);
 g.fillStyle='rgba(255,255,255,.12)';for(let i=0;i<5;i++)g.fillRect(((t*40+i*60+b.seed*9)%(w+40))-40,0,14,h);
 g.fillStyle='#fff';g.font='bold '+Math.round(h*.3)+'px "Arial Narrow",Arial,sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(WORDS[(ph+Math.floor(b.seed))%WORDS.length],w/2,h*.5);b.t.needsUpdate=true}}
function buildSquare(){if(!TSQ)return;const {x0,z0,L}=TSQ,o=.7;
 for(const [y,hh] of [[36,48],[90,40]])for(const k of [-1,1]){const off=k*L/4;
  mkBoard(L/2-14,hh,x0+L/2+off,y+hh/2,z0+L+o,0);mkBoard(L/2-14,hh,x0+L/2+off,y+hh/2,z0-o,Math.PI);mkBoard(L/2-14,hh,x0+L+o,y+hh/2,z0+L/2+off,Math.PI/2);mkBoard(L/2-14,hh,x0-o,y+hh/2,z0+L/2+off,-Math.PI/2)}}
function buildBridge(bj){const rx0=RIVER*BS*T,rx1=(RIVER+1)*BS*T,zc=bj*BS*T+32,stone=stoneMat(),rail=new THREE.MeshStandardMaterial({color:'#5e636b',roughness:.5,metalness:.6});
 for(const s of [-1,1])addM(new THREE.BoxGeometry(rx1-rx0,4,1.4),rail,(rx0+rx1)/2,2,zc+s*33,false);
 const tw=[rx0+70,rx1-70];
 for(const x of tw){for(const s of [-1,1])addM(new THREE.BoxGeometry(12,150,12),stone,x,75,zc+s*44);addM(new THREE.BoxGeometry(12,10,100),stone,x,146,zc);addM(new THREE.BoxGeometry(12,8,100),stone,x,96,zc)}
 const pts=[];for(const s of [-1,1]){const zz=zc+s*44;for(let k=1;k<=9;k++)pts.push(tw[0],148,zz,tw[0]+k*11,3,zz,tw[1],148,zz,tw[1]-k*11,3,zz,tw[0],148,zz,tw[0]-k*7.5,3,zz,tw[1],148,zz,tw[1]+k*7.5,3,zz);pts.push(tw[0],148,zz,tw[1],148,zz)}
 const lg=new THREE.BufferGeometry();lg.setAttribute('position',new THREE.Float32BufferAttribute(pts,3));scene.add(new THREE.LineSegments(lg,new THREE.LineBasicMaterial({color:'#8e949e'})))}
function instGeo(geo,mat,list,cast){const m=new THREE.InstancedMesh(geo,mat,Math.max(1,list.length)),dm=new THREE.Object3D();
 list.forEach((it,i)=>{dm.position.set(it[0],it[1],it[2]);dm.rotation.set(0,it[3]||0,0);const s=it[4]||1;dm.scale.set(s,s,s);dm.updateMatrix();m.setMatrixAt(i,dm.matrix)});
 m.count=list.length;m.castShadow=cast!==false;m.receiveShadow=true;scene.add(m);return m}
let lampGlow,lampHeads,sigLens=[],sigPhase=-1,sigT=0;
function buildFurniture(){
 const r=rng(321),lamps=[],trees=[],pits=[],hyd=[],bins=[],masts=[],benches=[],papers=[],mail=[],bags=[],sheds=[];
 const dirOf=(lx,ly)=>ly===2?[0,-1]:ly===BS-1?[0,1]:lx===2?[-1,0]:[1,0];
 for(const b of blocks){if(b.kind==='water')continue;const bx=b.bi*BS,bz=b.bj*BS,park=b.kind==='park'||b.kind==='plaza';
  for(let ly=2;ly<(b.kind==='beach'?3:BS);ly++)for(let lx=2;lx<BS;lx++){const ring=lx===2||lx===BS-1||ly===2||ly===BS-1,tx=bx+lx,tz=bz+ly,cx=tx*T+16,cz=tz*T+16,t=tile[tz*W+tx];
   if(!ring){if(b.alley&&ly===BS/2+1&&r()<.16)bins.push([cx+(r()-.5)*8,SH,cz+(r()<.5?-10:10),r()*.4,1.7]);   // dumpsters along the alley walls
    if(park&&r()<(b.kind==='park'?.4:.15))trees.push([cx+(r()-.5)*16,SH,cz+(r()-.5)*16,r()*6,1.15+r()*.5]);continue}
   const corner=(lx===2||lx===BS-1)&&(ly===2||ly===BS-1),[dx,dz]=dirOf(lx,ly),ex=cx+dx*11,ez=cz+dz*11;
   if(corner){if(r()<.5)hyd.push([cx+dx*9-dz*8,SH,cz+dz*9+dx*8,0]);if(r()<.6)bins.push([cx-dx*6+dz*6,SH,cz-dz*6-dx*6,0]);continue}
   const along=lx===2||lx===BS-1?ly:lx,face=Math.atan2(-dz,dx);   // face: the copy's +x points at the street
   // a sidewalk shed (scaffolding over the pavement) along some building fronts
   const side=ly===2?0:ly===BS-1?1:lx===2?2:3;
   if(!park&&along>=4&&along<=7&&(b.bi*31+b.bj*17+side*7)%9===0)sheds.push([cx,SH,cz,face]);
   if(along%4===1||along%4===3){const q=r();                 // street clutter between the lamps and the trees
    if(q<.12){benches.push([cx-dx*7,SH,cz-dz*7,face]);
     // the same bench for the people who sit on it (sim/pedmind.js): two seats, facing the street
     const bx=cx-dx*7,by=cz-dz*7,a=Math.atan2(dz,dx),s=[-Math.sin(a),Math.cos(a)];
     BENCHES.push({x:bx,y:by,a,seats:[-2.7,2.7].map(o=>({x:bx+s[0]*o,y:by+s[1]*o,by:0}))})}
    else if(q<.24)papers.push([cx+dx*8,SH,cz+dz*8,face]);
    else if(q<.32&&!park)mail.push([cx+dx*9,SH,cz+dz*9,face]);
    else if(q<.48&&!park){const n=2+(r()*4|0);for(let i=0;i<n;i++)bags.push([cx-dx*(11-r()*3)+dz*(r()-.5)*12,SH+1.2,cz-dz*(11-r()*3)-dx*(r()-.5)*12,r()*6,.8+r()*.5])}}
   if(along%4===0)lamps.push([ex,SH,ez,Math.atan2(-dz,dx)]);
   else if(along%4===2&&t===1&&r()<.75){trees.push([cx+dx*6,SH,cz+dz*6,r()*6,.85+r()*.3]);pits.push([cx+dx*6,SH+.03,cz+dz*6,0])}}}
 // traffic signals on mast arms over every intersection
 for(let bj=0;bj<BW;bj++)for(let bi=0;bi<BW;bi++){const ok=(tx,ty)=>{const t=tileAt(tx,ty);return t===1||t===3};
  const se=[bi*BS+2,bj*BS+2],nw=[bi*BS-1,bj*BS-1];
  if(ok(se[0],se[1]))masts.push([(se[0]+.3)*T,SH,(se[1]+.3)*T,Math.PI/2,0]);
  if(ok(nw[0],nw[1])&&bi>0&&bj>0)masts.push([(nw[0]+.7)*T,SH,(nw[1]+.7)*T,0,1])}
 const metal=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.55,metalness:.55});
 const lampG=merge([cyl2(.55,.75,44,0,22,0,'#2c3a33'),colBox(14,.8,.8,6.5,43.5,0,'#2c3a33'),colBox(6,1.6,3,13.5,43,0,'#3a3d40')]);
 instChunked(lampG,metal,lamps);
 lampHeads=instGeo(new THREE.BoxGeometry(5,.4,2.4),new THREE.MeshBasicMaterial({color:'#fff2cc'}),lamps.map(l=>[l[0]+Math.cos(l[3])*13.5,l[1]+42.1,l[2]-Math.sin(l[3])*13.5,l[3]]),false);
 const gp=new Float32Array(lamps.length*3);lamps.forEach((l,i)=>{gp[i*3]=l[0]+Math.cos(l[3])*13.5;gp[i*3+1]=l[1]+41;gp[i*3+2]=l[2]-Math.sin(l[3])*13.5});
 const gg=new THREE.BufferGeometry();gg.setAttribute('position',new THREE.BufferAttribute(gp,3));
 lampGlow=new THREE.Points(gg,new THREE.PointsMaterial({map:glowTex,color:'#ffcf8a',size:46,transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending}));lampGlow.frustumCulled=false;scene.add(lampGlow);
 const mastG=merge([cyl2(.9,1.1,42,0,21,0,'#3b3d3f'),colBox(58,1.1,1.1,29,40,0,'#3b3d3f'),colBox(3.2,9,3.2,30,34.5,0,'#26282a'),colBox(3.2,9,3.2,50,34.5,0,'#26282a')]);
 instGeo(mastG,metal,masts);
 const lens=[],cols=[];for(const m of masts){const c=Math.cos(m[3]),s=Math.sin(m[3]);for(const ax of [30,50])for(const fz of [-1.7,1.7])for(let k=0;k<3;k++){const lx=ax,lz=fz,ly=37.2-k*2.7;lens.push([m[0]+lx*c+lz*s,m[1]+ly,m[2]-lx*s+lz*c,m[3]]);cols.push([m[4],k])}}
 const lm=instGeo(new THREE.SphereGeometry(1,8,6),new THREE.MeshBasicMaterial({color:'#ffffff'}),lens.map(l=>[l[0],l[1],l[2],l[3],1]),false);
 sigLens={mesh:lm,cols};
 // trees: two kinds of crown (a tall street tree, a broad park tree) made of leaf cards around a leafy core, on a
 // trunk that forks into branches; each tree gets its own tint (instance colour) and turn
 const leafMat=new THREE.MeshStandardMaterial({map:leafTex(),vertexColors:true,alphaTest:.42,side:THREE.DoubleSide,roughness:.9});
 const AUT=['#5f8a46','#6f9140','#7c9a46','#94963f','#b9a046','#c07c35','#a3552f','#567a3c','#4f7840','#6a8c3c'],tc3=new THREE.Color();
 [0,1].forEach(kind=>{const mine=trees.filter((t,i)=>(t[4]>1.1?1:0)===kind);if(!mine.length)return;
  const crownParts=instChunked(crownGeo(kind),leafMat,mine.map(t=>[t[0],t[1],t[2],t[3],t[4]]));TREE_MESHES.push(...crownParts.map(c=>c.mesh));
  for(const c of crownParts)c.items.forEach((t,i)=>{tc3.set(AUT[(r()*AUT.length)|0]);c.mesh.setColorAt(i,tc3)});
  instChunked(trunkGeo(kind),new THREE.MeshStandardMaterial({vertexColors:true,roughness:1}),mine.map(t=>[t[0],t[1],t[2],t[3],t[4]]))});
 instGeo(new THREE.BoxGeometry(9,.2,9),new THREE.MeshStandardMaterial({color:'#3a2e24',roughness:1}),pits,false);
 const hydG=merge([cyl2(1.1,1.2,4,0,2,0,'#b3261e'),cyl2(1.3,1.3,.6,0,4.3,0,'#b3261e'),sphC(1,0,4.6,0,'#b3261e'),colBox(3.6,.9,.9,0,2.8,0,'#9a2019')]);
 instGeo(hydG,new THREE.MeshStandardMaterial({vertexColors:true,roughness:.5}),hyd);
 instGeo(merge([cyl2(1.7,1.4,4.8,0,2.4,0,'#2f4a34'),cyl2(1.8,1.8,.4,0,4.8,0,'#24382a')]),new THREE.MeshStandardMaterial({vertexColors:true,roughness:.7,metalness:.3}),bins);
 // clutter: benches, newspaper boxes, mailboxes, piles of trash bags, sidewalk sheds (local +x faces the street)
 const painted=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.6,metalness:.25});
 instChunked(merge([colBox(3,.6,11,0,3.2,0,'#6b4a2e'),colBox(.6,3.4,11,-1.5,5.2,0,'#6b4a2e'),colBox(2.6,3.2,.6,0,1.6,-4.8,'#26282a'),colBox(2.6,3.2,.6,0,1.6,4.8,'#26282a')]),painted,benches);
 const box=(c,z)=>[colBox(2.4,4.2,2.2,0,2.1,z,c),colBox(2.2,1.6,.2,1.2,3.4,z,'#d8d8d0')];
 instChunked(merge([...box('#c0262d',-2.8),...box('#2a5ab0',0),...box('#e0b020',2.8)]),painted,papers);
 instChunked(merge([colBox(3,4.6,3.2,0,2.6,0,'#1f4aa0'),colBox(3,.8,3.2,0,5.1,0,'#2457b8'),colBox(.6,.6,.6,-1,.3,-1.2,'#1a1a1a'),colBox(.6,.6,.6,-1,.3,1.2,'#1a1a1a')]),painted,mail);
 const bagG=new THREE.SphereGeometry(1.6,7,5).scale(1,.75,1);
 instChunked(bagG,new THREE.MeshStandardMaterial({color:'#121315',roughness:.25,metalness:.1}),bags);
 instChunked(merge([colBox(.8,17,.8,9,8.5,-15,'#2e5a3a'),colBox(.8,17,.8,9,8.5,15,'#2e5a3a'),colBox(.8,17,.8,-9,8.5,-15,'#2e5a3a'),colBox(.8,17,.8,-9,8.5,15,'#2e5a3a'),
  colBox(21,1.6,32,0,17.6,0,'#355f40'),colBox(21,2.6,.4,0,19.4,0,'#e8e4d8'),colBox(.5,2.8,32,10.5,19.6,0,'#7a1a1a')]),painted,sheds)}
function cyl2(rt,rb,h,x,y,z,c){return ensureC(new THREE.CylinderGeometry(rt,rb,h,7).translate(x,y,z),c)}
// Split one big batch of copies into neighborhood-sized batches. Three.js can then skip whole batches that are off screen.
const TREE_MESHES=[];
function instChunked(geo,mat,list,cast){const groups=new Map(),CH=3*BS*T,out=[];
 for(const it of list){const k=Math.floor(it[0]/CH)+','+Math.floor(it[2]/CH);if(!groups.has(k))groups.set(k,[]);groups.get(k).push(it)}
 for(const [k,items] of groups){const [cx,cz]=k.split(',').map(Number),ox=(cx+.5)*CH,oz=(cz+.5)*CH;
  const g=new THREE.BufferGeometry();for(const n in geo.attributes)g.setAttribute(n,geo.attributes[n]);if(geo.index)g.setIndex(geo.index);
  g.boundingSphere=new THREE.Sphere(new THREE.Vector3(0,40,0),CH*.72+80);   // one sphere around the whole neighborhood
  const m=instGeo(g,mat,items.map(it=>[it[0]-ox,it[1],it[2]-oz,it[3],it[4]]),cast);m.position.set(ox,0,oz);out.push({mesh:m,items})}
 return out}
function sphC(r,x,y,z,c){return ensureC(new THREE.SphereGeometry(r,8,6).translate(x,y,z),c)}
function updateSignals(dt){sigT+=dt;const cyc=sigT%24,ph=cyc<10?0:cyc<12?1:cyc<22?2:3;if(ph===sigPhase||!sigLens.mesh)return;sigPhase=ph;
 // phase 0: north-south green; 1: north-south yellow; 2: east-west green; 3: east-west yellow
 const on=['#ff3020','#ffb020','#30ff70'],off=['#3a0c08','#3a2a08','#08301a'],c=new THREE.Color();
 sigLens.cols.forEach(([axis,k],i)=>{const green=axis===1?(ph===0):(ph===2),yellow=axis===1?(ph===1):(ph===3),red=!green&&!yellow;
  const lit=(k===0&&red)||(k===1&&yellow)||(k===2&&green);c.set(lit?on[k]:off[k]);sigLens.mesh.setColorAt(i,c)});sigLens.mesh.instanceColor.needsUpdate=true}
function buildWorld(){buildGround();buildCity();buildSquare();for(const bj of BRIDGES)buildBridge(bj);buildFurniture();buildBeach()}
let boardT=0,blinkT=0;
function updateCity(dt,n){
 for(const m of winMats)m.emissiveIntensity=.03+n*1.25;
 if(shopMat)shopMat.emissiveIntensity=.04+n*.6;
 crownM.emissiveIntensity=n*1.3;
 if(lampGlow)lampGlow.material.opacity=clamp(n*1.1,0,.95);
 if(lampHeads)lampHeads.material.color.setRGB(.55+.45*n,.52+.43*n,.42+.38*n);
 blinkT+=dt;beacM.color.setRGB(Math.sin(blinkT*3)>0?1:.2,.1,.1);
 boardT+=dt;if(boardT>.6){boardT=0;drawBoards(S.time)}
 updateSignals(dt);
 const wet=S.rain;if(groundMat){groundMat.roughness=.92-wet*.62;groundMat.metalness=wet*.25}if(swMat){swMat.roughness=.95-wet*.5}}

/* ----- trees ----- */
// The leaves: a canvas of small leaves in greys and soft greens (the instance colour gives each tree its hue), packed
// solid in the middle and ragged at the edge, so a flat card reads as a clump of leaves with a frilly outline.
function leafTex(){const c=cvs(256,256),g=c.getContext('2d'),r=rng(808);
 for(let i=0;i<900;i++){const a=r()*Math.PI*2,d=Math.sqrt(r())*118,x=128+Math.cos(a)*d,y=128+Math.sin(a)*d*.92;
  const l=48+r()*40-(y-128)*.12,h=80+r()*40;
  g.fillStyle='hsl('+h+','+(12+r()*18)+'%,'+Math.max(25,Math.min(95,l))+'%)';
  g.save();g.translate(x,y);g.rotate(r()*Math.PI*2);g.beginPath();g.ellipse(0,0,7+r()*5,3.2+r()*2.2,0,0,Math.PI*2);g.fill();
  g.fillStyle='rgba(0,0,0,.18)';g.fillRect(-6,-.4,12,.8);g.restore()}
 g.strokeStyle='rgba(60,45,30,.8)';g.lineWidth=2;for(let i=0;i<6;i++){g.beginPath();g.moveTo(128,128);g.lineTo(128+(r()-.5)*200,128+(r()-.5)*200);g.stroke()}
 const t=new THREE.CanvasTexture(c);t.anisotropy=4;return t}
// Put geometries with position, normal, uv and colour into one.
function mergeUV(list){let nv=0,ni=0;for(const g of list){nv+=g.attributes.position.count;ni+=g.index.count}
 const A=new Float32Array(nv*3),N=new Float32Array(nv*3),U=new Float32Array(nv*2),C=new Float32Array(nv*3),I=new Uint16Array(ni);let vo=0,io=0;
 for(const g of list){A.set(g.attributes.position.array,vo*3);N.set(g.attributes.normal.array,vo*3);U.set(g.attributes.uv.array,vo*2);C.set(g.attributes.color.array,vo*3);
  const ix=g.index.array;for(let i=0;i<ix.length;i++)I[io+i]=ix[i]+vo;vo+=g.attributes.position.count;io+=ix.length;g.dispose()}
 const m=new THREE.BufferGeometry();m.setAttribute('position',new THREE.BufferAttribute(A,3));m.setAttribute('normal',new THREE.BufferAttribute(N,3));
 m.setAttribute('uv',new THREE.BufferAttribute(U,2));m.setAttribute('color',new THREE.BufferAttribute(C,3));m.setIndex(new THREE.BufferAttribute(I,1));return m}
// A crown (kind 0: a street tree, taller than wide; kind 1: a broad park tree), centred about 30 up. Leaf cards sit on
// an egg-shaped canopy facing out, around a lumpy core that fills the gaps. Normals point out from the canopy's
// middle so it is lit as one soft mass; the colour darkens toward the bottom and the inside (shade under the leaves).
function crownGeo(kind){const r=rng(61+kind),parts=[],rx=kind?15:10,ry=kind?10:12,cy=kind?30:31;
 for(let i=0;i<4;i++){const g=new THREE.SphereGeometry((kind?6.5:5.2)*(.8+r()*.3),6,4);g.translate((r()-.5)*rx*.7,cy+(r()-.5)*ry*.5,(r()-.5)*rx*.7);
  const uv=g.attributes.uv;for(let k=0;k<uv.count;k++)uv.setXY(k,.5+(r()-.5)*.1,.5+(r()-.5)*.1);parts.push(g)}   // solid leaves from the middle of the texture
 const n=kind?34:28,dummy=new THREE.Object3D();
 for(let i=0;i<n;i++){const u=r()*2-1,a=r()*Math.PI*2,q=Math.sqrt(1-u*u),k=.75+r()*.3,x=Math.cos(a)*q*rx*k,y=u*ry*k,z=Math.sin(a)*q*rx*k;
  const g=new THREE.PlaneGeometry(1,1),sz=(kind?13:11)*(.8+r()*.4);
  dummy.position.set(x,cy+y,z);dummy.lookAt(x*3,cy+y*3,z*3);dummy.rotateZ(r()*Math.PI*2);dummy.rotateX((r()-.5)*.9);dummy.scale.set(sz,sz,sz);dummy.updateMatrix();
  g.applyMatrix4(dummy.matrix);parts.push(g)}
 for(const g of parts){const p=g.attributes.position,nm=g.attributes.normal,col=new Float32Array(p.count*3);
  for(let k=0;k<p.count;k++){const x=p.getX(k),y=p.getY(k)-cy,z=p.getZ(k),L=Math.hypot(x/rx,y/ry,z/rx)||1;
   nm.setXYZ(k,x/rx/L,y/ry/L+.25,z/rx/L);
   const shade=clamp(.55+.35*(y/ry)+.25*Math.min(1,L),.35,1.05);col[k*3]=col[k*3+1]=col[k*3+2]=shade}
  g.setAttribute('color',new THREE.BufferAttribute(col,3))}
 const m=mergeUV(parts);m.attributes.normal.needsUpdate=true;return m}
// The trunk: tapered, a little crooked, forking into branches that reach up into the crown, with a bark colour
// that darkens toward the ground.
function trunkGeo(kind){const r=rng(97+kind),parts=[],bark='#5a4636';
 const seg=(x0,y0,z0,x1,y1,z1,r0,r1)=>{const L=Math.hypot(x1-x0,y1-y0,z1-z0),g=new THREE.CylinderGeometry(r1,r0,L,6,1);g.translate(0,L/2,0);
  const v=new THREE.Vector3(x1-x0,y1-y0,z1-z0).normalize();g.applyMatrix4(new THREE.Matrix4().makeRotationFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),v)));
  g.translate(x0,y0,z0);parts.push(ensureC(g,bark))};
 const lean=(r()-.5)*2,top=kind?17:20;
 seg(0,0,0,lean*.4,top*.55,0,1.5,1.15);seg(lean*.4,top*.55,0,lean,top,(r()-.5)*1.5,1.15,.85);
 for(let i=0;i<(kind?5:4);i++){const a=i/(kind?5:4)*Math.PI*2+r()*.8,len=(kind?14:10)*(.7+r()*.4),y0=top*(.75+r()*.25);
  seg(lean*.8,y0,0,lean*.8+Math.cos(a)*len*.75,y0+len*(kind?.55:.8),Math.sin(a)*len*.75,.6,.25)}
 seg(lean,top,0,lean+(r()-.5)*3,top+10,(r()-.5)*3,.8,.3);
 const g=merge(parts),c=g.attributes.color,p=g.attributes.position;
 for(let i=0;i<p.count;i++){const k=.65+.35*Math.min(1,p.getY(i)/12);c.setXYZ(i,c.getX(i)*k,c.getY(i)*k,c.getZ(i)*k)}
 return g}
