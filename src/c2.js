
/* ---------- pedestrians ---------- */
const PCOL=['#d9a066','#8d5524','#f1c27d','#c68642','#e0ac69'],SHIRT=['#3a64b8','#b83a3a','#3f9a66','#7a4ac2','#d8b53a','#858b98','#2b2d33','#e07a3a'];
const LINES=['Nice night for it.','Watch where you walk!','Is that a pigeon on your shoulder?','Taxi! TAXI!','I have a meeting in ten minutes.','Cold out here.','Hey, I know you.','Not again.','Mind the puddles.'];
function mkPed(x,y){return{id:++pedId,x,y,a:rnd(0,6.28),hp:30,state:'walk',t:rnd(0,3),tx:x,ty:y,col:pick(PCOL),shirt:pick(SHIRT),spd:rnd(10.5,14.5),down:0,brave:Math.random(),friend:null,know:0,says:'',sayT:0,walk:0,phone:0,threat:null,job:pick(['walker','walker','walker','shopper','busker','courier'])}}
function say_(p,t){p.says=t;p.sayT=2.4}
function spawnPed(minD,maxD){for(let i=0;i<30;i++){const [tx,ty]=pick(sidewalks);const x=tx*T+T/2,y=ty*T+T/2,d=Math.hypot(x-P.x,y-P.y);if(d<minD||d>maxD)continue;
 const p=mkPed(x,y);if(Math.random()<.5&&peds.length){const f=pick(peds);if(!f.friend&&dist(f,p)<400){p.friend=f.id;f.friend=p.id}}peds.push(p);return p}return null}
function pedById(id){return peds.find(p=>p.id===id)}
function pickGoal(p){for(let i=0;i<8;i++){const tx=Math.floor(p.x/T)+ri(-8,8),ty=Math.floor(p.y/T)+ri(-8,8),t=tileAt(tx,ty);if(t===1||t===3){p.tx=tx*T+T/2;p.ty=ty*T+T/2;return}}p.tx=p.x;p.ty=p.y}
function pedMove(p,vx,vy,dt){const nx=p.x+vx*dt;if(!hitsWorld(nx,p.y,4)||tileAt(Math.floor(nx/T),Math.floor(p.y/T))===0)p.x=nx;const ny=p.y+vy*dt;if(!hitsWorld(p.x,ny,4)||tileAt(Math.floor(p.x/T),Math.floor(ny/T))===0)p.y=ny}
function updatePed(p,dt){
 p.sayT-=dt;if(p.sayT<=0)p.says='';
 if(p.state==='dead')return;
 if(p.state==='down'){p.down-=dt;if(p.down<=0){p.hp=Math.max(p.hp,15);p.state='walk'}return}
 // run over
 for(const c of cars){if(c.wreck||c.v<45)continue;if(Math.hypot(c.x-p.x,c.y-p.y)<12){p.hp-=c.v*.4;p.state=p.hp<=0?'dead':'down';p.down=5;p.vx=c.vx||DX[c.dir]*c.v;p.vy=c.vy||DY[c.dir]*c.v;puff(p.x,p.y,6,'#a01828',60,.5);
  if(c===P.car){crime(p.hp<=0?3:1.5,p.x,p.y,p);S.cash=Math.max(0,S.cash-0)}else if(c.kind==='ai'){c.hit=1.5}}}
 if(p.state==='down'||p.state==='dead')return;
 const near=dist(p,P);
 // greetings and memory
 const heat=S.heat[bk(p.x,p.y)]||0;
 if(near<70&&p.state==='walk'&&heat>=2&&p.know<1){p.know=1;say_(p,pick(['That is the courier from the news.','Lock the door, he is back.','Stay away from me.']));p.state='wary';p.t=4}
 if(p.state==='wary'){p.t-=dt;const ax=p.x-P.x,ay=p.y-P.y,d=Math.hypot(ax,ay)||1;pedMove(p,ax/d*p.spd*.7,ay/d*p.spd*.7,dt);if(p.t<=0)p.state='walk'}
 else if(p.state==='flee'){p.t+=dt;const ref=p.threat||P;const ax=p.x-ref.x,ay=p.y-ref.y,d=Math.hypot(ax,ay)||1;pedMove(p,ax/d*34,ay/d*34,dt);p.a=Math.atan2(ay,ax);
  if(!p.phone&&p.t>1.5&&p.brave>.35&&!p.called){p.called=true;p.phone=3;say_(p,'Calling 911!');S.disp=S.disp||{t:0};S.disp.t=Math.max(S.disp.t,0);reportCrime(p,ref)}
  if(p.t>8||dist(p,ref)>380){p.state='walk';p.t=0}}
 else if(p.state==='help'){p.t-=dt;if(p.t<=0)p.state='walk'}
 else{ // walking, chatting, watching
  p.t-=dt;
  if(p.friend&&near>120){const f=pedById(p.friend);if(f&&f.state==='walk'&&dist(p,f)<50){p.t=Math.max(p.t,1);p.chat=true}else p.chat=false}else p.chat=false;
  if(!p.chat){if(p.t<=0||Math.hypot(p.tx-p.x,p.ty-p.y)<6){pickGoal(p);p.t=rnd(3,8);if(p.job==='shopper'&&Math.random()<.4)p.t=rnd(5,10)}
   const dx=p.tx-p.x,dy=p.ty-p.y,d=Math.hypot(dx,dy)||1;if(d>5){pedMove(p,dx/d*p.spd,dy/d*p.spd,dt);p.a=Math.atan2(dy,dx);p.walk+=dt*p.spd*.3}}
  else p.a=Math.atan2(pedById(p.friend).y-p.y,pedById(p.friend).x-p.x);
  if(Math.random()<dt*.04&&near<140&&!p.says)say_(p,pick(LINES));
  // react to the car crashing near by
  for(const o of events)if(o.t>0&&Math.hypot(o.x-p.x,o.y-p.y)<o.r){if(o.kind==='shot'||o.kind==='boom'){p.state='flee';p.t=0;p.threat={x:o.x,y:o.y}}else if(o.kind==='crash'&&p.brave>.5&&p.state==='walk'){p.tx=o.x;p.ty=o.y;p.watch=3;if(Math.random()<.5)say_(p,'Whoa!')}}}
 // pushing apart
 for(const q of peds){if(q===p||q.state==='dead')continue;const dx=p.x-q.x,dy=p.y-q.y,d=Math.hypot(dx,dy);if(d<8&&d>.01){pedMove(p,dx/d*14,dy/d*14,dt)}}
 if(near<8&&!P.car&&p.state!=='flee'){pedMove(p,(p.x-P.x),(p.y-P.y),dt*6)}
}
function hurtPed(p,d,src){if(p.state==='dead')return;p.hp-=d;puff(p.x,p.y,5,'#a01828',60,.45);
 if(p.hp<=0){p.state='dead';p.sayT=0;decals.push({x:p.x,y:p.y,r:8,t:40});crime(3,p.x,p.y,p)}
 else{p.state='flee';p.t=0;p.threat=src||{x:P.x,y:P.y};if(src===P||!src)crime(1.5,p.x,p.y,p)}}

