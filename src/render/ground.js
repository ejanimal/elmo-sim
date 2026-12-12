/* ======== ground: worn asphalt, raised sidewalks with curbs, grass, road markings, river ======== */
const SH=.9;                                  // sidewalks sit about 12 cm above the road
function groundY(x,z){const t=tileAt(Math.floor(x/T),Math.floor(z/T));if(t===1||t===3)return SH;
 if(t===5||(z>=SEA_Y&&x>=SEA_WEST&&x<BEACH_X1&&(t===4||z>=H*T)))return beachY(z);   // the beach and the sea floor (render/beach.js)
 return 0}
function cvs(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return c}
function texOf(c){const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());return t}
function asphaltTex(){const c=cvs(512,512),g=c.getContext('2d'),r=rng(31);
 g.fillStyle='#35373c';g.fillRect(0,0,512,512);
 for(let i=0;i<9000;i++){g.fillStyle=r()<.5?'rgba(255,255,255,'+(.03+r()*.05)+')':'rgba(0,0,0,'+(.08+r()*.1)+')';g.fillRect(r()*512,r()*512,1+r()*2,1+r()*2)}
 for(let i=0;i<7;i++){g.fillStyle='rgba('+(22+r()*14|0)+','+(24+r()*14|0)+','+(28+r()*14|0)+','+(.35+r()*.3)+')';g.fillRect(r()*512,r()*512,40+r()*140,30+r()*100)}
 g.strokeStyle='rgba(10,10,12,.55)';g.lineWidth=1.2;
 for(let i=0;i<16;i++){g.beginPath();let x=r()*512,y=r()*512;g.moveTo(x,y);for(let k=0;k<8;k++){x+=(r()-.5)*40;y+=(r()-.5)*40;g.lineTo(x,y)}g.stroke()}
 for(let i=0;i<10;i++){g.fillStyle='rgba(5,5,8,'+(.12+r()*.15)+')';g.beginPath();g.ellipse(r()*512,r()*512,8+r()*30,5+r()*14,r()*3,0,6.3);g.fill()}
 return texOf(c)}
function concreteTex(){const c=cvs(256,256),g=c.getContext('2d'),r=rng(77);
 for(let j=0;j<2;j++)for(let i=0;i<2;i++){const v=138+r()*16|0;g.fillStyle='rgb('+v+','+(v-2)+','+(v-7)+')';g.fillRect(i*128,j*128,128,128)}
 for(let i=0;i<5000;i++){g.fillStyle=r()<.5?'rgba(255,255,255,.05)':'rgba(0,0,0,.07)';g.fillRect(r()*256,r()*256,1+r()*2,1+r()*2)}
 for(let i=0;i<22;i++){g.fillStyle='rgba(40,40,40,.25)';g.beginPath();g.arc(r()*256,r()*256,1+r()*2,0,6.3);g.fill()}
 for(let i=0;i<3;i++){g.fillStyle='rgba(60,55,50,.13)';g.beginPath();g.ellipse(r()*256,r()*256,10+r()*30,6+r()*20,r()*3,0,6.3);g.fill()}
 g.fillStyle='rgba(45,45,45,.55)';g.fillRect(0,0,256,2);g.fillRect(0,127,256,2);g.fillRect(0,0,2,256);g.fillRect(127,0,2,256);
 return texOf(c)}
function grassTex(){const c=cvs(256,256),g=c.getContext('2d'),r=rng(13);
 g.fillStyle='#3f5e2e';g.fillRect(0,0,256,256);
 for(let i=0;i<7000;i++){const k=r();g.fillStyle=k<.4?'rgba(110,140,60,.35)':k<.7?'rgba(30,50,20,.35)':'rgba(140,120,60,.25)';g.fillRect(r()*256,r()*256,1,2+r()*3)}
 return texOf(c)}
function stoneMat(){return new THREE.MeshStandardMaterial({color:'#7a7468',roughness:.95})}
let groundMat,swMat,G3water;
function planeXZ(x0,x1,z0,z1,y,mat,uvs){const g=new THREE.PlaneGeometry(x1-x0,z1-z0).rotateX(-Math.PI/2).translate((x0+x1)/2,y,(z0+z1)/2),uv=g.attributes.uv;
 for(let i=0;i<uv.count;i++)uv.setXY(i,(uv.getX(i)*(x1-x0)+x0)/uvs,(uv.getY(i)*(z1-z0)-z0)/uvs);const m=new THREE.Mesh(g,mat);m.receiveShadow=true;scene.add(m);return m}
