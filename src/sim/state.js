/* ---------- state ---------- */
// S: the world clock, weather, money, wanted level and messages. P: the player.
// Every field the game uses is listed here, so this is the place to look up what state exists.
const START=findFree(2*BS+1,2*BS+3,[1]);
const S={hour:16.4,weather:'clear',wt:rnd(120,200),rain:0,cash:0,time:0,paused:true,over:0,shake:0,
 wanted:0,unseen:0,seenNow:false,bust:0,stunHeat:0,desc:{veh:0,outfit:0},reports:[],block:0,
 heat:{},heatDecay:0,          // heat: how much each block remembers your crimes, keyed by bk()
 msgs:[],msgT:0,toastT:0,thefts:0,             // thefts: recent cars stolen (sim/crime.js noteTheft)
 found:[],job:null,hint:'',  // found: hidden packages picked up (indexes into PACKAGES); job: a taxi fare or street race (sim/jobs.js); hint: what E does here

 shop:false,settings:false};   // shop: the gun shop menu is open, settings: the T menu is open (the game waits for both)
const P={x:START.x,y:START.y,a:0,hp:100,car:null,fire:0,outfit:0,
 gun:'fists',arms:{},             // arms: guns bought at the gun shop, {id:{mag, res}} (rounds loaded, rounds spare)
 reloadT:0,bloom:0,flash:0,kick:0,trig:false,   // bloom: extra spread from firing fast; kick: recoil for the arm pose
 punchT:0,punchSide:0};          // punchT: a punch is being thrown (for the arm animation); punchSide: 1 right, 0 left
let aimA=0,aimX=0,aimZ=0;       // where the mouse points on the ground (set by updateAim in render/camera.js)
let aimH=-1;                    // height of the body part under the mouse, or -1 when the mouse is not over anyone
// The player's shirt colors; T cycles through them.
const OUTFITS=['#4a3a30','#2f3b4a','#5a2f2f','#3f4a36'];

/* ---------- saving: heat, cash, bought guns and found packages persist between visits ---------- */
const SAVE_KEY='cc_save';
try{const sv=JSON.parse(localStorage.getItem(SAVE_KEY)||'{}');if(sv.heat)S.heat=sv.heat;if(sv.cash)S.cash=sv.cash;if(sv.arms)P.arms=sv.arms;if(Array.isArray(sv.found))S.found=sv.found}catch(e){}
let saveDirty=false;
function markSave(){saveDirty=true}   // call after changing S.heat, S.cash, P.arms or S.found; written at most every few seconds
function flushSave(){if(!saveDirty)return;saveDirty=false;try{localStorage.setItem(SAVE_KEY,JSON.stringify({heat:S.heat,cash:S.cash,arms:P.arms,found:S.found}))}catch(e){}}
addEventListener('pagehide',flushSave);

const bk=(x,y)=>Math.floor(x/T/BS)+','+Math.floor(y/T/BS);
const cars=[],peds=[],bolts=[],parts=[],decals=[],events=[];
const CARCOL=['#b83a3a','#3a64b8','#d8b53a','#3f9a66','#858b98','#dfe1e6','#7a4ac2','#2b2d33'];
let carId=0,pedId=0;
function say(text){S.msgs.push(text);}
// A subtitle at the bottom of the screen for someone talking to you (a clerk, a passenger); ui/hud.js draws SUB.
const SUB={who:'',text:'',t:0};
function subtitle(who,text){SUB.who=who;SUB.text=text;SUB.t=1.6+text.length*.06}
function toast(t,col){const e=$('toast');e.textContent=t;e.style.color=col||'#fff';e.style.opacity=1;S.toastT=2.2}
function puff(x,y,n,col,sp,life,grav){for(let i=0;i<n;i++){const a=Math.random()*6.283,s=rnd(.2,1)*sp;parts.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,life:rnd(.5,1)*life,max:life,col,r:rnd(1.5,3.5),g:grav||0})}}
function addShake(v){S.shake=Math.max(S.shake,v)}