/* ---------- crime, memory and wanted level ---------- */
function crime(sev,x,y,victim){
 events.push({kind:'shot',x,y,r:140,t:1.2});
 const k=bk(x,y);S.heat[k]=Math.min(10,(S.heat[k]||0)+sev*.6);
 try{localStorage.setItem('cc_save',JSON.stringify({heat:S.heat,cash:S.cash}))}catch(e){}
 // social web: friends of the victim remember
 if(victim&&victim.friend){const f=pedById(victim.friend);if(f&&f.state!=='dead'){f.state='flee';f.t=0;f.threat={x:P.x,y:P.y};say_(f,'Hey! That was my friend!')}}
 // witnesses
 for(const p of peds)if(p!==victim&&p.state!=='dead'&&Math.hypot(p.x-x,p.y-y)<150&&p.state!=='flee'){p.state='flee';p.t=0;p.threat={x,y};if(Math.random()<.4)say_(p,pick(['Somebody call the cops!','Did you see that?!','He is crazy!']))}
 if(sev>=1.4)S.stunHeat=Math.min(5,S.stunHeat+sev*.3);
}
function reportCrime(p,ref){S.reports=S.reports||[];S.reports.push({x:P.x,y:P.y,car:P.car?P.car.id:0,out:P.outfit,t:5});}
function addWanted(n,why){const old=Math.floor(S.wanted);S.wanted=Math.min(5,S.wanted+n);S.unseen=0;if(Math.floor(S.wanted)>old){toast('WANTED '+'★'.repeat(Math.floor(S.wanted)),'#ffb62e');say('Pidge: Cops are on you. '+(S.wanted>=3?'Roadblocks coming!':'Break line of sight.'))}if(why)$('status').textContent=why}
function fx(kind,x,y,r,t){events.push({kind,x,y,r,t:t||1})}
function updateEvents(dt){for(const e of events)e.t-=dt;for(let i=events.length-1;i>=0;i--)if(events[i].t<=0)events.splice(i,1)}

/* ---------- Pidge and the story ---------- */
const STEPS=[
 {t:'Walk to the yellow taxi nearby. Press E to get in.',say:'Pidge: Welcome to New York, Rook. Take that taxi-yellow ride. Press E near it.',at:null},
 {t:'Get into the nearby car (E).',say:'Pidge: Any car works. Try the one with the lights on.',at:null},
 {t:'Drive to the pickup in Times Square.',say:'Pidge: Package is at the glowing ring. Obey the lights. Or do not.',at:'ts'},
 {t:'Deliver to the Brooklyn dock.',say:'Pidge: Got it. Now to Brooklyn. Pedestrians remember faces, so be nice.',at:'bk'},
 {t:'Job done. Roam free or earn $200 more.',say:'Pidge: Payment in. This city has a long memory. So do I.',at:null}];
const story={step:0,target:null,done:false};
function setStep(n){story.step=n;const s=STEPS[Math.min(n,STEPS.length-1)];$('ot').textContent=s.t;say(s.say);
 if(s.at==='ts')story.target=findFree(5*BS+6,5*BS+6,[0]);else if(s.at==='bk')story.target=findFree(4*BS+6,10*BS+6,[0]);else story.target=null}
function advance(){if(story.step===1){setStep(2)}else if(story.step===0){setStep(1)}else if(story.step===2){setStep(3);S.cash+=150;toast('PICKED UP +$150','#35e0c2')}else if(story.step===3){setStep(4);S.cash+=200;toast('DELIVERED +$200','#35e0c2');story.done=true}}
function updateStory(){const t=story.target;if(!t)return;const o=P.car||P;if(Math.hypot(o.x-t.x,o.y-t.y)<36&&story.step>=2&&P.car){advance()}}
