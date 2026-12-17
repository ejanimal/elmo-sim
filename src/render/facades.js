/* ======== buildings part 1: facade textures, shop signs, roof, and a fast geometry collector ======== */
const FH=21,BAY=14,STORE=24;        // one floor = 21 units (~3 m), one window bay = 14 units, shop floor = 24 units
const TILE_U=4*BAY,TILE_V=4*FH;     // one facade texture = 4 bays wide, 4 floors tall
const BR=rng(9001);
const WARM=['#ffd890','#ffe3a8','#ffcf7a','#ffc070','#fff0cc'];
const FAC=[
 {k:'brick',wall:'#8a4636',mort:'#b9a99a',frame:'#e8e4dc',lint:'#cfc6b4',trim:'#d6cfc0'},
 {k:'brick',wall:'#6e3f2e',mort:'#a89888',frame:'#1e1e20',lint:'#b8ad98',trim:'#c9c0b0'},
 {k:'brick',wall:'#a8875e',mort:'#d6c8b0',frame:'#2a2a2c',lint:'#e0d6c0',trim:'#e2dbcc'},
 {k:'brown',wall:'#5c4334',frame:'#1c1a18',lint:'#7a6150',trim:'#4d382b'},
 {k:'stone',wall:'#c9bea6',frame:'#3a3a3a',lint:'#ddd4c0',trim:'#b8ac94'},
 {k:'stone',wall:'#8f9092',frame:'#2a2a2c',lint:'#a8a9ab',trim:'#7a7b7d'},
 {k:'paint',wall:'#d6ccb4',frame:'#f4f1ea',lint:'#ebe4d4',trim:'#efe9dc'},
 {k:'glass',wall:'#6a8aa6',glass:'#2b4560',trim:'#9aa6b2'},
 {k:'glass',wall:'#3b4450',glass:'#1a222c',trim:'#5c6570'},
 {k:'grid',wall:'#e2e2de',glass:'#34465a',trim:'#cfcfcb'}];
function facadeTex(f,k){
 const a=cvs(512,512),b=cvs(512,512),g=a.getContext('2d'),e=b.getContext('2d'),r=rng(k*131+7);
 e.fillStyle='#000';e.fillRect(0,0,512,512);g.fillStyle=f.wall;g.fillRect(0,0,512,512);
 if(f.k==='brick'){g.fillStyle=f.mort;g.globalAlpha=.5;for(let y=0;y<512;y+=5)g.fillRect(0,y,512,1);for(let y=0,row=0;y<512;y+=5,row++)for(let x=(row%2)*7;x<512;x+=14)g.fillRect(x,y,1,5);g.globalAlpha=1;
  for(let i=0;i<2600;i++){g.fillStyle=r()<.5?'rgba(255,255,255,.07)':'rgba(0,0,0,.1)';g.fillRect((r()*37|0)*14+((r()*2|0)*7),(r()*102|0)*5+1,13,4)}}
 else{for(let i=0;i<6000;i++){g.fillStyle=r()<.5?'rgba(255,255,255,.04)':'rgba(0,0,0,.05)';g.fillRect(r()*512,r()*512,1+r()*3,1+r()*2)}
  if(f.k==='stone'||f.k==='brown'){g.fillStyle='rgba(0,0,0,.13)';for(let y=0;y<512;y+=32)g.fillRect(0,y,512,1)}}
 for(let i=0;i<45;i++){g.fillStyle='rgba(30,25,20,'+(.03+r()*.05)+')';g.fillRect(r()*512,r()*512,2+r()*6,30+r()*120)}
 const glassy=f.k==='glass'||f.k==='grid';
 for(let fl=0;fl<4;fl++)for(let bay=0;bay<4;bay++){
  const x=bay*128,y=fl*128,lit=r()<.36,wc=r(),warm=WARM[r()*5|0];
  const inside=wc<.25?'#2a3038':wc<.45?'#3a3226':wc<.6?'#4f4234':wc<.7?'#5a322c':wc<.8?'#30425a':'#1c2026';
  if(glassy){
   const gr=g.createLinearGradient(0,y+10,0,y+112);gr.addColorStop(0,'#a9bccc');gr.addColorStop(.4,f.glass);gr.addColorStop(1,shade(f.glass,.75));
   g.fillStyle=gr;g.fillRect(x+2,y+10,124,102);g.fillStyle=f.trim;g.fillRect(x,y,128,10);g.fillRect(x,y+112,128,16);g.fillRect(x,y,3,128);g.fillRect(x+63,y+10,2,102);
   if(f.k==='grid'){g.fillStyle=f.wall;g.fillRect(x,y,14,128);g.fillRect(x+114,y,14,128)}
   if(lit){e.fillStyle=warm;e.globalAlpha=.85;e.fillRect(x+3,y+11,60,100);e.fillRect(x+66,y+11,58,100);e.globalAlpha=1}
  }else{
   g.fillStyle=f.lint;g.fillRect(x+28,y+16,72,10);g.fillRect(x+30,y+104,68,7);
   g.fillStyle='rgba(0,0,0,.25)';g.fillRect(x+30,y+111,68,3);
   g.fillStyle=f.frame;g.fillRect(x+36,y+26,56,78);
   for(const yy of [y+30,y+68]){const gr=g.createLinearGradient(0,yy,0,yy+32);gr.addColorStop(0,'#93a6b8');gr.addColorStop(.4,inside);gr.addColorStop(1,shade(inside,.65));g.fillStyle=gr;g.fillRect(x+40,yy,48,32)}
   if(wc>.45&&wc<.8){g.fillStyle='rgba(230,220,200,.32)';for(let s=0;s<7;s++)g.fillRect(x+40,y+30+s*5,48,2)}
   if(wc>.8){g.fillStyle='rgba(180,60,50,.45)';g.fillRect(x+40,y+30,14,70);g.fillRect(x+74,y+30,14,70)}
   if(lit){e.fillStyle=warm;e.fillRect(x+40,y+30,48,32);e.fillRect(x+40,y+68,48,32);if(wc>.45&&wc<.8){e.fillStyle='rgba(0,0,0,.4)';for(let s=0;s<7;s++)e.fillRect(x+40,y+30+s*5,48,2)}}
  }}
 const t1=texOf(a),t2=texOf(b);return[t1,t2]}