function buildGround(){
 groundMat=new THREE.MeshStandardMaterial({map:asphaltTex(),roughness:.92,metalness:0});
 const rx0=RIVER*BS*T,rx1=(RIVER+1)*BS*T,WT=W*T,HT=H*T;
 planeXZ(0,rx0,0,BEACH_Y0,0,groundMat,96);                 // west of the river down to the beach (render/beach.js draws the sand)
 planeXZ(rx1,WT,0,HT,0,groundMat,96);
 // the river, its stone embankments and the bridge decks
 G3water=new THREE.MeshStandardMaterial({color:'#24425a',roughness:.08,metalness:.35});
 planeXZ(rx0,rx1,-200,HT+200,-9,G3water,96);
 const st=stoneMat();
 for(const x of [rx0,rx1]){const m=new THREE.Mesh(new THREE.BoxGeometry(6,10,HT),st);m.position.set(x,-4,HT/2);m.receiveShadow=true;scene.add(m)}
 for(const bj of BRIDGES){const z0=bj*BS*T,z1=z0+64;planeXZ(rx0,rx1,z0,z1,0,groundMat,96);
  const m=new THREE.Mesh(new THREE.BoxGeometry(rx1-rx0,6,70),st);m.position.set((rx0+rx1)/2,-3.05,(z0+z1)/2);m.castShadow=true;scene.add(m)}
 // raised sidewalks and park lawns (one draw call each)
 const sw=[],pk=[];for(let ty=0;ty<H;ty++)for(let tx=0;tx<W;tx++){const t=tile[ty*W+tx];if(t===1)sw.push(tx,ty);else if(t===3)pk.push(tx,ty)}
 const inst=(arr,mat)=>{const n=arr.length/2,m=new THREE.InstancedMesh(new THREE.BoxGeometry(T,SH,T),mat,n),dm=new THREE.Object3D();
  for(let i=0;i<n;i++){dm.position.set(arr[i*2]*T+T/2,SH/2,arr[i*2+1]*T+T/2);dm.updateMatrix();m.setMatrixAt(i,dm.matrix)}m.receiveShadow=true;scene.add(m);return m};
 swMat=new THREE.MeshStandardMaterial({map:concreteTex(),roughness:.95});inst(sw,swMat);
 inst(pk,new THREE.MeshStandardMaterial({map:grassTex(),roughness:1}));
 // road markings: double yellow center lines, zebra crosswalks, stop lines
 const Pp=[],Cc=[],r=rng(99);
 const quad=(x0,z0,x1,z1,col)=>{const y=.05,k=.82+r()*.18;Pp.push(x0,y,z0,x0,y,z1,x1,y,z0,x1,y,z0,x0,y,z1,x1,y,z1);for(let i=0;i<6;i++)Cc.push(col.r*k,col.g*k,col.b*k)};
 const yel=tc('#c9ae4c'),wht=tc('#dadad6');
 for(let ty=0;ty<H;ty++)for(let tx=0;tx<W;tx++){if(tile[ty*W+tx]!==0)continue;const lx_=tx%BS,ly=ty%BS,x=tx*T,z=ty*T;
  if(lx_<2&&ly<2)continue;
  if(ly<2){
   if(ly===1){quad(x,z-1.7,x+T,z-.6,yel);quad(x,z+.6,x+T,z+1.7,yel)}
   if(lx_===2||lx_===BS-1)for(let k=0;k<5;k++)quad(x+6,z+1.6+k*6.2,x+26,z+4.6+k*6.2,wht);
   if(lx_===BS-1&&ly===1)quad(x+1.5,z+2,x+4,z+T-1,wht);
   if(lx_===2&&ly===0)quad(x+28,z+1,x+30.5,z+T-2,wht);
  }else if(lx_<2){
   if(lx_===1){quad(x-1.7,z,x-.6,z+T,yel);quad(x+.6,z,x+1.7,z+T,yel)}
   if(ly===2||ly===BS-1)for(let k=0;k<5;k++)quad(x+1.6+k*6.2,z+6,x+4.6+k*6.2,z+26,wht);
   if(ly===BS-1&&lx_===1)quad(x+2,z+1.5,x+T-1,z+4,wht);
   if(ly===2&&lx_===0)quad(x+1,z+28,x+T-2,z+30.5,wht);
  }}
 const mg=new THREE.BufferGeometry();mg.setAttribute('position',new THREE.Float32BufferAttribute(Pp,3));mg.setAttribute('color',new THREE.Float32BufferAttribute(Cc,3));mg.computeVertexNormals();
 const mk=new THREE.Mesh(mg,new THREE.MeshStandardMaterial({vertexColors:true,roughness:.7,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}));mk.receiveShadow=true;scene.add(mk);
 const far=new THREE.Mesh(new THREE.PlaneGeometry(30000,30000).rotateX(-Math.PI/2).translate(WT/2,-12,HT/2),new THREE.MeshStandardMaterial({color:'#2a2c30',roughness:1}));scene.add(far)}
