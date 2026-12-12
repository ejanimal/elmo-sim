/* ---------- minimap ---------- */
function drawMini(){
 const m=mx,s=mmc.width;m.setTransform(1,0,0,1,0,0);m.clearRect(0,0,s,s);m.save();m.beginPath();m.arc(s/2,s/2,s/2-2,0,6.3);m.clip();
 m.fillStyle='#0a0c10';m.fillRect(0,0,s,s);
 const sc=.28,ctr=s/2,o=P.car||P,ox=ctr-o.x*sc,oy=ctr-o.y*sc;
 const tx0=Math.max(0,Math.floor((o.x-ctr/sc)/T)),tx1=Math.min(W-1,Math.ceil((o.x+ctr/sc)/T)),ty0=Math.max(0,Math.floor((o.y-ctr/sc)/T)),ty1=Math.min(H-1,Math.ceil((o.y+ctr/sc)/T));
 const colz=['#383d4b','#2a2e3a','#14161c','#27503a','#1d3a58','#8a7a58'];   // by tile kind; 5: sand
 for(let ty=ty0;ty<=ty1;ty++)for(let tx=tx0;tx<=tx1;tx++){m.fillStyle=colz[tile[ty*W+tx]];m.fillRect(ox+tx*T*sc,oy+ty*T*sc,T*sc+.6,T*sc+.6)}
 for(const k of cars)if(k.kind==='cop'&&!k.wreck){m.fillStyle=Math.floor(S.time*4)%2?'#ff3040':'#4a60ff';m.fillRect(ox+k.x*sc-3,oy+k.y*sc-3,6,6)}
 m.fillStyle='#ff9a2e';m.fillRect(clamp(ox+SHOP.x*sc,8,s-8)-4,clamp(oy+SHOP.y*sc,8,s-8)-4,8,8);   // the gun shop
 m.fillStyle='#5ab0ff';m.fillRect(clamp(ox+DEPOT.x*sc,8,s-8)-4,clamp(oy+DEPOT.y*sc,8,s-8)-4,8,8);   // the courier depot
 m.fillStyle='#ff5ad1';m.fillRect(clamp(ox+SPRAY.x*sc,8,s-8)-4,clamp(oy+SPRAY.y*sc,8,s-8)-4,8,8);   // the spray shop
 for(const R of ROOMS)if(R.kind!=='gun'){m.fillStyle='#8fe3ff';m.fillRect(ox+R.door.x*sc-3,oy+R.door.y*sc-3,6,6)}   // doors you can walk through
 if(!S.job)for(const R of RACES){const p=R.route[0];m.fillStyle='#fff';m.fillRect(ox+p.x*sc-4,oy+p.y*sc-4,8,8);m.fillStyle='#111';m.fillRect(ox+p.x*sc-4,oy+p.y*sc-4,4,4);m.fillRect(ox+p.x*sc,oy+p.y*sc,4,4)}   // race starts
 if(S.job&&S.job.target){const t=S.job.target;m.fillStyle='#ffb62e';m.beginPath();m.arc(clamp(ox+t.x*sc,10,s-10),clamp(oy+t.y*sc,10,s-10),6,0,6.3);m.fill()}
 if(story.target){m.fillStyle='#35e0c2';m.beginPath();m.arc(clamp(ox+story.target.x*sc,10,s-10),clamp(oy+story.target.y*sc,10,s-10),6,0,6.3);m.fill()}
 m.translate(ctr,ctr);m.rotate(o.a);m.fillStyle='#fff';m.beginPath();m.moveTo(8,0);m.lineTo(-6,-6);m.lineTo(-6,6);m.fill();m.restore()}