const SHOPS=['DELI','PIZZA','LAUNDROMAT','PHARMACY','BAR & GRILL','HARDWARE','CAFE','BAGELS','LIQUORS','BODEGA','SHOES','NAIL SALON','DINER','BOOKS','FLOWERS','WINE & SPIRITS'];
function shopAtlas(){
 const a=cvs(2048,256),b=cvs(2048,256),g=a.getContext('2d'),e=b.getContext('2d'),r=rng(404);e.fillStyle='#000';e.fillRect(0,0,2048,256);
 const sc=['#7a1f1f','#1f3f6a','#1f5a3a','#3a2a1a','#5a1f5a','#141414','#8a5a1a','#2a4a5a'];
 for(let i=0;i<8;i++){const x=i*256,name=SHOPS[i*2+(r()<.5?0:1)];
  g.fillStyle=sc[i];g.fillRect(x,0,256,58);g.fillStyle='rgba(255,255,255,.1)';g.fillRect(x,0,256,5);
  g.font='bold 32px "Arial Narrow",Arial,sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillStyle='#f4efe2';g.fillText(name,x+128,31);
  e.font=g.font;e.textAlign='center';e.textBaseline='middle';e.fillStyle='#ffe2a8';e.fillText(name,x+128,31);
  g.fillStyle='#1b1b1d';g.fillRect(x,58,256,198);
  const door=i%3===0,n=door?2:3,pw=door?78:76;
  for(let p=0;p<n;p++){const px=x+6+p*(pw+6);const gr=g.createLinearGradient(0,66,0,236);gr.addColorStop(0,'#a3b3c1');gr.addColorStop(.3,'#4a5560');gr.addColorStop(1,'#1d2228');g.fillStyle=gr;g.fillRect(px,66,pw,168);
   // stocked shelves seen through the glass: three shelves of boxes, cans and bottles in muted colours
   for(const sy of [128,170,212]){g.fillStyle='rgba(15,15,17,.7)';g.fillRect(px+3,sy,pw-6,3);
    for(let ix=px+5;ix<px+pw-9;){const w=3+r()*6,h=7+r()*(sy===128?14:20),gap=r()<.15?6:1;
     g.fillStyle='hsl('+(r()*360|0)+','+(20+r()*35|0)+'%,'+(22+r()*34|0)+'%)';g.fillRect(ix,sy-h,w,h);
     g.fillStyle='rgba(255,255,255,.12)';g.fillRect(ix,sy-h,1,h);ix+=w+gap}}
   // glare on the glass: a soft diagonal streak of sky
   g.save();g.beginPath();g.rect(px,66,pw,168);g.clip();g.fillStyle='rgba(220,230,240,.1)';g.beginPath();g.moveTo(px+pw*.2,66);g.lineTo(px+pw*.55,66);g.lineTo(px+pw*.05,234);g.lineTo(px-pw*.3,234);g.fill();g.restore()
   e.fillStyle='rgba(255,214,150,.85)';e.fillRect(px,66,pw,168)}
  if(door){const dx=x+176;g.fillStyle='#3a2a1c';g.fillRect(dx,66,72,190);g.fillStyle='#55606a';g.fillRect(dx+10,78,52,110);e.fillStyle='rgba(255,214,150,.7)';e.fillRect(dx+10,78,52,110)}
  g.fillStyle='#3a3836';g.fillRect(x,234,256,22)}
 return[new THREE.CanvasTexture(a),new THREE.CanvasTexture(b)]}
