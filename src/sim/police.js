/* ---------- police ---------- */
const copsOnFoot=[];
function copTarget(){return P.car||P}
function updateWantedLevel(dt){
 // reports from 911 callers raise a small wanted level
 // 911 calls: the police arrive a while after the call (r.t), so you have time to get away
 for(let i=S.reports.length-1;i>=0;i--){const r=S.reports[i];r.t-=dt;if(r.t<=0){S.reports.splice(i,1);if(S.wanted<1)addWanted(1,'911 CALL');S.desc={veh:r.car,outfit:r.out}}}
 S.thefts=Math.max(0,S.thefts-dt/150);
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
 const desiredCars=w===0?4:2+Math.floor(w*1.5);
 let copCars=cars.filter(c=>c.kind==='cop');
 // new police cars come from out of sight and drive to you; they never pop up next to you
 if(copCars.length<desiredCars&&Math.random()<dt*.8){const c=spawnCar('cop',w?480:520,w?800:900);if(c){c.mode=w?'respond':'patrol';c.tgt=w?{x:P.x,y:P.y}:null}}
 const tgt=copTarget();
 for(const c of copCars){
  if(c.wreck)continue;
  if(w===0){c.mode='patrol';c.tgt=null;if(dist(c,P)>900&&copCars.length>desiredCars)c.remove=true;continue}
  const seesP=dist(c,tgt)<300&&(copSees(c));
  if(seesP){c.mode='chase';c.tgt={x:tgt.x,y:tgt.y}}
  else if(S.unseen<6){c.mode='respond';c.tgt={x:P.x,y:P.y}}
  else{c.mode='search';c.tgt=c.tgt||{x:P.x,y:P.y}}
  // ram
  if(c.mode==='chase'&&P.car&&dist(c,P.car)<22){hurtCar(P.car,9*dt,false);P.car.vx*=.995}
  // stop and arrest on foot
  if(!P.car&&c.mode==='chase'&&dist(c,P)<60&&c.v<40&&!c.deployed){c.deployed=true;c.v=0;c.mode='block';for(let k=0;k<2;k++)copsOnFoot.push({x:c.x+rnd(-10,10),y:c.y+rnd(-10,10),a:0,hp:60,maxHp:60,stun:0,sees:false,walk:0})}
  if(c.mode==='block'&&!copsOnFoot.some(o=>o.hp>0&&dist(o,c)<120)){c.mode='chase';c.deployed=false}
 }
 // roadblocks on the 3+ star bridge
 if(w>=3&&!S.block&&P.car&&Math.random()<dt*.15){const t=findFree(Math.floor((P.x+rnd(-300,300))/T),Math.floor((P.y+rnd(-300,300))/T),[0]);if(dist(t,P)>200){for(let k=0;k<2;k++){const c=mkCar(t.x+k*18,t.y,0,'cop');c.mode='block';c.a=Math.PI/2;cars.push(c)}S.block=12;say('Pidge: Roadblock ahead!')}}
 if(S.block>0)S.block-=dt;else S.block=0;
 // officers on foot
 for(let i=copsOnFoot.length-1;i>=0;i--){const o=copsOnFoot[i];
  if(o.kvx||o.kvy)stumble(o,dt);
  if(o.hp<=0){if(o.dyT>0){o.dyT-=dt;if(o.dyT<=0)bodyDown(o)}if(settleBody(o,dt,true))copsOnFoot.splice(i,1);continue}
  if(o.crawl){o.crawlT+=dt;    // shot in the leg: out of the chase, dragging themselves toward cover
   if(dist(o,P)>900){copsOnFoot.splice(i,1);continue}   // left behind: gone once far away
   if(o.crawlT>1.8){const ta=Math.atan2(o.y-P.y,o.x-P.x);o.a+=angDiff(o.a,ta)*Math.min(1,dt*.6);o.hitA=o.a;pedMove(o,Math.cos(o.a)*3.2,Math.sin(o.a)*3.2,dt);drip(o,dt,2.2,true)}
   continue}
  if(o.stun>0){o.stun-=dt;continue}
  if(o.stagger>0){o.stagger-=dt;continue}
  if(w===0){const ax=o.x-P.x,ay=o.y-P.y,d=Math.hypot(ax,ay)||1;pedMove(o,ax/d*14,ay/d*14,dt);o.a=Math.atan2(ay,ax);o.walk+=dt*4;if(d>420)copsOnFoot.splice(i,1);continue}   // off duty: they walk away
  const t=copTarget(),dx=t.x-o.x,dy=t.y-o.y,d=Math.hypot(dx,dy)||1;o.a=Math.atan2(dy,dx);
  // officers run a little slower than you sprint, so on foot you can get away
  if(d>18){const sp=d>200?30:38;const nx=o.x+dx/d*sp*dt,ny=o.y+dy/d*sp*dt;if(!hitsWorld(nx,o.y,4))o.x=nx;if(!hitsWorld(o.x,ny,4))o.y=ny;o.walk+=dt*8}
  else if(!P.car&&!P.inside){S.bust+=dt;if(S.bust>2.6)return gameOver('BUSTED')}   // arrested after being held ~2.5 s
  if(w>=2&&d<300&&Math.random()<dt*.2&&P.car){hurtCar(P.car,5,false);burst(300,.08,'square',.08,.5)}
 }
 if(!P.car&&!copsOnFoot.some(o=>o.hp>0&&!o.crawl&&!(o.stun>0)&&dist(o,P)<18))S.bust=Math.max(0,S.bust-dt*2);
 // remove flagged cars
 for(let i=cars.length-1;i>=0;i--)if(cars[i].remove&&cars[i]!==P.car)cars.splice(i,1)
}
function gameOver(kind){if(S.over)return;S.over=1;const o=$('over');o.textContent=kind==='DEAD'?'WASTED':'BUSTED';o.style.color=kind==='DEAD'?'#e0243b':'#8fb4ff';o.style.opacity=1;
 setTimeout(()=>respawn(kind),2600)}
function respawn(kind){const h=findFree(2*BS+1,2*BS+3,[1]);P.x=h.x;P.y=h.y;P.inside=null;P.hp=100;P.car=null;S.wanted=0;S.unseen=0;S.bust=0;S.over=0;S.desc={veh:0,outfit:0};
 S.cash=Math.max(0,S.cash-(kind==='DEAD'?100:50));markSave();copsOnFoot.length=0;$('over').style.opacity=0;$('status').textContent='';
 for(const c of cars)if(c.kind==='cop'){c.mode='patrol';c.tgt=null}
 say('Pidge: You paid the fee. Back to work.')}
