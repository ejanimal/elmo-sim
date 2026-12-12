/* ======== HUD: health, cash, stars, clock, Pidge messages, toasts ======== */
function hud(dt){
 $('hpn').textContent=Math.max(0,Math.round(P.hp));$('hp').firstElementChild.style.width=clamp(P.hp,0,100)+'%';
 const c=P.car;$('vlab').style.display=c?'flex':'none';$('vh').style.display=c?'block':'none';if(c){$('vhn').textContent=Math.max(0,Math.round(c.hp));$('vh').firstElementChild.style.width=clamp(c.hp,0,100)+'%'}
 weaponHud();$('cash').textContent='$'+S.cash;
 const w=Math.floor(S.wanted),st=$('st').children;for(let i=0;i<5;i++)st[i].className=i<w?('on'+(S.seenNow?' blink':'')):'';
 const zn=zoneName(P.x,P.y);if($('zn').textContent!==zn)$('zn').textContent=zn;
 const hh=Math.floor(S.hour),mm=Math.floor((S.hour%1)*60);
 $('clk').textContent=String(hh).padStart(2,'0')+':'+String(mm).padStart(2,'0')+' · '+(S.rain>.5?'RAIN':'CLEAR');
 if(S.msgs.length&&S.msgT<=0){const m=S.msgs.shift(),line=m.replace(/^Pidge:\s*/,'');$('tt').textContent=line;S.msgT=5;$('talk').style.opacity=1;speakLine('Pidge',line,-1);SUB.t=0}   // Pidge has her own box; no subtitle
 // subtitles for whoever is talking
 SUB.t-=dt;const sub=$('sub');if(SUB.t>0){const txt=SUB.who+': '+SUB.text;if(sub.textContent!==txt){sub.innerHTML='<b></b> ';sub.firstChild.textContent=SUB.who.toUpperCase();sub.appendChild(document.createTextNode(SUB.text))}sub.style.opacity=1}else sub.style.opacity=0;
 // the job line: a running taxi fare or race replaces the story's
 {const jt=S.job?S.job.text:STEPS[Math.min(story.step,STEPS.length-1)].t;if($('ot').textContent!==jt)$('ot').textContent=jt}
 S.msgT-=dt;if(S.msgT<=-6&&!S.msgs.length)$('talk').style.opacity=0;
 if(S.toastT>0){S.toastT-=dt;if(S.toastT<=0)$('toast').style.opacity=0}
 shopUI()}
// The weapon bar: name and rounds (loaded / spare); the bar fills as you reload, or shows the magazine.
function weaponHud(){const g=GUNS[P.gun],m=P.arms[P.gun],bar=$('hv').firstElementChild;let w,txt;
 if(!g.mag){w=1-Math.max(0,P.fire)/g.rate;txt=g.melee?'':'∞'}
 else if(P.reloadT>0){w=1-P.reloadT/g.reload;txt='RELOADING'}
 else{w=m.mag/g.mag;txt=m.mag+' / '+m.res}
 bar.style.width=clamp(w*100,0,100)+'%';bar.style.background=g.mag?'#ffb547':'';
 if($('wn').textContent!==g.name)$('wn').textContent=g.name;if($('ammo').textContent!==txt)$('ammo').textContent=txt}
