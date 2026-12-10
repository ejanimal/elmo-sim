/* ---------- weapons: stun blaster ---------- */
function shoot(){
 if(P.fire>0||S.paused||P.hp<=0)return;
 const o=P.car||P;let a;
 if(P.car)a=P.car.a;else a=aimA;
 P.fire=.22;
 bolts.push({x:o.x+Math.cos(a)*12,y:o.y+Math.sin(a)*12,vx:Math.cos(a)*520,vy:Math.sin(a)*520,life:.7});
 burst(900,.12,'square',.12,.3);fx('shot',o.x,o.y,160,.8);
 if(!P.car)P.a=a;
 S.desc.outfit=P.outfit;
}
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
