/* ======== buildings part 2: every block becomes rows of attached buildings ======== */
const BUCK=new Map();
function bk3(ch,key,uv,col){const k=ch+'|'+key;let a=BUCK.get(k);if(!a){a=new Acc(uv,col);a.key=key;BUCK.set(k,a)}return a}
const chunkOf=(bi,bj)=>(bi/3|0)+','+(bj/3|0);
// one textured wall from corner a to corner b (left to right as seen from outside)
function wall(acc,ax,az,bx,bz,nx,nz,y0,y1,uo,vo,vb){const L=Math.hypot(bx-ax,bz-az),u0=uo,u1=uo+L/TILE_U,v0=vo+(y0-vb)/TILE_V,v1=vo+(y1-vb)/TILE_V;
 acc.quad([ax,y0,az],[bx,y0,bz],[bx,y1,bz],[ax,y1,az],nx,0,nz,[u0,v0,u1,v0,u1,v1,u0,v1])}
const AWN=['#7a1f1f','#1f4a2a','#23305e','#6a4a1a','#333336','#5a1f3a'];
function storeWall(ch,ax,az,bx,bz,nx,nz,o){
 const sa=bk3(ch,'shop',true,false),ta=bk3(ch,'trim',false,true),L=Math.hypot(bx-ax,bz-az),n=Math.max(1,Math.round(L/28));
 for(let i=0;i<n;i++){const t0=i/n,t1=(i+1)/n,v=(o.shopV+(o.mix?i:0))%8,u0=v/8+.002,u1=(v+1)/8-.002;
  sa.quad([ax+(bx-ax)*t0+nx*.05,0,az+(bz-az)*t0+nz*.05],[ax+(bx-ax)*t1+nx*.05,0,az+(bz-az)*t1+nz*.05],[ax+(bx-ax)*t1+nx*.05,STORE,az+(bz-az)*t1+nz*.05],[ax+(bx-ax)*t0+nx*.05,STORE,az+(bz-az)*t0+nz*.05],nx,0,nz,[u0,0,u1,0,u1,1,u0,1])}
 if(o.awn&&L>30){const d=6.5,dx=(bx-ax)/L,dz=(bz-az)/L,g=new THREE.BoxGeometry(L*.9,.5,d);g.rotateX(.38);
  const m=new THREE.Matrix4().makeBasis(new THREE.Vector3(dx,0,dz),new THREE.Vector3(0,1,0),new THREE.Vector3(nx,0,nz));m.setPosition((ax+bx)/2+nx*d*.46,16.6,(az+bz)/2+nz*d*.46);g.applyMatrix4(m);ta.geom(g,o.awn)}}
function fireEscape(ch,ax,az,bx,bz,nx,nz,h,vb){
 const ta=bk3(ch,'trim',false,true),L=Math.hypot(bx-ax,bz-az);if(L<44)return;const dx=(bx-ax)/L,dz=(bz-az)/L,col='#1d1d20';
 const s0=Math.max(0,Math.floor((L/2-14)/BAY))*BAY,w=28,dep=6;
 const at=(t,o,y)=>[ax+dx*t+nx*o,y,az+dz*t+nz*o];
 const B=(t0,o0,y0,t1,o1,y1)=>{const a=at(t0,o0,y0),b=at(t1,o1,y1);ta.box(Math.min(a[0],b[0]),Math.min(a[1],b[1]),Math.min(a[2],b[2]),Math.max(a[0],b[0]),Math.max(a[1],b[1]),Math.max(a[2],b[2]),col)};
 const basis=new THREE.Matrix4().makeBasis(new THREE.Vector3(dx,0,dz),new THREE.Vector3(0,1,0),new THREE.Vector3(nx,0,nz));
 for(let y=vb+FH,k=0;y<h-10;y+=FH,k++){
  B(s0,0,y-.5,s0+w,dep,y);B(s0,dep-.35,y+5,s0+w,dep,y+5.4);B(s0,0,y+5,s0+.35,dep,y+5.4);B(s0+w-.35,0,y+5,s0+w,dep,y+5.4);
  for(const t of [s0,s0+w/3,s0+2*w/3,s0+w-.35])B(t,dep-.35,y,t+.35,dep,y+5.4);
  if(y+FH<h-10){const g=new THREE.BoxGeometry(Math.hypot(14,FH),.45,2.4);g.rotateZ(Math.atan2(FH,14)*(k%2?-1:1));const c=at(s0+w/2,dep*.5,y+FH/2);
   const m=basis.clone();m.setPosition(c[0],c[1],c[2]);g.applyMatrix4(m);ta.geom(g,col)}}
 B(s0+w/2-1.5,dep-1,STORE+2,s0+w/2+1.5,dep-.6,vb+FH)}
