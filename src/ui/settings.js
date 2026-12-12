/* ======== the settings menu ========
 T opens it (sim/player.js sets S.settings; main.js stops the simulation while it is open).
 Graphics goes through setQuality in render/perf.js, the same as the O key; sound and the
 performance numbers are the M and P toggles. Every row is a set of buttons; the lit one is the current choice. */
let setShown=false;
// O and P: quality and the performance numbers (they change the screen, not the game, so they are handled here,
// before the simulation steps; main.js calls this only while the game runs, as before).
function screenKeys(){if(pressed.o){delete pressed.o;toggleQuality()}if(pressed.p){delete pressed.p;togglePerf()}}
const SET_ROWS=[
 {name:'GRAPHICS',note:'AUTO lowers or raises quality to keep the game smooth. HIGH: shadows, bloom, reflections, sharp. LOW: fastest.',
  opts:[['auto','AUTO'],['high','HIGH'],['medium','MEDIUM'],['low','LOW']],
  get:()=>PERF.mode,set:v=>setQuality(v,true)},
 {name:'SOUND',note:'Engine, traffic, rain, gunfire.',opts:[[true,'ON'],[false,'OFF']],get:()=>!AU.muted,set:v=>{AU.muted=!v}},
 {name:'PERFORMANCE',note:'Frame rate and timings in the corner.',opts:[[true,'SHOW'],[false,'HIDE']],
  get:()=>PERF.show,set:v=>{if(PERF.show!==v)togglePerf()}}];
function settingsUI(){
 if(S.settings!==setShown){setShown=S.settings;$('set').hidden=!S.settings;
  if(S.settings){renderSettings();$('setlist').querySelector('button[aria-pressed="true"]')?.focus()}}}
function renderSettings(){
 const list=$('setlist');list.textContent='';
 for(const r of SET_ROWS){const row=document.createElement('div');row.className='row';
  row.innerHTML='<div><b></b><small></small></div><div class="opts"></div>';
  row.querySelector('b').textContent=r.name;row.querySelector('small').textContent=r.note;
  const box=row.querySelector('.opts');
  for(const[v,label]of r.opts){const btn=document.createElement('button');btn.type='button';btn.textContent=label;
   btn.setAttribute('aria-pressed',String(r.get()===v));
   btn.addEventListener('click',()=>{r.set(v);renderSettings();list.children[SET_ROWS.indexOf(r)].querySelector('[aria-pressed="true"]')?.focus()});
   box.appendChild(btn)}
  list.appendChild(row)}
 $('setnow').textContent='NOW DRAWING: '+QNAMES[PERF.level]+' · '+(PERF.pr*100|0)+'% RES'}
function closeSettings(){S.settings=false;for(const k in pressed)delete pressed[k];mouse.down=false;keys.j=false}
$('setx').addEventListener('click',closeSettings);
addEventListener('keydown',e=>{if(!S.settings)return;const k=e.key.toLowerCase();
 if(k==='escape'||k==='t'){e.preventDefault();closeSettings()}});
