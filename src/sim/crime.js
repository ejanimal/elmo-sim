/* ---------- crime, memory and wanted level ---------- */
// Serious crimes (sev >= 1.5: shooting or killing someone, ramming a police car, robbery) make everyone near
// panic, and some of them call 911. Small ones (a punch, taking a car) only upset the people right there:
// nobody calls the police over those. Stealing car after car is the exception (see noteTheft).
const SERIOUS=1.5;
function crime(sev,x,y,victim){
 const serious=sev>=SERIOUS;
 if(serious)events.push({kind:'shot',x,y,r:140,t:1.2});
 const k=bk(x,y);S.heat[k]=Math.min(10,(S.heat[k]||0)+sev*(serious?.6:.25));
 markSave();
 // social web: friends of the victim remember
 if(serious&&victim&&victim.friend){const f=pedById(victim.friend);if(f&&f.state!=='dead'&&f.state!=='dying'&&f.state!=='down'&&f.state!=='crawl'){f.state='flee';f.t=0;f.threat={x:P.x,y:P.y};say_(f,'Hey! That was my friend!')}}
 // witnesses
 for(const p of peds)if(p!==victim&&!p.gang&&p.state!=='dead'&&p.state!=='dying'&&p.state!=='down'&&p.state!=='crawl'&&Math.hypot(p.x-x,p.y-y)<(serious?150:45)&&p.state!=='flee'){p.state='flee';p.t=0;p.call=serious;p.threat={x,y};if(Math.random()<.4)say_(p,pick(['Somebody call the cops!','Did you see that?!','He is crazy!']))}
 if(sev>=1.4)S.stunHeat=Math.min(5,S.stunHeat+sev*.3);
}
// A 911 call: the police are dispatched and arrive a while later (t seconds), not the moment someone dials.
function reportCrime(){if(S.reports.length<3)S.reports.push({x:P.x,y:P.y,car:P.car?P.car.id:0,out:P.outfit,t:rnd(7,12)})}
// Taking one car gets you nothing. Take car after car and the reports add up: the 3rd within a few minutes
// brings a wanted star, the 5th two. S.thefts counts recent thefts and wears off by one every 2.5 minutes.
function noteTheft(x,y){S.thefts+=1;const n=Math.floor(S.thefts+.01);
 if(n===2)say('Pidge: Two cars. People are starting to notice.');
 if(n>=3){addWanted(n>=5?1.2:1,'CAR THEFT REPORTED');if(n===3)say('Pidge: That is a pattern now. The cops are looking for a car thief.')}}
function addWanted(n,why){const old=Math.floor(S.wanted);S.wanted=Math.min(5,S.wanted+n);S.unseen=0;if(Math.floor(S.wanted)>old){toast('WANTED '+'★'.repeat(Math.floor(S.wanted)),'#ffb62e');say('Pidge: Cops are on you. '+(S.wanted>=3?'Roadblocks coming!':'Break line of sight.'))}if(why)$('status').textContent=why}
function fx(kind,x,y,r,t){events.push({kind,x,y,r,t:t||1})}
function updateEvents(dt){for(const e of events)e.t-=dt;for(let i=events.length-1;i>=0;i--)if(events[i].t<=0)events.splice(i,1)}
