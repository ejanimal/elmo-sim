
/* ---------- state ---------- */
const START=findFree(2*BS+1,2*BS+3,[1]);
const S={hour:16.4,weather:'clear',wt:rnd(120,200),rain:0,cash:0,wanted:0,unseen:0,bust:0,dead:0,time:0,heat:{},desc:{veh:0,outfit:0},disp:null,shake:0,paused:true,stunHeat:0,msgs:[],msgT:0,toastT:0,over:0,recog:0};
try{const sv=JSON.parse(localStorage.getItem('cc_save')||'{}');if(sv.heat)S.heat=sv.heat;if(sv.cash)S.cash=sv.cash}catch(e){}
const P={x:START.x,y:START.y,a:0,hp:100,car:null,vx:0,vy:0,fire:0,outfit:0,face:0,walk:0,kb:{x:0,y:0}};
const OUTFITS=['#c4263a','#2d6fd0','#e0b030','#4aa36a'];
const bk=(x,y)=>Math.floor(x/T/BS)+','+Math.floor(y/T/BS);
const cars=[],peds=[],bolts=[],parts=[],decals=[],events=[];
const CARCOL=['#b83a3a','#3a64b8','#d8b53a','#3f9a66','#858b98','#dfe1e6','#7a4ac2','#2b2d33'];
let carId=0,pedId=0;
function say(text){S.msgs.push(text);}
function toast(t,col){const e=$('toast');e.textContent=t;e.style.color=col||'#fff';e.style.opacity=1;S.toastT=2.2}
function puff(x,y,n,col,sp,life,grav){for(let i=0;i<n;i++){const a=Math.random()*6.283,s=rnd(.2,1)*sp;parts.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,life:rnd(.5,1)*life,max:life,col,r:rnd(1.5,3.5),g:grav||0})}}
function addShake(v){S.shake=Math.max(S.shake,v)}

/* ---------- cars ---------- */
function mkCar(x,y,dir,kind){const taxi=kind==='ai'&&Math.random()<.22;
 return{id:++carId,x,y,a:dir*Math.PI/2,vx:0,vy:0,v:0,fs:0,dir,kind,taxi,col:kind==='cop'?'#e9edf6':taxi?'#f2c230':pick(CARCOL),hp:100,tile:-1,spd:rnd(-8,14),hit:0,uturn:0,mode:kind==='cop'?'patrol':'',burn:0,wreck:false,wreckT:0,stuck:0,tgt:null,len:kind==='van'?17:15}}
function spawnCar(kind,minD,maxD){for(let i=0;i<40;i++){const [tx,ty]=pick(roads);const x=tx*T+T/2,y=ty*T+T/2,d=Math.hypot(x-P.x,y-P.y);if(d<minD||d>maxD)continue;
 const dirs=laneDirs(tx,ty).filter(dd=>tileAt(tx+DX[dd],ty+DY[dd])===0);if(!dirs.length)continue;
 if(cars.some(c=>Math.hypot(c.x-x,c.y-y)<48))continue;const c=mkCar(x,y,pick(dirs),kind);c.tile=ty*W+tx;cars.push(c);return c}return null}
function decide(c,tx,ty){const cand=[],ld=laneDirs(tx,ty),ahead=d=>tileAt(tx+DX[d],ty+DY[d])===0;
 if(ld.includes(c.dir)&&ahead(c.dir))cand.push(c.dir);
 for(const t of [(c.dir+1)%4,(c.dir+3)%4])if(ld.includes(t)&&ahead(t))cand.push(t);
 if(!cand.length)return(c.dir+2)%4;
 if(c.kind==='cop'&&c.tgt&&(c.mode==='chase'||c.mode==='respond')){let best=cand[0],bd=1e9;for(const d of cand){const dd=Math.hypot(tx+DX[d]-c.tgt.x/T,ty+DY[d]-c.tgt.y/T);if(dd<bd){bd=dd;best=d}}return best}
 if(cand.includes(c.dir)&&Math.random()<.55)return c.dir;return pick(cand)}
function copSees(c){const d=dist(c,P);if(d>300)return false;if(d<80)return true;
 return P.car?S.desc.veh===P.car.id:(S.desc.veh===0&&S.desc.outfit===P.outfit)}
