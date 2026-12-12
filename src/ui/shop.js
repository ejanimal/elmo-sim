/* ======== the gun shop menu ========
 B next to the shop's orange sign opens it (sim/player.js sets S.shop; main.js stops the simulation while it is open).
 Each gun's number key buys it, or two more magazines once you own it; buying goes through buyGun in sim/weapons.js. */
let shopShown=false;
function shopUI(){
 // the prompt over the bottom of the screen: what E does here (S.hint, set by the sim), or the gun shop's B
 const hint=S.shop||S.paused?'':S.hint||(nearShop()?'<kbd>B</kbd> GUN SHOP':''),hel=$('shophint');
 if(hel.innerHTML!==hint)hel.innerHTML=hint;hel.hidden=!hint;
 if(S.shop!==shopShown){shopShown=S.shop;$('shop').hidden=!S.shop;if(S.shop){renderShop();$('shoplist').querySelector('button:not(:disabled)')?.focus()}}}
function renderShop(){
 const list=$('shoplist');list.textContent='';
 for(const id of GUN_IDS){if(!GUNS[id].price||GUNS[id].shop)continue;   // bombs are sold at the bomb shop
  const g=GUNS[id],own=!!P.arms[id],cost=own?g.ammoPrice:g.price;
  const row=document.createElement('div');row.className='row';
  const rate=(1/g.rate).toFixed(g.rate<.2?0:1);
  row.innerHTML='<span class="k">'+g.key+'</span><div><b></b><small>'+gunStopping(g)+' · '+rate+' SHOTS/S · MAG '+g.mag+' · '+(g.auto?'AUTO':'SEMI')+(own?' · '+P.arms[id].res+' SPARE':'')+'</small></div>';
  row.querySelector('b').textContent=g.name;
  const btn=document.createElement('button');btn.type='button';btn.className=own?'own':'';
  btn.textContent=own?'AMMO +'+g.mag*2+'  $'+cost:'BUY  $'+cost;btn.disabled=S.cash<cost;
  btn.addEventListener('click',()=>{buyGun(id);renderShop()});row.appendChild(btn);list.appendChild(row)}
 $('shopcash').textContent='$'+S.cash}
// How hard a gun hits, as the shots to the chest that drop someone (sim/weapons.js ZONES; a shotgun counts its pellets).
function gunStopping(g){const shots=Math.max(1,Math.ceil(ZONES.chest.hits/(g.power*g.pellets)-1e-9));return shots===1?'1 SHOT TO DROP':shots+' CHEST SHOTS TO DROP'}
function closeShop(){S.shop=false;for(const k in pressed)delete pressed[k];mouse.down=false;keys.j=false}
$('shopx').addEventListener('click',closeShop);
addEventListener('keydown',e=>{if(!S.shop)return;const k=e.key.toLowerCase();
 if(k==='escape'||k==='b'){e.preventDefault();closeShop();return}
 const id=GUN_IDS.find(i=>GUNS[i].price&&!GUNS[i].shop&&GUNS[i].key===k);if(id){e.preventDefault();buyGun(id);renderShop()}});
