
/* ======== the GTA look: sky with sun and clouds, sky reflections, glow, color grade ======== */
const skyU={top:{value:new THREE.Color()},hor:{value:new THREE.Color()},sunDir:{value:new THREE.Vector3(0,1,0)},sunCol:{value:new THREE.Color()},cloudCol:{value:new THREE.Color()},time:{value:0},cover:{value:.45},night:{value:0},envPass:{value:0}};
const skyMat=new THREE.ShaderMaterial({uniforms:skyU,side:THREE.BackSide,depthWrite:false,fog:false,
 vertexShader:'varying vec3 vD;void main(){vD=position;vec4 p=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position=p;gl_Position.z=p.w*.99999;}',
 fragmentShader:`uniform vec3 top,hor,sunCol,cloudCol,sunDir;uniform float time,cover,night,envPass;varying vec3 vD;
 float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
 float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+vec2(1.,1.)),f.x),f.y);}
 float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<5;i++){v+=a*n(p);p*=2.03;a*=.5;}return v;}
 void main(){vec3 d=normalize(vD);float y=max(d.y,0.);
  vec3 c=mix(hor,top,pow(y,.5));
  float sd=max(dot(d,normalize(sunDir)),0.);
  c+=sunCol*(pow(sd,800.)*5.+pow(sd,14.)*.3+pow(sd,3.)*.1);
  if(d.y>0.){vec2 uv=d.xz/(d.y+.15)*1.3+vec2(time*.008,time*.003);float cl=fbm(uv);cl=smoothstep(1.-cover,1.-cover+.32,cl)*smoothstep(0.,.18,d.y);
   vec3 cc=mix(cloudCol,cloudCol*.62,fbm(uv*2.3+3.));cc+=sunCol*pow(sd,5.)*.35;c=mix(c,cc,cl*.92);
   float s=h(floor(d.xz/(d.y+.3)*260.));c+=vec3(step(.9975,s))*night*.9*(1.-cl);}
  if(d.y<0.)c=mix(hor,hor*.55,min(-d.y*4.,1.));
  if(envPass>.5)c=min(c,vec3(.95))*.85;
  gl_FragColor=vec4(c,1.);}`});
const sky=new THREE.Mesh(new THREE.SphereGeometry(3000,32,16),skyMat);sky.frustumCulled=false;sky.renderOrder=-1;scene.add(sky);
stars.visible=false;
let envT=99,QUALITY=1,envCube=null,envTuned=false;
// Reflections: the sky's colors painted onto six small images that form a cube around the world.
const envCv=[0,1,2,3,4,5].map(()=>cvs(64,64));
function refreshEnv(){if(!QUALITY)return;const top='#'+skyU.top.value.getHexString(),hor='#'+skyU.hor.value.getHexString();
 envCv.forEach((c,i)=>{const g=c.getContext('2d');if(i===2){g.fillStyle=top;g.fillRect(0,0,64,64)}else if(i===3){g.fillStyle='#3a3937';g.fillRect(0,0,64,64)}
  else{const gr=g.createLinearGradient(0,0,0,64);gr.addColorStop(0,top);gr.addColorStop(.47,hor);gr.addColorStop(.53,'#55524c');gr.addColorStop(1,'#3a3937');g.fillStyle=gr;g.fillRect(0,0,64,64)}});
 if(!envCube)envCube=new THREE.CubeTexture(envCv);envCube.needsUpdate=true;scene.environment=envCube;
 if(!envTuned){envTuned=true;scene.traverse(o=>{const ms=o.material?(Array.isArray(o.material)?o.material:[o.material]):[];for(const m of ms)if(m.isMeshStandardMaterial)m.envMapIntensity=m.metalness>.3?.8:.25})}}
const C=s=>new THREE.Color(s);
const SKY={dayT:C('#4a82c4'),dayH:C('#d8d2c6'),duskT:C('#2e4470'),duskH:C('#f2b27c'),nightT:C('#03060f'),nightH:C('#141c2e'),rainT:C('#5d6670'),rainH:C('#8d949a'),
 cDay:C('#f4f4f2'),cDusk:C('#f6bd8e'),cNight:C('#1c2232'),sunDay:C('#fff4dc'),sunLow:C('#ffae5e'),moon:C('#8fa2e0')};
