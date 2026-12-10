
/* ---------- weapons: stun blaster ---------- */
function shoot(){
 if(P.fire>0||S.paused||P.hp<=0)return;
 const o=P.car||P;let a;
 if(P.car)a=P.car.a;else a=aimA
 P.fire=.22;
 bolts.push({x:o.x+Math.cos(a)*12,y:o.y+Math.sin(a)*12,vx:Math.cos(a)*520,vy:Math.sin(a)*520,life:.7});
 burst(900,.12,'square',.12,.3);fx('shot',o.x,o.y,160,.8);
 if(!P.car)P.a=a;
 S.desc.outfit=P.outfit;
}
let mouseMoved=false;cv.addEventListener('mousemove',()=>{mouseMoved=true});
function updateBolts(dt){
 for(let i=bolts.length-1;i>=0;i--){const b=bolts[i];b.life-=dt;
  const steps=3;let dead=b.life<=0;
  for(let s=0;s<steps&&!dead;s++){b.x+=b.vx*dt/steps;b.y+=b.vy*dt/steps;
   if(solidAt(b.x,b.y)){puff(b.x,b.y,4,'#9be',50,.25);dead=true;break}
   for(const p of peds)if(p.state!=='dead'&&Math.hypot(p.x-b.x,p.y-b.y)<7){hurtPed(p,26,P);dead=true;break}
   if(dead)break;
   for(const c of cars)if(!c.wreck&&c!==P.car&&Math.hypot(c.x-b.x,c.y-b.y)<12){hurtCar(c,14,true);if(c.kind==='ai'){crime(1,c.x,c.y);c.hit=1}puff(b.x,b.y,4,'#ffd27a',70,.25);dead=true;break}
   if(dead)break;
   for(const o of copsOnFoot)if(o.hp>0&&Math.hypot(o.x-b.x,o.y-b.y)<7){o.hp-=30;o.stun=2.5;addWanted(.5,'SHOT AN OFFICER');crime(2,o.x,o.y);dead=true;break}}
  if(dead)bolts.splice(i,1)}
}

