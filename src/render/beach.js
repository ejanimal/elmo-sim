/* ======== the beach at Coney Island: sand, the sea with rolling waves and foam, towels and umbrellas ========
   The sea's surface moves in the vertex shader with the same waves as the simulation (sim/beach.js WAVES, waveH),
   so swimmers bob on the waves you see. The fragment shader adds fine ripples to the light, foam on the crests,
   lines of breaking surf rolling in, and a band of swash where the water runs up the sand. */
let seaMat=null,ringPool=[];
const SEA_EAST=W*T+4000,SEA_WEST=-2500,SEA_SOUTH=SEA_Y+SEA_REACH+4000;

function sandTex(){const c=cvs(256,256),g=c.getContext('2d'),r=rng(515);
 g.fillStyle='#d8c39a';g.fillRect(0,0,256,256);
 for(let i=0;i<14000;i++){const k=r();g.fillStyle=k<.45?'rgba(255,248,230,.28)':k<.85?'rgba(120,96,60,.22)':'rgba(70,60,50,.35)';g.fillRect(r()*256,r()*256,1,1)}
 g.strokeStyle='rgba(150,120,80,.18)';g.lineWidth=2;          // wind ripples
 for(let y=4;y<256;y+=9){g.beginPath();g.moveTo(0,y);for(let x=0;x<=256;x+=16)g.lineTo(x,y+Math.sin(x*.05+y)*2.5);g.stroke()}
 for(let i=0;i<40;i++){g.fillStyle='rgba(110,90,60,.25)';g.beginPath();g.ellipse(r()*256,r()*256,1.5+r()*2,1+r()*1.5,r()*3,0,6.3);g.fill()}   // footprints
 return texOf(c)}
function plankTex(){const c=cvs(256,128),g=c.getContext('2d'),r=rng(616);
 for(let y=0;y<128;y+=16){const v=110+r()*40|0;g.fillStyle=`rgb(${v},${v*.72|0},${v*.5|0})`;g.fillRect(0,y,256,15);
  g.fillStyle='rgba(30,20,12,.8)';g.fillRect(0,y+15,256,1);
  for(let i=0;i<30;i++){g.fillStyle='rgba(40,25,15,.18)';g.fillRect(r()*256,y+r()*14,20+r()*60,1)}
  g.fillStyle='rgba(20,20,20,.6)';for(let x=8;x<256;x+=64){g.fillRect(x,y+3,2,2);g.fillRect(x,y+10,2,2)}}
 return texOf(c)}