function aiStep(c,dt){
 if(c.wreck)return;
 const cop=c.kind==='cop';
 if(c.mode==='block'){c.v=0;return}
 if(c.hit>0){c.hit-=dt;c.v=Math.max(0,c.v-320*dt);return}
 let maxv=cop?(c.mode==='chase'?182:c.mode==='respond'?145:c.mode==='search'?90:70):(c.taxi?76:66)+c.spd;
 // look ahead for traffic, people and the player
 let want=maxv;const hx=DX[c.dir],hy=DY[c.dir];
 const chk=(o,r)=>{const dx=o.x-c.x,dy=o.y-c.y,f=dx*hx+dy*hy,sd=Math.abs(dx*hy-dy*hx);if(f>0&&f<52&&sd<r)want=Math.min(want,f<28?0:want*.35)};
 for(const o of cars)if(o!==c&&!(cop&&c.mode==='chase'&&o===P.car))chk(o,16);
 if(!P.car)if(!(cop&&c.mode==='chase'))chk(P,13);
 for(const p of peds)if(p.state!=='dead'&&Math.abs(p.x-c.x)<60&&Math.abs(p.y-c.y)<60)chk(p,12);
 c.v+=clamp(want-c.v,-300*dt,130*dt);
 // cops reverse course when the target is behind
 c.uturn-=dt;
 if(cop&&c.tgt&&(c.mode==='chase')&&c.uturn<=0){const dx=c.tgt.x-c.x,dy=c.tgt.y-c.y;if(dx*hx+dy*hy<-30&&Math.hypot(dx,dy)<420){c.dir=(c.dir+2)%4;c.uturn=3;c.v*=.5}}
 // stay in the lane
 const tx=Math.floor(c.x/T),ty=Math.floor(c.y/T);
 if(c.dir%2===0){const cy=(Math.floor(ty/BS)*BS+(c.dir===0?1:0))*T+T/2;c.y+=(cy-c.y)*Math.min(1,dt*5)}
 else{const cx=(Math.floor(tx/BS)*BS+(c.dir===1?1:0))*T+T/2;c.x+=(cx-c.x)*Math.min(1,dt*5)}
 c.a+=angDiff(c.a,c.dir*Math.PI/2)*Math.min(1,dt*9);
 c.x+=hx*c.v*dt;c.y+=hy*c.v*dt;
 const id=Math.floor(c.y/T)*W+Math.floor(c.x/T);
 if(id!==c.tile){c.tile=id;const t2x=Math.floor(c.x/T),t2y=Math.floor(c.y/T);
  if(tileAt(t2x,t2y)!==0){c.x-=hx*T;c.y-=hy*T;c.dir=(c.dir+2)%4;c.v=0}
  else if(t2x%BS<2&&t2y%BS<2)c.dir=decide(c,t2x,t2y);
  else if(tileAt(t2x+DX[c.dir],t2y+DY[c.dir])!==0){c.dir=(c.dir+2)%4;c.v*=.3}}
 if(c.v<3&&!c.hit)c.stuck+=dt;else c.stuck=0;
}
function playerDrive(c,dt){
 const up=keys.w||keys.ArrowUp,dn=keys.s||keys.ArrowDown,lt=keys.a||keys.ArrowLeft,rt=keys.d||keys.ArrowRight,hb=keys[' '];
 const hx=Math.cos(c.a),hy=Math.sin(c.a);let fs=c.vx*hx+c.vy*hy;
 if(c.wreck||c.hp<=0){fs*=Math.exp(-2*dt)}
 else if(up&&!dn)fs+=(fs<0?420:235)*dt;else if(dn&&!up)fs-=(fs>0?430:140)*dt;else fs*=Math.exp(-.7*dt);
 fs=clamp(fs,-85,c.taxi?255:c.kind==='cop'?270:245);
 let lvx=c.vx-hx*(c.vx*hx+c.vy*hy),lvy=c.vy-hy*(c.vx*hx+c.vy*hy);
 const k=Math.exp(-(hb?1.5:7)*dt);lvx*=k;lvy*=k;
 if(hb)fs*=Math.exp(-1.2*dt);
 c.vx=hx*fs+lvx;c.vy=hy*fs+lvy;
 if(c.hp>0)c.a+=(((rt?1:0)-(lt?1:0))*dt*2.7*clamp(fs/90,-1,1))*(hb?1.5:1);
 const r=10;
 let nx=c.x+c.vx*dt;if(!hitsWorld(nx,c.y,r))c.x=nx;else{wallHit(c,Math.abs(c.vx));c.vx*=-.3;c.vy*=.8}
 let ny=c.y+c.vy*dt;if(!hitsWorld(c.x,ny,r))c.y=ny;else{wallHit(c,Math.abs(c.vy));c.vy*=-.3;c.vx*=.8}
 c.fs=fs;c.v=Math.hypot(c.vx,c.vy);
}
function wallHit(c,s){if(s<55)return;c.hp-=s*.1;addShake(s/60);thump(Math.min(.5,s/300));puff(c.x,c.y,6,'#ffd27a',90,.35)}
function hurtCar(c,d,byPlayer){if(c.wreck)return;c.hp-=d;if(c.hp<=0&&!c.burn){c.burn=3.4;c.hit=999;if(byPlayer)crime(2,c.x,c.y)}}
function explode(c){c.wreck=true;c.wreckT=70;c.burn=0;c.v=0;c.vx=c.vy=0;puff(c.x,c.y,40,'#ffb347',260,.9);puff(c.x,c.y,26,'#333',120,1.6,-20);addShake(14);thump(.9);burst(90,.6,'sawtooth',.4,.3);
 decals.push({x:c.x,y:c.y,r:30,t:60});
 for(const p of peds)if(p.state!=='dead'&&dist(p,c)<80){p.hp-=60;p.state=p.hp<=0?'dead':'down';p.down=4}
 for(const o of cars)if(o!==c&&dist(o,c)<70)hurtCar(o,35,P.car===c||false);
 if(dist(P,c)<75&&!P.car)P.hp-=45;
 if(P.car===c){P.hp-=55;exitCar(true)}}