/* ---------- police ---------- */
const copsOnFoot=[];
function copTarget(){return P.car||P}
function updateWantedLevel(dt){
 // reports from 911 callers raise a small wanted level
 if(S.reports&&S.reports.length){const r=S.reports.shift();if(S.wanted<1)addWanted(1,'911 CALL');S.desc={veh:r.car,outfit:r.out}}
 if(S.stunHeat>0)S.stunHeat=Math.max(0,S.stunHeat-dt*.2);
 if(S.wanted<=0){S.wanted=0;return}
 let seen=false;
 for(const c of cars)if(c.kind==='cop'&&!c.wreck&&copSees(c))seen=true;
 for(const o of copsOnFoot)if(o.hp>0&&copSees(o))seen=true;
 if(seen){S.unseen=0;S.seenNow=true}else{S.seenNow=false;S.unseen+=dt}
 // changing car or jacket while unseen makes the police lose the description
 if(S.unseen>6&&(P.car?S.desc.veh!==P.car.id:S.desc.outfit!==P.outfit)){S.desc={veh:-1,outfit:-1};$('status').textContent='DESCRIPTION LOST'}
 if(S.unseen>14){S.wanted=Math.max(0,S.wanted-dt*.5);if(S.wanted<=0){S.wanted=0;toast('LOST THEM','#35e0c2');$('status').textContent='';say('Pidge: Clean getaway. Do not push it.')}}
 else if(S.seenNow)$('status').textContent='SPOTTED';
 else $('status').textContent='SEARCHING '+Math.max(0,Math.ceil(14-S.unseen))+'s';
}
function copTick(dt){
 const w=Math.floor(S.wanted);
 const desiredCars=w===0?5:3+w*2;
 let copCars=cars.filter(c=>c.kind==='cop');
 if(copCars.length<desiredCars&&Math.random()<dt*1.2){const c=spawnCar('cop',w?260:400,w?620:700);if(c){c.mode=w?'respond':'patrol';c.tgt=w?{x:P.x,y:P.y}:null}}
 const tgt=copTarget();
 for(const c of copCars){
  if(c.wreck)continue;
  if(w===0){c.mode='patrol';c.tgt=null;if(c.mode==='patrol'&&dist(c,P)>900&&copCars.length>desiredCars)c.remove=true;continue}
  const seesP=dist(c,tgt)<300&&(copSees(c));
  if(seesP){c.mode='chase';c.tgt={x:tgt.x,y:tgt.y}}
  else if(S.unseen<6){c.mode='respond';c.tgt={x:P.x,y:P.y}}
  else{c.mode='search';c.tgt=c.tgt||{x:P.x,y:P.y}}
  // ram
  if(c.mode==='chase'&&P.car&&dist(c,P.car)<22){hurtCar(P.car,2.2*dt*60,false);P.car.vx*=.98}
  // stop and arrest on foot
  if(!P.car&&c.mode==='chase'&&dist(c,P)<60&&c.v<40&&!c.deployed){c.deployed=true;c.v=0;c.mode='block';for(let k=0;k<2;k++)copsOnFoot.push({x:c.x+rnd(-10,10),y:c.y+rnd(-10,10),a:0,hp:60,stun:0,sees:false,walk:0})}
  if(c.mode==='block'&&!copsOnFoot.some(o=>o.hp>0&&dist(o,c)<120)){c.mode='chase';c.deployed=false}
 }
 // roadblocks on the 3+ star bridge
 if(w>=3&&!S.block&&P.car&&Math.random()<dt*.15){const t=findFree(Math.floor((P.x+rnd(-300,300))/T),Math.floor((P.y+rnd(-300,300))/T),[0]);if(dist(t,P)>200){for(let k=0;k<2;k++){const c=mkCar(t.x+k*18,t.y,0,'cop');c.mode='block';c.a=Math.PI/2;cars.push(c)}S.block=12;say('Pidge: Roadblock ahead!')}}
 if(S.block>0)S.block-=dt;else S.block=0;
 // officers on foot
 for(let i=copsOnFoot.length-1;i>=0;i--){const o=copsOnFoot[i];
  if(o.hp<=0){o.dead=(o.dead||0)+dt;if(o.dead>10)copsOnFoot.splice(i,1);continue}
  if(o.stun>0){o.stun-=dt;continue}
  if(w===0){o.hp=0;continue}
  const t=copTarget(),dx=t.x-o.x,dy=t.y-o.y,d=Math.hypot(dx,dy)||1;o.a=Math.atan2(dy,dx);
  if(d>26){const sp=d>200?34:46;const nx=o.x+dx/d*sp*dt,ny=o.y+dy/d*sp*dt;if(!hitsWorld(nx,o.y,4))o.x=nx;if(!hitsWorld(o.x,ny,4))o.y=ny;o.walk+=dt*8}
  else if(!P.car){S.bust+=dt;if(S.bust>1.6)return gameOver('BUSTED')}
  if(d<300&&Math.random()<dt*.25&&P.car){hurtCar(P.car,5,false);burst(300,.08,'square',.08,.5)}
 }
 if(!P.car&&!copsOnFoot.some(o=>o.hp>0&&dist(o,P)<26))S.bust=Math.max(0,S.bust-dt*2);
 // remove flagged cars
 for(let i=cars.length-1;i>=0;i--)if(cars[i].remove&&cars[i]!==P.car)cars.splice(i,1)
}
function gameOver(kind){if(S.over)return;S.over=1;const o=$('over');o.textContent=kind==='DEAD'?'WASTED':'BUSTED';o.style.color=kind==='DEAD'?'#e0243b':'#8fb4ff';o.style.opacity=1;
 setTimeout(()=>respawn(kind),2600)}
function respawn(kind){const h=findFree(2*BS+1,2*BS+3,[1]);P.x=h.x;P.y=h.y;P.hp=100;P.car=null;S.wanted=0;S.unseen=0;S.bust=0;S.over=0;S.desc={veh:0,outfit:0};
 S.cash=Math.max(0,S.cash-(kind==='DEAD'?100:50));copsOnFoot.length=0;$('over').style.opacity=0;$('status').textContent='';
 for(const c of cars)if(c.kind==='cop'){c.mode='patrol';c.tgt=null}
 say('Pidge: You paid the fee. Back to work.')}
