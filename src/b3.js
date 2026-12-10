(()=>{
'use strict';
const T=32,BS=12,BW=12,W=BW*BS,H=BW*BS,WORLD=W*T;
const DX=[1,0,-1,0],DY=[0,1,0,-1];
const $=id=>document.getElementById(id);
const cv=$('c'),mmc=$('mm'),mx=mmc.getContext('2d');
let VW=800,VH=500,DPR=1;
function resize(){const r=cv.getBoundingClientRect();VW=Math.max(200,r.width);VH=Math.max(200,r.height);DPR=Math.min(2,window.devicePixelRatio||1);if(typeof onResize3==='function')onResize3()}
const rnd=(a,b)=>a+Math.random()*(b-a),ri=(a,b)=>Math.floor(rnd(a,b+1)),pick=a=>a[Math.floor(Math.random()*a.length)];
const clamp=(v,a,b)=>v<a?a:v>b?b:v,dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),lerp=(a,b,t)=>a+(b-a)*t;
function angDiff(a,b){let d=(b-a)%(Math.PI*2);if(d>Math.PI)d-=Math.PI*2;if(d<-Math.PI)d+=Math.PI*2;return d}
function rng(s){return()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}

/* ---------- input ---------- */
const keys={};let mouse={x:0,y:0,down:false};
addEventListener('keydown',e=>{const k=e.key.length===1?e.key.toLowerCase():e.key;if([' ','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.key))e.preventDefault();
 if(!keys[k])pressed[k]=true;keys[k]=true});
addEventListener('keyup',e=>{const k=e.key.length===1?e.key.toLowerCase():e.key;keys[k]=false});
const pressed={};
cv.addEventListener('mousemove',e=>{const r=cv.getBoundingClientRect();mouse.x=e.clientX-r.left;mouse.y=e.clientY-r.top});
cv.addEventListener('mousedown',e=>{mouse.down=true;e.preventDefault()});
addEventListener('mouseup',()=>{mouse.down=false});
addEventListener('blur',()=>{for(const k in keys)keys[k]=false;mouse.down=false});

/* ---------- world ---------- */
const R=rng(20261206);
const tile=new Uint8Array(W*H); // 0 road 1 sidewalk 2 building 3 park 4 water
const blocks=[];
const PAL=[['#7b3c35','#5a2a26'],['#34506a','#223648'],['#8a867e','#625f59'],['#223040','#151e2a'],['#2f6a6a','#1d4646'],['#6d4a7a','#47304f'],['#a9a395','#77735f']];
for(let bj=0;bj<BW;bj++)for(let bi=0;bi<BW;bi++){
 let kind='bld';
 if(bi===8)kind='water';
 else if(bi===4&&bj>=3&&bj<=6)kind='park';
 else if(bi===3&&bj===9)kind='park';
 else if(bi===5&&bj===5)kind='ts';
 else if(R()<.06)kind='plaza';
 const mid=1-Math.hypot(bi-5,bj-5)/9;
 const p=PAL[Math.floor(R()*PAL.length)];
 blocks.push({bi,bj,kind,h:34+R()*70+Math.max(0,mid)*95,c:p[0],d:p[1],sign:R()<.8?pick(['#ff3b6b','#35e0c2','#ffb62e','#6a8bff','#d95bff']):null,hasAc:R()<.7});
}
const blockAt=(tx,ty)=>blocks[Math.floor(ty/BS)*BW+Math.floor(tx/BS)];
for(let ty=0;ty<H;ty++)for(let tx=0;tx<W;tx++){
 const b=blockAt(tx,ty),lx_=tx%BS,ly=ty%BS;let t;
 if(b.kind==='water')t=((b.bj===2||b.bj===6)&&ly<2)?0:4;
 else if(lx_<2||ly<2)t=0;
 else if(b.kind==='park')t=3;
 else if(lx_===2||lx_===BS-1||ly===2||ly===BS-1)t=1;
 else t=b.kind==='plaza'?1:2;
 tile[ty*W+tx]=t;
}
const tileAt=(tx,ty)=>(tx<0||ty<0||tx>=W||ty>=H)?2:tile[ty*W+tx];
const solidAt=(x,y)=>{const t=tileAt(Math.floor(x/T),Math.floor(y/T));return t===2||t===4};
const hitsWorld=(x,y,r)=>solidAt(x-r,y-r)||solidAt(x+r,y-r)||solidAt(x-r,y+r)||solidAt(x+r,y+r);
function zoneName(x,y){const bi=Math.floor(x/T/BS),bj=Math.floor(y/T/BS);
 if(bi===8)return'Hudson Bridge';
 if(bi>8)return'Queens';
 if(bi===4&&bj>=3&&bj<=6)return'Central Park';
 if(bi===5&&bj===5)return'Times Square';
 if(bi===3&&bj===9)return'Washington Sq';
 if(bj>=8)return'Brooklyn';
 if(bj<2)return'The Bronx';
 return'Manhattan'}
function findFree(tx,ty,types=[0,1]){for(let r=0;r<30;r++)for(let dy=-r;dy<=r;dy++)for(let dx=-r;dx<=r;dx++){if(Math.max(Math.abs(dx),Math.abs(dy))!==r)continue;const x=tx+dx,y=ty+dy;if(types.includes(tileAt(x,y)))return{x:x*T+T/2,y:y*T+T/2}}return{x:tx*T,y:ty*T}}
const sidewalks=[],roads=[];
for(let ty=0;ty<H;ty++)for(let tx=0;tx<W;tx++){const t=tile[ty*W+tx];if(t===1||t===3)sidewalks.push([tx,ty]);if(t===0)roads.push([tx,ty])}
function laneDirs(tx,ty){const d=[],lx_=tx%BS,ly=ty%BS;if(ly<2)d.push(ly===1?0:2);if(lx_<2)d.push(lx_===1?1:3);return d}

/* ---------- light sprites ---------- */
const glowCache={};
function glow(col){if(glowCache[col])return glowCache[col];const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d'),gr=g.createRadialGradient(64,64,0,64,64,64);
 gr.addColorStop(0,col);gr.addColorStop(.35,col.replace(/[\d.]+\)$/,'.35)'));gr.addColorStop(1,col.replace(/[\d.]+\)$/,'0)'));g.fillStyle=gr;g.fillRect(0,0,128,128);return glowCache[col]=c}
const WHITE=glow('rgba(255,255,255,1)');

/* ---------- audio ---------- */
const AU={on:false,muted:false};
function audioInit(){if(AU.ctx)return;try{
 const a=AU.ctx=new(window.AudioContext||window.webkitAudioContext)();AU.master=a.createGain();AU.master.gain.value=.5;AU.master.connect(a.destination);
 const mk=(type,f,g)=>{const o=a.createOscillator(),n=a.createGain();o.type=type;o.frequency.value=f;n.gain.value=0;o.connect(n);n.connect(AU.master);o.start();return{o,n}};
 AU.eng=mk('sawtooth',50,0);AU.sir=mk('square',700,0);AU.sir2=mk('triangle',350,0);
 const len=a.sampleRate*1.5,buf=a.createBuffer(1,len,a.sampleRate),d=buf.getChannelData(0);for(let i=0;i<len;i++)d[i]=Math.random()*2-1;AU.noiseBuf=buf;
 const ns=a.createBufferSource();ns.buffer=buf;ns.loop=true;const bp=a.createBiquadFilter();bp.type='highpass';bp.frequency.value=1500;AU.rain=a.createGain();AU.rain.gain.value=0;ns.connect(bp);bp.connect(AU.rain);AU.rain.connect(AU.master);ns.start();
 const imp=a.createBuffer(2,a.sampleRate*1.2,a.sampleRate);for(let c=0;c<2;c++){const dd=imp.getChannelData(c);for(let i=0;i<dd.length;i++)dd[i]=(Math.random()*2-1)*Math.pow(1-i/dd.length,3)}
 AU.conv=a.createConvolver();AU.conv.buffer=imp;AU.wet=a.createGain();AU.wet.gain.value=0;AU.conv.connect(AU.wet);AU.wet.connect(a.destination);
 AU.on=true}catch(e){AU.on=false}}
function burst(freq,dur,type,vol,sweep){if(!AU.on||AU.muted)return;const a=AU.ctx,o=a.createOscillator(),g=a.createGain();o.type=type||'square';o.frequency.setValueAtTime(freq,a.currentTime);
 if(sweep)o.frequency.exponentialRampToValueAtTime(Math.max(20,freq*sweep),a.currentTime+dur);g.gain.setValueAtTime(vol||.2,a.currentTime);g.gain.exponentialRampToValueAtTime(.001,a.currentTime+dur);
 o.connect(g);g.connect(AU.master);if(AU.conv)g.connect(AU.conv);o.start();o.stop(a.currentTime+dur+.02)}
function thump(vol){if(!AU.on||AU.muted)return;const a=AU.ctx,s=a.createBufferSource(),g=a.createGain(),f=a.createBiquadFilter();s.buffer=AU.noiseBuf;f.type='lowpass';f.frequency.value=380;
 g.gain.setValueAtTime(vol,a.currentTime);g.gain.exponentialRampToValueAtTime(.001,a.currentTime+.35);s.connect(f);f.connect(g);g.connect(AU.master);g.connect(AU.conv);s.start();s.stop(a.currentTime+.4)}