function tank(ch,x,y,z){const ta=bk3(ch,'trim',false,true),wd='#6b4a2f';
 ta.geom(new THREE.CylinderGeometry(6,6,11,12).translate(x,y+11.5,z),wd);ta.geom(new THREE.ConeGeometry(6.8,4.5,12).translate(x,y+19.2,z),wd);
 for(const [a,c] of [[-4,-4],[4,-4],[-4,4],[4,4]])ta.box(x+a-.4,y,z+c-.4,x+a+.4,y+6,z+c+.4,'#2a2622')}
/* Windows that stand out of the wall: on brick, brownstone, stone and painted fronts each window in the facade
 texture (render/facades.js: 4 bays x 4 floors per texture) gets a real sill, a lintel and two jambs, placed on the
 texture's window, so the picture and the 3D trim line up. Glass towers get mullion fins and a ledge at each floor.
 They go into their own 'win' meshes (DETAIL_MESHES), which LOW quality hides. */
const DETAIL_MESHES=[];
// window positions inside one bay (BAY wide, FH tall), from the texture's pixels (128 px per bay and per floor)
const WPX=BAY/128,WPY=FH/128,wy=p=>FH*(1-p/128);
// One piece of trim standing out of a wall: t along the wall from corner a, y up, o out from the wall. Only the
// faces that can be seen are made (never the back, against the wall): front, the two ends, and the top and/or bottom.
function wallBox(acc,ax,az,dx,dz,nx,nz,t0,t1,y0,y1,o0,o1,col,top,bottom){
 const P3=(t,y,o)=>[ax+dx*t+nx*o,y,az+dz*t+nz*o];
 acc.quad(P3(t0,y0,o1),P3(t1,y0,o1),P3(t1,y1,o1),P3(t0,y1,o1),nx,0,nz,null,col);                       // front
 acc.quad(P3(t0,y0,o0),P3(t0,y0,o1),P3(t0,y1,o1),P3(t0,y1,o0),-dx,0,-dz,null,col);                     // ends
 acc.quad(P3(t1,y0,o1),P3(t1,y0,o0),P3(t1,y1,o0),P3(t1,y1,o1),dx,0,dz,null,col);
 if(top)acc.quad(P3(t0,y1,o1),P3(t1,y1,o1),P3(t1,y1,o0),P3(t0,y1,o0),0,1,0,null,col);
 if(bottom)acc.quad(P3(t0,y0,o0),P3(t1,y0,o0),P3(t1,y0,o1),P3(t0,y0,o1),0,-1,0,null,col)}
const TRIM_FLOORS=5;                               // full window trim this many floors up; higher, a sill and a lintel only
function windowTrim(ch,ax,az,bx,bz,nx,nz,ys,h,vb,f){
 const acc=bk3(ch,'win',false,true),L=Math.hypot(bx-ax,bz-az),dx=(bx-ax)/L,dz=(bz-az)/L;
 if(f.k==='glass'||f.k==='grid'){const half=f.k==='grid'?1.6:.35,dep=f.k==='grid'?1.1:.9;
  for(let t=BAY;t<L-1;t+=BAY)wallBox(acc,ax,az,dx,dz,nx,nz,t-half,t+half,ys,h-1,0,dep,f.trim,true,false);     // mullion fins
  for(let y=vb+FH;y<h-4;y+=FH)wallBox(acc,ax,az,dx,dz,nx,nz,.3,L-.3,y-2.6,y-1.2,0,.7,f.trim,true,true);        // a ledge at each floor
  return}
 for(let y=vb,fl=0;y+FH<=h;y+=FH,fl++){if(y<ys-1)continue;const full=fl<TRIM_FLOORS;
  for(let t=0;t+BAY<=L+.01;t+=BAY){
   wallBox(acc,ax,az,dx,dz,nx,nz,t+30*WPX,t+98*WPX,wy(111)+y,wy(104)+y,0,1.2,f.lint,true,false);             // sill
   wallBox(acc,ax,az,dx,dz,nx,nz,t+28*WPX,t+100*WPX,wy(26)+y,wy(14)+y,0,.9,f.lint,full,true);                // lintel
   if(!full)continue;
   wallBox(acc,ax,az,dx,dz,nx,nz,t+33*WPX,t+37*WPX,wy(104)+y,wy(26)+y,0,.5,f.frame,false,false);             // jambs
   wallBox(acc,ax,az,dx,dz,nx,nz,t+91*WPX,t+95*WPX,wy(104)+y,wy(26)+y,0,.5,f.frame,false,false)}}}
