/* ======== the inventory (Z) ========
 Z opens it (sim/player.js sets S.inv; main.js stops the simulation while it is open). It shows what Rook can hold:
 fists, the stun blaster, and every gun from the GUNS table, the ones not bought yet greyed out with their price.
 Picking one goes through selectGun (sim/weapons.js), the same as the number keys, and closes the menu. */
let invShown=false;
function inventoryUI(){
 if(S.inv===invShown)return;
 invShown=S.inv;$('inv').hidden=!S.inv;
 if(S.inv){renderInventory();$('invlist').querySelector('button[aria-pressed="true"]')?.focus()}}
// what a slot says under the weapon's name
function slotNote(id){const g=GUNS[id],a=P.arms[id];
 if(g.melee)return'PUNCH COMBO · 6TH HIT DROPS';
 if(!g.price)return'STUNS · NEVER RUNS OUT';
 if(!a)return'$'+g.price+' AT IRONSIDE ARMS';
 return a.mag+' / '+a.res+' ROUNDS · '+(g.auto?'AUTO':'SEMI')}
function renderInventory(){
 const list=$('invlist');list.textContent='';
 for(const id of GUN_IDS){const g=GUNS[id],owned=!g.price||!!P.arms[id];
  const btn=document.createElement('button');btn.type='button';btn.disabled=!owned;
  btn.setAttribute('aria-pressed',String(P.gun===id));
  btn.innerHTML='<span class="k">'+g.key+'</span><canvas width="180" height="40"></canvas><b></b><small></small>';
  btn.querySelector('b').textContent=g.name;btn.querySelector('small').textContent=slotNote(id);
  drawWeaponIcon(btn.querySelector('canvas').getContext('2d'),id,owned);
  btn.addEventListener('click',()=>equipFromInventory(id));
  list.appendChild(btn)}
 const n=GUN_IDS.filter(id=>GUNS[id].price&&P.arms[id]).length;
 $('invnow').textContent='HOLDING: '+GUNS[P.gun].name+' · '+n+' GUN'+(n===1?'':'S')+' BOUGHT · $'+S.cash}
function equipFromInventory(id){if(GUNS[id].price&&!P.arms[id])return;selectGun(id);toast(GUNS[id].name,'#8fb4ff');closeInventory()}
function closeInventory(){S.inv=false;for(const k in pressed)delete pressed[k];mouse.down=false;keys.j=false}
// A flat silhouette of each weapon, drawn on the slot's little canvas (180 x 40).
function drawWeaponIcon(g,id,owned){
 g.clearRect(0,0,180,40);g.fillStyle=owned?'#d8dce6':'#5a5f6c';g.strokeStyle=g.fillStyle;g.lineWidth=3;g.lineJoin='round';
 const R=(x,y,w,h)=>g.fillRect(x,y,w,h);
 if(id==='fists'){for(const x of [62,96]){g.beginPath();g.ellipse(x,20,15,13,0,0,7);g.fill();g.fillStyle='#1a1d26';for(let k=0;k<3;k++)R(x-10+k*7,12,1.5,9);g.fillStyle=owned?'#d8dce6':'#5a5f6c'}return}
 if(id==='stun'){R(40,12,70,12);R(110,15,22,6);R(60,24,14,14);g.fillStyle='#35e0c2';R(46,15,40,3);R(132,16,6,4);return}
 if(id==='pistol'){R(55,10,62,10);R(58,20,16,18);R(74,20,10,4);g.beginPath();g.arc(80,24,5,0,Math.PI);g.stroke();return}
 if(id==='shotgun'){R(18,14,140,6);R(60,20,60,5);R(18,16,36,14);g.beginPath();g.moveTo(18,16);g.lineTo(4,30);g.lineTo(18,32);g.fill();R(80,25,10,4);return}
 if(id==='smg'){R(42,11,80,11);R(122,14,22,5);R(64,22,10,16);R(88,22,9,14);R(20,13,22,4);R(20,13,4,12);return}
 if(id==='bomb'){R(56,12,60,18);g.fillStyle=owned?'#c22a1a':'#4a2a2a';R(62,15,14,12);R(80,15,14,12);R(98,15,14,12);g.fillStyle='#1a1d26';R(70,8,30,4);   // three sticks taped together
  g.fillStyle=owned?'#6fe36f':'#3a4a3a';R(84,6,6,4);g.strokeStyle=owned?'#d8dce6':'#5a5f6c';g.beginPath();g.moveTo(87,6);g.quadraticCurveTo(100,-2,112,8);g.stroke();return}
 if(id==='rifle'){R(30,15,110,7);R(140,17,30,3);R(70,8,40,6);R(84,22,8,14);R(100,22,10,12);g.beginPath();g.moveTo(30,15);g.lineTo(6,20);g.lineTo(6,32);g.lineTo(30,24);g.fill();return}}
$('invx').addEventListener('click',closeInventory);
addEventListener('keydown',e=>{if(!S.inv)return;const k=e.key.toLowerCase();
 if(k==='escape'||k==='z'){e.preventDefault();closeInventory();return}
 const id=GUN_IDS.find(i=>GUNS[i].key===k);if(id){e.preventDefault();equipFromInventory(id)}});