// The sea's material: a standard (lit, reflective) material whose shader we extend.
function makeSeaMat(){
 const m=new THREE.MeshStandardMaterial({color:'#1d5368',roughness:.12,metalness:.25,transparent:true});
 const U={uTime:{value:0},uW:{value:WAVES.map(([a,amp,len])=>new THREE.Vector4(Math.cos(a),Math.sin(a),amp,len))},
  uSp:{value:WAVES.map(w=>w[3])},uSeaY:{value:SEA_Y},uLevel:{value:SEA_LEVEL},uX1:{value:BEACH_X1},uHT:{value:H*T}};
 const head=`uniform float uTime,uSeaY,uLevel,uX1,uHT;uniform vec4 uW[4];uniform float uSp[4];varying vec2 vWp;varying float vH;
float shoreDamp(float y){return clamp((y-uSeaY+12.)/110.,.25,1.);}\n`;
 m.onBeforeCompile=sh=>{Object.assign(sh.uniforms,U);
  sh.vertexShader=head+sh.vertexShader.replace('#include <begin_vertex>',`vec3 transformed=vec3(position);
   float h=0.;for(int i=0;i<4;i++){float k=6.2831853/uW[i].w;h+=uW[i].z*sin(k*(dot(uW[i].xy,position.xz)-uSp[i]*uTime));}
   h*=shoreDamp(position.z);transformed.y=uLevel+h;vWp=position.xz;vH=h;`);
  sh.fragmentShader=head+sh.fragmentShader
   .replace('#include <normal_fragment_begin>',`float faceDirection=gl_FrontFacing?1.:-1.;
    // the slope of every wave at this pixel, plus two short ripples, gives the normal the light sees
    vec2 dh=vec2(0.);float dm=shoreDamp(vWp.y);
    for(int i=0;i<4;i++){float k=6.2831853/uW[i].w;dh+=uW[i].z*k*cos(k*(dot(uW[i].xy,vWp)-uSp[i]*uTime))*uW[i].xy*dm;}
    dh+=.05*vec2(cos(vWp.x*.61+uTime*2.3),cos(vWp.y*.53-uTime*1.9))+.035*vec2(cos(dot(vWp,vec2(.9,.7))+uTime*3.1));
    vec3 nW=normalize(vec3(-dh.x,1.,-dh.y));vec3 normal=normalize((viewMatrix*vec4(nW,0.)).xyz);vec3 geometryNormal=normal;`)
   .replace('#include <color_fragment>',`#include <color_fragment>
    if(vWp.x>uX1-3.&&vWp.y<uHT)discard;                 // the river's mouth is the river, not the sea
    float s=vWp.y-uSeaY;                                // distance out from the waterline
    vec3 shallow=vec3(.22,.55,.55),deep=vec3(.07,.24,.33);
    diffuseColor.rgb=mix(shallow,deep,smoothstep(10.,260.,s))*(.85+.3*vH);
    float n=sin(vWp.x*.13+uTime*.7)*sin(vWp.y*.17-uTime*.5);
    float swash=1.-smoothstep(0.,10.+7.*sin(vWp.x*.031+uTime*1.25)+3.*n,s);                     // where the wave runs up the sand
    float surf=smoothstep(.82,1.,sin(s*.07+uTime*1.15+sin(vWp.x*.013)*.8))*(1.-smoothstep(15.,140.,s))*(.6+.4*n);   // breaking lines
    float crest=smoothstep(.62,.95,vH)*(.5+.5*n);
    float foam=clamp(max(swash,max(surf,crest)),0.,1.);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.93,.96,.97),foam*.9);
    diffuseColor.a=mix(mix(.5,.93,smoothstep(0.,70.,s)),1.,foam*.8);`)
   .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\n roughnessFactor=mix(roughnessFactor,.85,foam);')};
 m.userData.U=U;return m}

// A big flat grid in world coordinates (the shader moves it).
function seaGrid(x0,x1,z0,z1,cell){const g=new THREE.PlaneGeometry(x1-x0,z1-z0,Math.max(1,Math.round((x1-x0)/cell)),Math.max(1,Math.round((z1-z0)/cell)));
 g.rotateX(-Math.PI/2);g.translate((x0+x1)/2,0,(z0+z1)/2);g.computeBoundingSphere();g.boundingSphere.radius+=4;                 // room for the waves; off screen, not drawn at all
 const m=new THREE.Mesh(g,seaMat);m.receiveShadow=true;scene.add(m);return m}

function buildBeach(){
 const r=rng(717),sx0=SEA_WEST,sx1=BEACH_X1,sz0=BEACH_Y0,sz1=SEA_Y+SEA_REACH+400;
 // the sand, sloping down into the sea; wet and darker near the waterline
 const sg=new THREE.PlaneGeometry(sx1-sx0,sz1-sz0,120,90).rotateX(-Math.PI/2).translate((sx0+sx1)/2,0,(sz0+sz1)/2);
 const pos=sg.attributes.position,uv=sg.attributes.uv,col=new Float32Array(pos.count*3);
 for(let i=0;i<pos.count;i++){const x=pos.getX(i),z=pos.getZ(i);
  pos.setY(i,beachY(z)+(z<SEA_Y?Math.sin(x*.07)*Math.sin(z*.11)*.12:0));uv.setXY(i,x/90,z/90);
  const wet=clamp(1-(SEA_Y-z)/26,0,1),k=1-.42*wet;col[i*3]=k;col[i*3+1]=k*.98;col[i*3+2]=k*.95}
 sg.setAttribute('color',new THREE.BufferAttribute(col,3));sg.computeVertexNormals();
 const sand=new THREE.Mesh(sg,new THREE.MeshStandardMaterial({map:sandTex(),vertexColors:true,roughness:1}));sand.receiveShadow=true;scene.add(sand);
 // the sea: a fine grid along the shore where you swim, coarse ones out to the horizon
 seaMat=makeSeaMat();
 const n0=SEA_Y-40,n1=SEA_Y+SEA_REACH+100,cell=10;
 seaGrid(-600,BEACH_X1+600,n0,n1,cell);
 seaGrid(SEA_WEST-4000,-600,n0,n1,120);seaGrid(BEACH_X1+600,SEA_EAST,n0,n1,120);seaGrid(SEA_WEST-4000,SEA_EAST,n1,SEA_SOUTH,150);
 // the boardwalk: planks over the sidewalk row, and a railing on the sand side with gaps for the steps
 const bz=(BEACH_ROW*BS+2)*T;planeXZ(0,BEACH_X1,bz,bz+T,SH+.04,new THREE.MeshStandardMaterial({map:plankTex(),roughness:.85}),64);
 const wood=[];for(let x=4;x<BEACH_X1;x+=12){const gap=(x%(BS*T))>180&&(x%(BS*T))<228;if(gap)continue;
  wood.push(colBox(.7,3.6,.7,x,SH+1.8,BEACH_Y0-.6,'#6a4a30'));wood.push(colBox(12.2,.5,.6,x+6,SH+3.4,BEACH_Y0-.6,'#7a5636'))}
 // towels and umbrellas where sim/beach.js lets people lie, and lifeguard towers along the water
 const TOWEL=['#e0442e','#2a6fd0','#f2c230','#1d8a6a','#d8306a','#f0f0f0'];
 for(const s of BEACH_SPOTS){const ca=Math.cos(s.a),sa=Math.sin(s.a),y=beachY(s.y);
  const tw=colBox(11,.12,5.4,0,0,0,TOWEL[s.col]);tw.rotateY(-s.a);tw.translate(s.x+ca*.8,y+.07,s.y+sa*.8);wood.push(tw);
  const st=colBox(11,.13,1,0,0,0,'#f4f4f0');st.rotateY(-s.a);st.translate(s.x+ca*.8-sa*1.6,y+.08,s.y+sa*.8+ca*1.6);wood.push(st);
  if(!s.umbrella)continue;const ux=s.x-ca*3-sa*5.5,uz=s.y-sa*3+ca*5.5;
  const pole=new THREE.CylinderGeometry(.18,.18,11,6);pole.translate(ux,y+5.5,uz);wood.push(ensureC(pole,'#e8e8e8'));
  const can=new THREE.ConeGeometry(7,2.4,10,1,true);can.translate(ux,y+11.2,uz);wood.push(ensureC(can,TOWEL[(s.col+2)%TOWEL.length]));
  const top=new THREE.SphereGeometry(.45,6,4);top.translate(ux,y+12.5,uz);wood.push(ensureC(top,'#f4f4f0'))}
 for(let x=380;x<BEACH_X1;x+=900){const z=SEA_Y-34,y=beachY(z);
  for(const [dx,dz] of [[-3,-3],[3,-3],[-3,3],[3,3]])wood.push(colBox(.6,10,.6,x+dx,y+5,z+dz,'#f0f0ee'));
  wood.push(colBox(8,.6,8,x,y+10,z,'#d8d4cc'),colBox(6,4.5,5,x,y+12.6,z,'#d83a2a'),colBox(7,.5,6,x,y+15.1,z,'#f4f4f0'),
   colBox(.4,4,.4,x,y+17.3,z,'#ccc'),colBox(2.4,1.4,.15,x+1.2,y+18.6,z,'#d83a2a'));
  for(let k=0;k<5;k++)wood.push(colBox(5,.3,1,x,y+1+k*1.9,z-4.6-k*.8,'#e0ddd5'))}           // the ladder
 const props=new THREE.Mesh(merge(wood),vcMat);props.castShadow=true;props.receiveShadow=true;scene.add(props);
 // ripples around swimmers
 const rg=new THREE.RingGeometry(2.4,3.4,20).rotateX(-Math.PI/2),rm=new THREE.MeshBasicMaterial({color:'#e8f4f8',transparent:true,opacity:.5,depthWrite:false});
 for(let i=0;i<18;i++){const m=new THREE.Mesh(rg,rm);m.visible=false;scene.add(m);ringPool.push(m)}}

// Each frame: the waves' clock, and a foam ring around everyone in the water.
function updateBeach(){
 if(!seaMat)return;seaMat.userData.U.uTime.value=S.time;
 let i=0;const ring=(x,y,k)=>{if(i>=ringPool.length)return;const m=ringPool[i++];m.visible=true;
  m.position.set(x,waveH(x,y,S.time)+.08,y);m.scale.setScalar(k*(1+.12*Math.sin(S.time*3+x)))};
 if(P.wade&&!P.inside)ring(P.x,P.y,P.swim?1.3:1);
 for(const p of peds)if(p.beach&&p.swim&&Math.abs(p.x-P.x)<500&&Math.abs(p.y-P.y)<500)ring(p.x,p.y,1.2);
 for(;i<ringPool.length;i++)ringPool[i].visible=false}