// Each frame: the trim is drawn only in the neighbourhood chunks near the camera (it is too small to see further off).
const DETAIL_FAR=700;
function syncDetail(){if(PERF.level===0)return;const c=camera.position;
 for(const m of DETAIL_MESHES){const b=m.geometry.boundingSphere;m.visible=Math.hypot(b.center.x-c.x,b.center.z-c.z)<b.radius+DETAIL_FAR}}
function building(ch,x0,z0,x1,z1,h,st,ext,o){
 const fa=bk3(ch,'f'+st,true,false),ta=bk3(ch,'trim',false,true),f=FAC[st],base=o.base||0,uo=(BR()*4|0)*.25,vo=(BR()*4|0)*.25,vb=o.shops?STORE:base;
 const SIDES=[['s',x0,z1,x1,z1,0,1],['n',x1,z0,x0,z0,0,-1],['e',x1,z1,x1,z0,1,0],['w',x0,z0,x0,z1,-1,0]];
 const glassy=f.k==='glass'||f.k==='grid',tc2=f.trim;
 let fireDone=false;
 for(const [k,ax,az,bx,bz,nx,nz] of SIDES){const ex=ext[k],ys=o.shops&&ex?STORE:base;
  wall(fa,ax,az,bx,bz,nx,nz,ys,h,uo,vo,vb);
  if(!ex)continue;
  windowTrim(ch,ax,az,bx,bz,nx,nz,ys,h,vb,f);
  if(o.shops){storeWall(ch,ax,az,bx,bz,nx,nz,o);const b=[bx+nx*1.2,bz+nz*1.2];
   ta.box(Math.min(ax,b[0]),STORE-.6,Math.min(az,b[1]),Math.max(ax,b[0]),STORE+1.4,Math.max(az,b[1]),tc2)}
  if(!glassy){ // top cornice
   const c=2.2,a=[ax,az],b=[bx+nx*c,bz+nz*c];ta.box(Math.min(a[0],b[0])-Math.abs(nz)*c,h-3.2,Math.min(a[1],b[1])-Math.abs(nx)*c,Math.max(a[0],b[0])+Math.abs(nz)*c,h+.8,Math.max(a[1],b[1])+Math.abs(nx)*c,tc2)}
  if(o.fire&&!fireDone&&Math.abs(nz)>0){fireEscape(ch,ax,az,bx,bz,nx,nz,h,vb);fireDone=true}
  if(o.ac){const L=Math.hypot(bx-ax,bz-az),dx=(bx-ax)/L,dz=(bz-az)/L;
   for(let y=vb,fl=0;y<h-FH;y+=FH,fl++)for(let t=BAY/2;t<L-4;t+=BAY)if(BR()<.08){const px=ax+dx*t,pz=az+dz*t,q=[px-dx*2.2,pz-dz*2.2],r=[px+dx*2.2+nx*2.6,pz+dz*2.2+nz*2.6];
    ta.box(Math.min(q[0],r[0]),y+4.2,Math.min(q[1],r[1]),Math.max(q[0],r[0]),y+7.4,Math.max(q[1],r[1]),'#b8b6b0')}}}
 // roof with parapet and clutter
 const ra=bk3(ch,'roof',true,false);ra.quad([x0,h,z1],[x1,h,z1],[x1,h,z0],[x0,h,z0],0,1,0,[x0/64,z1/64,x1/64,z1/64,x1/64,z0/64,x0/64,z0/64]);
 const pc=glassy?shade(f.trim,.8):'#6b6a66';
 ta.box(x0,h,z0,x1,h+2,z0+1.2,pc);ta.box(x0,h,z1-1.2,x1,h+2,z1,pc);ta.box(x0,h,z0,x0+1.2,h+2,z1,pc);ta.box(x1-1.2,h,z0,x1,h+2,z1,pc);
 const w=x1-x0,d=z1-z0;
 if(w>30&&d>30){if(o.tank)tank(ch,x0+w*(.25+BR()*.5),h,z0+d*(.25+BR()*.5));
  if(BR()<.6){const bx=x0+6+BR()*(w-26),bz=z0+6+BR()*(d-24);ta.box(bx,h,bz,bx+14,h+11,bz+12,'#8a8680')}
  if(BR()<.7){const bx=x0+4+BR()*(w-14),bz=z0+4+BR()*(d-12);ta.box(bx,h,bz,bx+7,h+4,bz+6,'#a8a8a4')}}}
