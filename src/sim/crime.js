/* ---------- crime, memory and wanted level ---------- */
function crime(sev,x,y,victim){
 events.push({kind:'shot',x,y,r:140,t:1.2});
 const k=bk(x,y);S.heat[k]=Math.min(10,(S.heat[k]||0)+sev*.6);
 markSave();
 // social web: friends of the victim remember
 if(victim&&victim.friend){const f=pedById(victim.friend);if(f&&f.state!=='dead'&&f.state!=='dying'&&f.state!=='down'&&f.state!=='crawl'){f.state='flee';f.t=0;f.threat={x:P.x,y:P.y};say_(f,'Hey! That was my friend!')}}
 // witnesses
 for(const p of peds)if(p!==victim&&p.state!=='dead'&&p.state!=='dying'&&p.state!=='down'&&p.state!=='crawl'&&Math.hypot(p.x-x,p.y-y)<150&&p.state!=='flee'){p.state='flee';p.t=0;p.threat={x,y};if(Math.random()<.4)say_(p,pick(['Somebody call the cops!','Did you see that?!','He is crazy!']))}
 if(sev>=1.4)S.stunHeat=Math.min(5,S.stunHeat+sev*.3);
}
function reportCrime(){S.reports.push({x:P.x,y:P.y,car:P.car?P.car.id:0,out:P.outfit,t:5});}
function addWanted(n,why){const old=Math.floor(S.wanted);S.wanted=Math.min(5,S.wanted+n);S.unseen=0;if(Math.floor(S.wanted)>old){toast('WANTED '+'★'.repeat(Math.floor(S.wanted)),'#ffb62e');say('Pidge: Cops are on you. '+(S.wanted>=3?'Roadblocks coming!':'Break line of sight.'))}if(why)$('status').textContent=why}
function fx(kind,x,y,r,t){events.push({kind,x,y,r,t:t||1})}
function updateEvents(dt){for(const e of events)e.t-=dt;for(let i=events.length-1;i>=0;i--)if(events[i].t<=0)events.splice(i,1)}
