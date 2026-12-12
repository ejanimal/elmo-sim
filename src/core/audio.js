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
// A gunshot: a sharp crack of filtered noise over a low boom. Bigger guns are lower and longer.
function bang(g){if(!AU.on||AU.muted)return;const a=AU.ctx,t=a.currentTime,big=g.kick/6;
 const s=a.createBufferSource(),f=a.createBiquadFilter(),v=a.createGain();s.buffer=AU.noiseBuf;
 f.type='lowpass';f.frequency.setValueAtTime(5200-big*2600,t);f.frequency.exponentialRampToValueAtTime(400,t+.12+big*.2);
 v.gain.setValueAtTime(.34,t);v.gain.exponentialRampToValueAtTime(.001,t+.16+big*.35);
 s.connect(f);f.connect(v);v.connect(AU.master);v.connect(AU.conv);s.start(t,Math.random());s.stop(t+.6);
 burst(90+40*(1-big),.12+big*.15,'sine',.25,.25)}