function splitRow(L){const out=[];let s=0;while(L-s>=80){const w=[40,48,56,64,72,80][BR()*6|0];out.push(w);s+=w}if(L-s>0){if(L-s<40&&out.length)out[out.length-1]+=L-s;else out.push(L-s)}return out}
function districtOf(b){const {bi,bj}=b;if(Math.hypot(bi-5.5,bj-5)<2.6)return'mid';if(bi>RIVER)return'queens';if(bj>=BROOKLYN)return'bk';if(bj>=9&&bi<=3)return'fin';if(bj<=1)return'bronx';return'man'}
function walkup(dist){const r=BR(),p=a=>a[BR()*a.length|0];
 if(dist==='bk')return[3+(r*3|0),p([3,3,1,0,2])];if(dist==='queens')return[2+(r*3|0),p([0,1,2,6])];if(dist==='bronx')return[5+(r*3|0),p([0,1,2,5])];return[4+(r*5|0),p([0,1,2,3,4,5,6])]}
// alley: the block has an alley one tile wide just south of the middle (core/world.js), so the south row is shallower
function rowOfBuildings(ch,dist,x0,z0,L,north,alley){let x=x0;const zA=north?z0:z0+L/2+(alley?T:0),zB=north?z0+L/2:z0+L,ws=splitRow(L);
 ws.forEach((w,i)=>{let [fl,st]=walkup(dist);if(dist==='man'&&BR()<.15){fl=10+(BR()*8|0);st=[4,5,9,6][BR()*4|0]}
  const h=STORE+fl*FH+3,brick=FAC[st].k==='brick'||FAC[st].k==='brown';
  building(ch,x,zA,x+w,zB,h,st,{n:north,s:!north,w:i===0,e:i===ws.length-1},{shops:dist!=='queens'||BR()<.5,shopV:BR()*8|0,mix:BR()<.5,awn:BR()<.4?AWN[BR()*AWN.length|0]:null,fire:brick&&fl<=9&&BR()<.75,tank:fl<=12&&BR()<.55,ac:true});
  x+=w})}
function towerBlock(ch,x0,z0,L,dist){
 const podH=STORE+3*FH+3,st=[7,8,9,4,5][BR()*5|0];
 building(ch,x0,z0,x0+L,z0+L,podH,[4,5,6][BR()*3|0],{n:1,s:1,e:1,w:1},{shops:true,shopV:BR()*8|0,mix:true});
 const two=BR()<.35,towers=two?[[x0+24,z0+16,x0+L-24,z0+L/2-12],[x0+24,z0+L/2+12,x0+L-24,z0+L-16]]:[[x0+28,z0+28,x0+L-28,z0+L-28]];
 for(let [ax,az,ex,ez] of towers){let towerH=(dist==='mid'?380:300)+BR()*(dist==='mid'?340:220);if(two)towerH*=.75;let y=podH;const tiers=1+(BR()*3|0);
  for(let t=0;t<tiers;t++){const top=t===tiers-1?towerH:y+(towerH-y)*(.55+BR()*.2);building(ch,ax,az,ex,ez,top,st,{n:1,s:1,e:1,w:1},{base:y});y=top;const ins=14+BR()*14;ax+=ins;az+=ins;ex-=ins;ez-=ins;if(ex-ax<50)break}
  if(BR()<.5)addSpire((ax+ex)/2,y+2,(az+ez)/2,40+BR()*60,2.4)}}
function addSpire(x,y,z,h,r,mat){addM(new THREE.CylinderGeometry(r*.4,r,h,8),mat||spireM,x,y+h/2,z);addM(new THREE.SphereGeometry(r*.9,6,6),beacM,x,y+h+r*.6,z,false)}
function tieredSpecial(ch,x0,z0,L,st,podH,tiers){building(ch,x0,z0,x0+L,z0+L,podH,st,{n:1,s:1,e:1,w:1},{shops:true,shopV:BR()*8|0,mix:true});
 let y=podH;for(const [ins,top] of tiers){building(ch,x0+ins,z0+ins,x0+L-ins,z0+L-ins,top,st,{n:1,s:1,e:1,w:1},{base:y});y=top}return y}