function roofTex(){const c=cvs(256,256),g=c.getContext('2d'),r=rng(55);g.fillStyle='#4e4f52';g.fillRect(0,0,256,256);
 for(let i=0;i<6000;i++){g.fillStyle=r()<.5?'rgba(255,255,255,.06)':'rgba(0,0,0,.1)';g.fillRect(r()*256,r()*256,1+r()*2,1+r()*2)}
 for(let i=0;i<5;i++){g.fillStyle='rgba(20,20,22,.3)';g.fillRect(r()*256,r()*256,30+r()*80,20+r()*60)}return texOf(c)}
let FMAT,shopMat,roofMat2,trimMat;const winMats=[];
const crownM=new THREE.MeshStandardMaterial({color:'#ddd6c2',emissive:new THREE.Color('#ffd28a'),emissiveIntensity:0,roughness:.5,metalness:.3});
const spireM=new THREE.MeshStandardMaterial({color:'#c9ced6',roughness:.25,metalness:.85});
const copperM=new THREE.MeshStandardMaterial({color:'#4aa08a',roughness:.6,metalness:.2});
const beacM=new THREE.MeshBasicMaterial({color:'#ff2a2a'});
function makeMats(){
 FMAT=FAC.map((f,k)=>{const [m,e]=facadeTex(f,k),gl=f.k==='glass'||f.k==='grid';const mt=new THREE.MeshStandardMaterial({map:m,emissive:new THREE.Color('#ffffff'),emissiveMap:e,emissiveIntensity:0,roughness:gl?.15:.9,metalness:gl?.5:0});winMats.push(mt);return mt});
 const [s,se]=shopAtlas();shopMat=new THREE.MeshStandardMaterial({map:s,emissive:new THREE.Color('#ffffff'),emissiveMap:se,emissiveIntensity:.25,roughness:.45});
 roofMat2=new THREE.MeshStandardMaterial({map:roofTex(),roughness:.95});trimMat=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.8})}

// Collects triangles for one material, then becomes one mesh.
class Acc{constructor(uv,col){this.p=[];this.n=[];this.u=uv?[]:null;this.c=col?[]:null}
 quad(a,b,c,d,nx,ny,nz,uv,col){this.p.push(...a,...b,...c,...a,...c,...d);for(let i=0;i<6;i++)this.n.push(nx,ny,nz);
  if(this.u)this.u.push(uv[0],uv[1],uv[2],uv[3],uv[4],uv[5],uv[0],uv[1],uv[4],uv[5],uv[6],uv[7]);
  if(this.c){const k=tc(col);for(let i=0;i<6;i++)this.c.push(k.r,k.g,k.b)}}
 box(x0,y0,z0,x1,y1,z1,col){const U=[0,0,1,0,1,1,0,1];
  this.quad([x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1],0,0,1,U,col);this.quad([x1,y0,z0],[x0,y0,z0],[x0,y1,z0],[x1,y1,z0],0,0,-1,U,col);
  this.quad([x1,y0,z1],[x1,y0,z0],[x1,y1,z0],[x1,y1,z1],1,0,0,U,col);this.quad([x0,y0,z0],[x0,y0,z1],[x0,y1,z1],[x0,y1,z0],-1,0,0,U,col);
  this.quad([x0,y1,z1],[x1,y1,z1],[x1,y1,z0],[x0,y1,z0],0,1,0,U,col)}
 geom(g,col){g=g.index?g.toNonIndexed():g;const p=g.attributes.position,n=g.attributes.normal,k=tc(col);
  for(let i=0;i<p.count;i++){this.p.push(p.getX(i),p.getY(i),p.getZ(i));this.n.push(n.getX(i),n.getY(i),n.getZ(i));if(this.c)this.c.push(k.r,k.g,k.b);if(this.u)this.u.push(0,0)}}
 mesh(mat){if(!this.p.length)return null;const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(this.p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(this.n,3));
  if(this.u)g.setAttribute('uv',new THREE.Float32BufferAttribute(this.u,2));if(this.c)g.setAttribute('color',new THREE.Float32BufferAttribute(this.c,3));
  g.computeBoundingSphere();const m=new THREE.Mesh(g,mat);m.castShadow=true;m.receiveShadow=true;scene.add(m);return m}}