const tA=new THREE.Color(),tB=new THREE.Color(),tD=new THREE.Vector3();let envHour=-1;
function updateEnv2(px,pz,dt){
 const n=NIGHT(S.hour),rain=S.rain,ang=(S.hour-6)/24*Math.PI*2,el=Math.sin(ang),low=clamp(1-Math.abs(el)*3.2,0,1);
 // sky colors: day -> golden hour -> night, then grey for rain
 if(el>0){tA.copy(SKY.dayT).lerp(SKY.duskT,low);tB.copy(SKY.dayH).lerp(SKY.duskH,low)}else{const k=clamp(-el*4,0,1);tA.copy(SKY.duskT).lerp(SKY.nightT,k);tB.copy(SKY.duskH).lerp(SKY.nightH,k)}
 tA.lerp(SKY.rainT,rain*.7*(1-n*.7));tB.lerp(SKY.rainH,rain*.7*(1-n*.7));
 skyU.top.value.copy(tA);skyU.hor.value.copy(tB);
 if(el>-.05){tD.set(Math.cos(ang)*.9,Math.max(.04,el),.45).normalize();skyU.sunCol.value.copy(SKY.sunLow).lerp(SKY.sunDay,clamp(el*3,0,1)).multiplyScalar(1-rain*.8)}
 else{tD.set(-.5,.55-el*.3,.5).normalize();skyU.sunCol.value.copy(SKY.moon).multiplyScalar(.25)}
 skyU.sunDir.value.copy(tD);
 skyU.cloudCol.value.copy(el>0?SKY.cDay:SKY.cNight).lerp(SKY.cDusk,el>0?low:clamp(1-(-el*4),0,1)*.6).lerp(SKY.rainT,rain*.5);
 skyU.cover.value=.42+rain*.5;skyU.night.value=n;skyU.time.value=S.time+performance.now()/1000*.2;
 sky.position.copy(camera.position);
 scene.background.copy(tB);scene.fog.color.copy(tB).multiplyScalar(.92);
 scene.fog.near=120-60*rain;scene.fog.far=2700-1500*rain-700*n;
 hemi.intensity=(.26+.3*(1-n))*(1-rain*.2);hemi.color.copy(tA).lerp(tB,.75);hemi.groundColor.set('#6a5444');
 sun.color.copy(skyU.sunCol.value).multiplyScalar(el>-.05?1/(1-rain*.8+1e-3)*(1-rain*.5):3);
 sun.intensity=el>-.05?(.22+.82*clamp(el*2.5,0,1))*(1-rain*.55):.32*(1-rain*.4);
 const sn=480/2048,sx=Math.round(px/sn)*sn,sz=Math.round(pz/sn)*sn;sun.target.position.set(sx,0,sz);sun.position.set(sx+tD.x*1800,tD.y*1800,sz+tD.z*1800);
 envT+=dt;if(QUALITY&&(envT>8||Math.abs(S.hour-envHour)>.35)){envT=0;envHour=S.hour;refreshEnv()}
 if(gradePass){gradePass.uniforms.time.value=performance.now()%1000;gradePass.uniforms.night.value=n;gradePass.uniforms.hazeAmt.value=.05+rain*.08;gradePass.uniforms.tone.value=(1-n*.6)*(1-rain*.6)}
 return n}
{const s=sun.shadow.camera;s.left=-240;s.right=240;s.top=240;s.bottom=-240;s.near=100;s.far=4200;s.updateProjectionMatrix();sun.shadow.bias=-.0005;sun.shadow.normalBias=.6;sun.shadow.mapSize.set(2048,2048)}

/* post-processing: glow around bright things, film-like tone, warm hazy grade, edge smoothing */
// The color grade: the "golden hour" look. Runs on every pixel after the scene is drawn.
const GradeShader={uniforms:{tDiffuse:{value:null},expo:{value:.97},sat:{value:1.06},contrast:{value:1.08},tone:{value:1},haze:{value:new THREE.Color('#c9a27c')},hazeAmt:{value:.05},vign:{value:.32},time:{value:0},night:{value:0}},
 vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`uniform sampler2D tDiffuse;uniform vec3 haze;uniform float expo,sat,contrast,tone,hazeAmt,vign,time,night;varying vec2 vUv;
 vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
 void main(){vec3 c=texture2D(tDiffuse,vUv).rgb;
  c=aces(c*expo);                                              // film-like curve: bright things roll off softly
  float l=dot(c,vec3(.299,.587,.114));
  c=mix(vec3(l),c,sat);                                        // saturation
  c+=(1.-smoothstep(0.,.5,l))*vec3(.004,.0,.018)*tone;        // shadows stay neutral with a hint of blue
  c+=smoothstep(.35,1.,l)*vec3(.07,.03,-.05)*tone;             // highlights lean warm amber
  c*=mix(vec3(1.),vec3(1.07,1.,.88),tone);                    // overall warm golden cast
  c=(c-.5)*contrast+.5;                                        // contrast
  c=mix(c,haze,hazeAmt*(1.-night*.7));                         // a touch of warm haze
  vec2 q=vUv-.5;c*=1.-vign*dot(q,q)*1.7;                       // vignette: darker corners pull the eye to the middle
  c+=(fract(sin(dot(vUv*vec2(1733.,977.)+time,vec2(12.9898,78.233)))*43758.5453)-.5)*.014;  // very light film grain
  gl_FragColor=vec4(clamp(c,0.,1.),1.);}`};
let composer=null,bloom=null,gradePass=null,fxaa=null;
function initPost(){try{if(!THREE.EffectComposer||!THREE.UnrealBloomPass||!THREE.ShaderPass)return;
 composer=new THREE.EffectComposer(renderer);composer.addPass(new THREE.RenderPass(scene,camera));
 bloom=new THREE.UnrealBloomPass(new THREE.Vector2(VW,VH),.35,.5,.86);composer.addPass(bloom);
 gradePass=new THREE.ShaderPass(GradeShader);composer.addPass(gradePass);
 if(THREE.FXAAShader){fxaa=new THREE.ShaderPass(THREE.FXAAShader);composer.addPass(fxaa)}sizePost()}catch(e){composer=null}}
function sizePost(){if(!composer)return;const pr=renderer.getPixelRatio();composer.setSize(VW,VH);if(bloom)bloom.setSize(VW*pr,VH*pr);if(fxaa)fxaa.uniforms.resolution.value.set(1/(VW*pr),1/(VH*pr))}
function renderFrame(){if(composer&&QUALITY){bloom.strength=.28+NIGHT(S.hour)*.42+S.rain*.08;composer.render()}else renderer.render(scene,camera)}