function landmark(ch,k,x0,z0,L){const cx=x0+L/2,cz=z0+L/2;
 if(k==='esb'){let y=tieredSpecial(ch,x0,z0,L,4,STORE+5*FH+3,[[30,470],[52,600],[70,680]]);addM(new THREE.BoxGeometry(60,40,60),crownM,cx,y+20,cz);addM(new THREE.BoxGeometry(36,30,36),crownM,cx,y+55,cz);addSpire(cx,y+70,cz,120,6)}
 else if(k==='chrysler'){let y=tieredSpecial(ch,x0,z0,L,4,STORE+5*FH+3,[[40,520],[62,600]]);for(let i=0;i<6;i++){const w=78-i*11;addM(new THREE.BoxGeometry(w,20,w),spireM,cx,y+10,cz);y+=20}addSpire(cx,y,cz,100,4)}
 else if(k==='wtc'){const towerH=860,g=new THREE.CylinderGeometry(52,112,towerH,4,1);g.rotateY(Math.PI/4);const uv=g.attributes.uv;for(let i=0;i<10;i++)uv.setXY(i,uv.getX(i)*Math.round(4*158/TILE_U),uv.getY(i)*towerH/TILE_V);
  const m=new THREE.Mesh(g,[FMAT[7],roofMat2,roofMat2]);m.position.set(cx,towerH/2,cz);m.castShadow=m.receiveShadow=true;scene.add(m);addSpire(cx,towerH,cz,170,5)}
 else if(k==='woolworth'){let y=tieredSpecial(ch,x0,z0,L,4,STORE+8*FH+3,[[72,520]]);addM(new THREE.ConeGeometry(80,90,4).rotateY(Math.PI/4),copperM,cx,y+45,cz);addSpire(cx,y+90,cz,30,2)}
 else if(k==='round'){building(ch,x0,z0,x0+L,z0+L,STORE+2*FH+3,5,{n:1,s:1,e:1,w:1},{shops:true,shopV:BR()*8|0,mix:true});const towerH=480,g=new THREE.CylinderGeometry(100,100,towerH,36),uv=g.attributes.uv;
  for(let i=0;i<74;i++)uv.setXY(i,uv.getX(i)*Math.round(2*Math.PI*100/TILE_U),uv.getY(i)*towerH/TILE_V);const m=new THREE.Mesh(g,[FMAT[8],roofMat2,roofMat2]);m.position.set(cx,towerH/2,cz);m.castShadow=m.receiveShadow=true;scene.add(m);addSpire(cx,towerH,cz,50,3)}}
let TSQ=null;
function tsBlock(ch,x0,z0,L){TSQ={x0,z0,L};building(ch,x0,z0,x0+L,z0+L,STORE+5*FH+3,8,{n:1,s:1,e:1,w:1},{shops:true,shopV:3,mix:true});
 building(ch,x0+30,z0+30,x0+L/2-6,z0+L-30,440,8,{n:1,s:1,e:1,w:1},{base:STORE+5*FH+3});building(ch,x0+L/2+6,z0+40,x0+L-30,z0+L-40,330,7,{n:1,s:1,e:1,w:1},{base:STORE+5*FH+3})}
const LM={};
for(const [bi,bj,k] of LANDMARKS){const b=blocks[bj*BW+bi];if(b&&b.kind==='bld')LM[bj*BW+bi]=k}
function buildCity(){makeMats();
 for(const b of blocks){if(b.kind==='water'||b.kind==='park'||b.kind==='plaza'||b.kind==='beach')continue;
  const ch=chunkOf(b.bi,b.bj),x0=(b.bi*BS+3)*T,z0=(b.bj*BS+3)*T,L=(BS-4)*T,dist=districtOf(b);
  if(b.kind==='ts'){tsBlock(ch,x0,z0,L);continue}
  const lm=LM[b.bj*BW+b.bi];if(lm){landmark(ch,lm,x0,z0,L);continue}
  if(!b.alley&&((dist==='mid'&&BR()<.75)||(dist==='fin'&&BR()<.55)||(dist==='man'&&BR()<.08)))towerBlock(ch,x0,z0,L,dist);
  else{rowOfBuildings(ch,dist,x0,z0,L,true,b.alley);rowOfBuildings(ch,dist,x0,z0,L,false,b.alley)}}
 for(const a of BUCK.values()){const k=a.key,m=a.mesh(k==='trim'||k==='win'?trimMat:k==='roof'?roofMat2:k==='shop'?shopMat:FMAT[+k.slice(1)]);if(m&&k==='win'){m.visible=false;DETAIL_MESHES.push(m)}}}     // window trim starts hidden; syncDetail shows what is near
