/* ======== HUD: health, cash, stars, clock, Pidge messages, toasts ======== */
function hud(dt){
 $('hpn').textContent=Math.max(0,Math.round(P.hp));$('hp').firstElementChild.style.width=clamp(P.hp,0,100)+'%';
 const c=P.car;$('vlab').style.display=c?'flex':'none';$('vh').style.display=c?'block':'none';if(c){$('vhn').textContent=Math.max(0,Math.round(c.hp));$('vh').firstElementChild.style.width=clamp(c.hp,0,100)+'%'}
 weaponHud();$('cash').textContent='$'+S.cash;
 const w=Math.floor(S.wanted),st=$('st').children;for(let i=0;i<5;i++)st[i].className=i<w?('on'+(S.seenNow?' blink':'')):'';
 const zn=zoneName(P.x,P.y);if($('zn').textContent!==zn)$('zn').textContent=zn;
 const hh=Math.floor(S.hour),mm=Math.floor((S.hour%1)*60);
 $('clk').textContent=String(hh).padStart(2,'0')+':'+String(mm).padStart(2,'0')+' · '+(S.rain>.5?'RAIN':'CLEAR');
 if(S.msgs.length&&S.msgT<=0){const m=S.msgs.shift();$('tt').textContent=m.replace(/^Pidge:\s*/,'');S.msgT=5;$('talk').style.opacity=1}
 S.msgT-=dt;if(S.msgT<=-6&&!S.msgs.length)$('talk').style.opacity=0;
 if(S.toastT>0){S.toastT-=dt;if(S.toastT<=0)$('toast').style.opacity=0}
 shopUI()}
// The weapon bar: name and rounds (loaded / spare); the bar fills as you reload, or shows the magazine.
function weaponHud(){const g=GUNS[P.gun],m=P.arms[P.gun],bar=$('hv').firstElementChild;let w,txt;
 if(P.gun==='stun'){w=1-Math.max(0,P.fire)/g.rate;txt='∞'}
 else if(P.reloadT>0){w=1-P.reloadT/g.reload;txt='RELOADING'}
 else{w=m.mag/g.mag;txt=m.mag+' / '+m.res}
 bar.style.width=clamp(w*100,0,100)+'%';bar.style.background=P.gun==='stun'?'':'#ffb547';
 if($('wn').textContent!==g.name)$('wn').textContent=g.name;if($('ammo').textContent!==txt)$('ammo').textContent=txt}