function carCollisions(dt){
 for(let i=0;i<cars.length;i++){const a=cars[i];if(a.wreck&&a.wreckT<=0)continue;
  for(let j=i+1;j<cars.length;j++){const b=cars[j];const dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy);if(d>=24||d<.01)continue;
   const nx=dx/d,ny=dy/d,push=(24-d)/2;
   const pa=a===P.car,pb=b===P.car;
   const va=pa?a.v:Math.abs(a.v),vb=pb?b.v:Math.abs(b.v);
   const relv=Math.hypot((pa?a.vx:DX[a.dir]*a.v)-(pb?b.vx:DX[b.dir]*b.v),(pa?a.vy:DY[a.dir]*a.v)-(pb?b.vy:DY[b.dir]*b.v));
   if(!a.wreck&&!(pa&&0)){if(!pa&&a.mode!=='block'){a.x-=nx*push;a.y-=ny*push}else if(pa&&!hitsWorld(a.x-nx*push,a.y-ny*push,10)){a.x-=nx*push;a.y-=ny*push}}
   if(!b.wreck){if(!pb&&b.mode!=='block'){b.x+=nx*push;b.y+=ny*push}else if(pb&&!hitsWorld(b.x+nx*push,b.y+ny*push,10)){b.x+=nx*push;b.y+=ny*push}}
   if(relv>45){const dmg=relv*.09;hurtCar(a,dmg,pb);hurtCar(b,dmg,pa);thump(Math.min(.6,relv/260));addShake(relv/40);puff((a.x+b.x)/2,(a.y+b.y)/2,8,'#ffd27a',100,.3);
    if(pa||pb){const o=pa?b:a;if(!o.wreck){o.hit=2.2;o.v=0;if(o.kind==='cop'){crime(3,o.x,o.y);addWanted(.8,'COP HIT')}else crime(1,o.x,o.y)}
     const me=pa?a:b;me.vx*=.6;me.vy*=.6}
    else{a.hit=1.5;b.hit=1.5}}
   else if(relv>5&&(pa||pb)){const me=pa?a:b;me.vx*=.9;me.vy*=.9}}}
}
function enterCar(c){
 if(P.car||c.wreck||c.hp<=0)return;
 if(c.kind==='ai'||c.kind==='cop'){ // carjack
  if(c.kind==='cop'){crime(3,c.x,c.y);addWanted(1.4,'STOLE A COP CAR')}
  else if(!c.parked){const q=mkPed(c.x+DY[c.dir]*14,c.y-DX[c.dir]*14);q.state='flee';q.threat={x:c.x,y:c.y};q.t=0;q.brave=.2;peds.push(q);say_(q,'My car!');crime(2,c.x,c.y,q);addWanted(.7,'CARJACKING')}
  c.kind=c.kind==='cop'?'cop':'mine';c.mode='';c.hit=0;c.vx=DX[c.dir]*c.v;c.vy=DY[c.dir]*c.v;c.a=Math.atan2(c.vy||DY[c.dir],c.vx||DX[c.dir])}
 P.car=c;c.fs=0;if(S.wanted>0)S.desc={veh:c.id,outfit:P.outfit};
 if(story.step<=1)setStep(2)}
function exitCar(force){const c=P.car;if(!c)return;if(!force&&c.v>130){toast('TOO FAST','#ffb62e');return}
 const s=[[0,1],[0,-1],[1,0],[-1,0]];const side=Math.cos(c.a),sd2=Math.sin(c.a);
 for(const k of [1,-1]){const nx=c.x-sd2*22*k,ny=c.y+side*22*k;if(!hitsWorld(nx,ny,6)){P.x=nx;P.y=ny;break}}
 if(hitsWorld(P.x,P.y,6)){P.x=c.x;P.y=c.y}
 if(c.kind==='mine'){c.kind='parked';c.dir=((Math.round(c.a/(Math.PI/2))%4)+4)%4}
 c.v=Math.hypot(c.vx,c.vy);P.car=null}
