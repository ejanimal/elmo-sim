/* ---------- state ---------- */
// S: the world clock, weather, money, wanted level and messages. P: the player.
// Every field the game uses is listed here, so this is the place to look up what state exists.
const START=findFree(2*BS+1,2*BS+3,[1]);
// What the simulation reads from the outside world each step (main.js sets them before stepping), so it never calls
// into the renderer: P.view is the camera's heading (walking keys are relative to it), aimA/aimX/aimZ/aimH below.
// LIMITS: how many people may be about (render/perf.js lowers it on weak machines) and particles kept.
const LIMITS={peds:60,parts:400};
const S={hour:16.4,weather:'clear',wt:rnd(120,200),rain:0,cash:0,time:0,paused:true,over:0,shake:0,
 wanted:0,unseen:0,seenNow:false,bust:0,
 status:'',                    // the line under the stars (SPOTTED, SEARCHING 9s...); ui/hud.js shows it
 overKind:'',overT:0,          // over: 1 while WASTED/BUSTED shows; overKind 'DEAD' or 'BUSTED'; overT: seconds to respawn
 swum:false,                       // Pidge has remarked on your first swim (sim/beach.js)
 toastText:'',toastCol:'#fff',toastN:0,   // the big centre message (toast()); toastN counts them so the HUD sees a new one
stunHeat:0,desc:{veh:0,outfit:0},reports:[],block:0,
 heat:{},heatDecay:0,          // heat: how much each block remembers your crimes, keyed by bk()
 msgs:[],msgT:0,toastT:0,thefts:0,             // thefts: recent cars stolen (sim/crime.js noteTheft)
 found:[],job:null,hint:'',  // found: hidden packages picked up (indexes into PACKAGES); job: a taxi fare or street race (sim/jobs.js); hint: what E does here

 slow:0,hitstop:0,             // slow: seconds of slow motion left (a big crash, a knockout); hitstop: a punch's freeze
 robbing:0,raceCool:0,fareWait:0,sprayed:false,   // robbing: when you last robbed a till; raceCool: when the last race ended; fareWait: next taxi fare;
 // sprayed: this visit to the spray shop is done (drive out to use it again)
 shop:false,settings:false,inv:false};   // shop: the gun shop menu is open, settings: the T menu, inv: the Z inventory (the game waits for all three)
const P={x:START.x,y:START.y,a:0,hp:100,car:null,fire:0,outfit:0,
 view:0,                          // the camera's heading, set by main.js: W walks that way
 gun:'fists',arms:{},             // arms: guns bought at the gun shop, {id:{mag, res}} (rounds loaded, rounds spare)
 reloadT:0,bloom:0,flash:0,kick:0,trig:false,   // bloom: extra spread from firing fast; kick: recoil for the arm pose
 punchT:0,punchSide:0,          // punchT: a punch is being thrown (for the arm animation); punchSide: 1 right, 0 left
 punchN:0,lastPunch:-9,punchKind:'jab',landing:null,   // the combo (sim/weapons.js punch); landing: a fist on its way to someone
 hurtT:0,                         // just hit: Rook flinches
 downT:0,                         // tackled by an officer: Rook is on the ground this long (sim/police.js)
 wade:false,swim:false,            // in the sea off the beach: wading, or out of his depth and swimming (sim/beach.js)
 inside:null,ix:0,iy:0,           // the room you are in and where in it (sim/interiors.js)
 duty:false};                     // taxi duty: fares wave you down
let aimA=0,aimX=0,aimZ=0;       // where the mouse points on the ground (updateAim in render/camera.js; main.js calls it before stepping)
let aimH=-1;                    // height of the body part under the mouse, or -1 when the mouse is not over anyone
// The player's jacket colors; G cycles through them.
const OUTFITS=['#4a3a30','#2f3b4a','#5a2f2f','#3f4a36'];

/* ---------- saving: heat, cash, bought guns and found packages persist between visits ---------- */
const SAVE_KEY='cc_save';
// A save is checked field by field before it is used: a broken or hand-edited one can't put NaN cash, unknown guns
// or junk into the game. Anything that doesn't check out is left at its new-game value.
const SAVE_GUNS=['pistol','shotgun','smg','rifle','bomb'];   // guns you can own (sim/weapons.js GUNS)
function readSave(text){const out={};let sv;try{sv=JSON.parse(text||'{}')}catch(e){return out}
 if(!sv||typeof sv!=='object')return out;
 const num=(v,lo,hi)=>typeof v==='number'&&Number.isFinite(v)&&v>=lo&&v<=hi;
 if(sv.heat&&typeof sv.heat==='object'){const h={};for(const k in sv.heat)if(/^\d+,\d+$/.test(k)&&num(sv.heat[k],0,10))h[k]=sv.heat[k];out.heat=h}
 if(num(sv.cash,0,1e9))out.cash=Math.floor(sv.cash);
 if(sv.arms&&typeof sv.arms==='object'){const a={};for(const id of SAVE_GUNS){const m=sv.arms[id];if(m&&num(m.mag,0,999)&&num(m.res,0,99999))a[id]={mag:Math.floor(m.mag),res:Math.floor(m.res)}}out.arms=a}
 if(Array.isArray(sv.found))out.found=[...new Set(sv.found.filter(i=>Number.isInteger(i)&&i>=0&&i<1000))];
 return out}
{let text=null;try{text=localStorage.getItem(SAVE_KEY)}catch(e){}   // storage can be blocked (private mode, file://)
 const sv=readSave(text);if(sv.heat)S.heat=sv.heat;if(sv.cash)S.cash=sv.cash;if(sv.arms)P.arms=sv.arms;if(sv.found)S.found=sv.found}
let saveDirty=false;
function markSave(){saveDirty=true}   // call after changing S.heat, S.cash, P.arms or S.found; written at most every few seconds
function flushSave(){if(!saveDirty)return;saveDirty=false;try{localStorage.setItem(SAVE_KEY,JSON.stringify({heat:S.heat,cash:S.cash,arms:P.arms,found:S.found}))}catch(e){}}
addEventListener('pagehide',flushSave);

const bk=(x,y)=>Math.floor(x/T/BS)+','+Math.floor(y/T/BS);
const cars=[],peds=[],bolts=[],parts=[],decals=[],events=[];
// blasts: explosions still burning or smoking ({x, y, t: seconds since, big}; render/explosions.js draws the fireball,
// shock ring, smoke column and flying debris). scorches: black burn marks where they went off ({x, y, r, t}).
const blasts=[],scorches=[],BLAST_LIFE=14,SCORCH_LIFE=240;
const CARCOL=['#b83a3a','#3a64b8','#d8b53a','#3f9a66','#858b98','#dfe1e6','#7a4ac2','#2b2d33'];
let carId=0,pedId=0,blastN=0;
function say(text){S.msgs.push(text);}
// A subtitle at the bottom of the screen for someone talking to you (a clerk, a passenger); ui/hud.js draws SUB.
const SUB={who:'',text:'',t:0};
function subtitle(who,text){SUB.who=who;SUB.text=text;SUB.t=1.6+text.length*.06}
function toast(t,col){S.toastText=t;S.toastCol=col||'#fff';S.toastT=2.2;S.toastN++}   // ui/hud.js shows it
function puff(x,y,n,col,sp,life,grav){for(let i=0;i<n;i++){const a=Math.random()*6.283,s=rnd(.2,1)*sp;parts.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,life:rnd(.5,1)*life,max:life,col,r:rnd(1.5,3.5),g:grav||0})}}
function addShake(v){S.shake=Math.max(S.shake,v)}
