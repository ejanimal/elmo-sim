/* ======== buildings you can walk into: the gun shop, a bodega, a diner, an apartment lobby, a bank and a bomb shop ========
 Each room is built far off the map (render/interiors.js draws it there, at ROOM.ox/oy). While you are inside,
 P.x/P.y stay on the pavement at the street door, so traffic, people and the police carry on around that spot,
 and P.ix/P.iy is where you stand in the room. here() gives whichever of the two you are really at.
 Room coordinates: x across the room, y from the back wall (0) to the street wall (d), where the door is. */
const ROOM_GAP=400,ROOM_FAR=-6000;
const ROOMS=(()=>{
 const taken=[SHOP];
 const front=(tx,ty)=>{const t=findFree(tx,ty,[1]),f=storefront(Math.floor(t.x/T),Math.floor(t.y/T),taken);taken.push(f);return f};
 // solid: furniture you can't walk through [x0, y0, x1, y1, height, kind]; spots: places where E does something
 const list=[
  {kind:'gun',name:'IRONSIDE ARMS',door:SHOP,w:110,d:80,
   solid:[[18,26,92,33,7,'counter'],[0,0,110,8,18,'rack']],
   clerk:{x:55,y:17,look:7,line:'What can I get you?'},
   spots:[{x:55,y:40,r:16,act:'shop',hint:'GUN COUNTER'}]},
  {kind:'bodega',name:'BODEGA',door:front(2*BS+1,BS+6),w:100,d:90,
   solid:[[54,22,94,29,7,'counter'],[10,38,40,46,11,'shelf'],[10,58,40,66,11,'shelf'],[0,0,46,7,15,'shelf'],[94,30,100,80,14,'fridge']],
   clerk:{x:74,y:13,look:12,line:'Hey papi, what you need?'},
   spots:[{x:74,y:37,r:15,act:'snack',hint:'SANDWICH  $5'}]},
  {kind:'diner',name:'STARLITE DINER',door:front(3*BS+6,2*BS+1),w:130,d:80,
   solid:[[16,20,114,27,7,'counter'],[6,46,24,62,6,'booth'],[34,46,52,62,6,'booth'],[78,46,96,62,6,'booth'],[106,46,124,62,6,'booth']],
   clerk:{x:65,y:12,look:21,line:'Sit anywhere, hon.'},
   spots:[{x:65,y:34,r:16,act:'meal',hint:'BLUE PLATE SPECIAL  $12'}]},
  {kind:'lobby',name:'THE ALDEN',door:front(BS+6,2*BS+6),w:90,d:100,
   solid:[[8,44,16,74,6,'couch'],[54,30,82,37,8,'desk'],[0,0,90,4,30,'elevator']],
   clerk:{x:68,y:22,look:3,line:'Evening, Mr. Rook.'},
   spots:[{x:24,y:59,r:14,act:'rest',hint:'REST A FEW HOURS'}]},
  // the bank: tellers behind bulletproof glass, the vault at the back. rob: how long you must keep the gun on the
  // teller, what the bags hold, and the wanted level it brings
  {kind:'bank',name:'FIRST CITY BANK',door:front(5*BS+4,3*BS+1),w:150,d:110,
   solid:[[20,30,130,38,8,'teller'],[60,0,90,6,30,'vault'],[14,70,22,78,34,'pillar'],[128,70,136,78,34,'pillar'],[40,84,70,90,4,'bench'],[80,84,110,90,4,'bench']],
   clerk:{x:75,y:20,look:31,line:'Good afternoon. How can I help?'},
   rob:{time:6,min:2500,max:6000,stars:3,again:600,msg:'BANK ROBBED'},
   spots:[{x:75,y:46,r:16,act:'bank',hint:'CHECK YOUR BALANCE'}]},
  // the bomb shop: a back-street place where E buys sticky bombs (sim/weapons.js GUNS.bomb)
  {kind:'bombs',name:'BOOM TOWN',door:front(9*BS+6,BS+6),w:90,d:80,
   solid:[[14,24,76,31,7,'counter'],[0,0,90,7,16,'crates'],[82,30,90,70,12,'crates']],
   clerk:{x:45,y:15,look:44,line:'Nothing here goes off by itself. Mostly.'},
   spots:[{x:45,y:40,r:16,act:'bombs',hint:'STICKY BOMBS'}]}];
 list.forEach((R,i)=>{R.ox=ROOM_FAR-i*ROOM_GAP;R.oy=ROOM_FAR;R.id=i;R.guests=[];R.robT=0;R.robbedAt=-1e9;R.alarmAt=-1e9;R.doorOpen=0;R.doorT=0;
  R.clerk.x+=R.ox;R.clerk.y+=R.oy;R.clerk.a=Math.PI/2;R.clerk.id=900000+i;R.clerk.hp=100;
  for(const s of R.spots){s.x+=R.ox;s.y+=R.oy}
  R.exit={x:R.ox+R.w/2,y:R.oy+R.d-6}});
 return list})();
function here(){return P.inside?{x:P.ix,y:P.iy}:P}
function roomBlocked(R,x,y,r){
 if(x<R.ox+r||x>R.ox+R.w-r||y<R.oy+r||y>R.oy+R.d-r)return true;
 for(const b of R.solid)if(x>R.ox+b[0]-r&&x<R.ox+b[2]+r&&y>R.oy+b[1]-r&&y<R.oy+b[3]+r)return true;
 for(const g of R.guests)if(Math.hypot(x-g.x,y-g.y)<r+3)return true;   // customers (sim/pedmind.js)
 return Math.hypot(x-R.clerk.x,y-R.clerk.y)<r+3}
function doorNear(){if(P.car||P.inside)return null;let best=null,bd=20;for(const R of ROOMS){const d=Math.hypot(P.x-R.door.x,P.y-R.door.y);if(d<bd){bd=d;best=R}}return best}
/* Doors are walked through, not opened with a key. R.door is on the pavement in front of the building, facing the
 street (R.door.a); the wall is half a tile behind it. Walking up to the wall in front of the door takes you in;
 walking out through the doorway inside takes you back out, a step onto the pavement (so you don't walk straight
 back in). Each door swings open as someone comes near (R.doorOpen, 0 shut to 1 open; render/interiors.js). */
// How close to the wall (from the door spot) and how far to the side counts as the doorway; DOOR_DEEP: further in
// than that is past the wall (16 behind the door spot), the other side of the building, not the doorway.
const DOOR_IN=6,DOOR_HALF=7,DOOR_DEEP=24;
function doorOffset(R,x,y){const c=Math.cos(R.door.a),s=Math.sin(R.door.a),dx=x-R.door.x,dy=y-R.door.y;
 return{toWall:-(dx*c+dy*s),side:-dx*s+dy*c}}      // toWall: how far from the door spot toward the building
function walkInDoor(){if(P.car||P.inside||P.hp<=0)return null;
 for(const R of ROOMS){const o=doorOffset(R,P.x,P.y);if(o.toWall>DOOR_IN&&o.toWall<DOOR_DEEP&&Math.abs(o.side)<DOOR_HALF)return R}return null}
function atRoomExit(R){return P.iy>R.oy+R.d-7&&Math.abs(P.ix-R.exit.x)<8}
function updateDoors(dt){
 for(const R of ROOMS){let want=0;
  if(P.inside===R)want=Math.hypot(P.ix-R.exit.x,P.iy-R.exit.y)<22?1:0;
  else if(!P.inside&&!P.car){const o=doorOffset(R,P.x,P.y);if(o.toWall>-14&&o.toWall<DOOR_DEEP&&Math.abs(o.side)<14)want=1}
  if(R.doorT>0){R.doorT-=dt;want=1}                 // held open a moment after someone goes through
  R.doorOpen+=clamp(want-R.doorOpen,-dt*2.2,dt*4)}}
function clerkSay(R,t){const c=R.clerk;c.says=t;c.sayT=3;subtitle(R.kind==='diner'?'Waitress':R.kind==='lobby'?'Doorman':'Clerk',t)}

function enterRoom(R){P.inside=R;R.doorT=.8;P.x=R.door.x;P.y=R.door.y;P.ix=R.exit.x;P.iy=R.exit.y-6;P.a=-Math.PI/2;
 keys.j=false;mouse.down=false;
 seedGuests(R);clerkSay(R,R.clerk.line)}
function leaveRoom(){const R=P.inside;if(!R)return;P.inside=null;
 P.x=R.door.x+Math.cos(R.door.a)*8;P.y=R.door.y+Math.sin(R.door.a)*8;P.a=R.door.a;R.robT=0;R.doorT=.8}

// One step while inside: walk around the room, use the counter, rob the till.
function updateInside(dt){const R=P.inside;
 const sp=keys.Shift?34:16,fx=Math.cos(P.view),fz=Math.sin(P.view);let ix=0,iz=0;
 if(keys.w||keys.ArrowUp){ix+=fx;iz+=fz}if(keys.s||keys.ArrowDown){ix-=fx;iz-=fz}
 if(keys.d||keys.ArrowRight){ix-=fz;iz+=fx}if(keys.a||keys.ArrowLeft){ix+=fz;iz-=fx}
 const l=Math.hypot(ix,iz)||1;ix=ix/l*sp;iz=iz/l*sp;
 const nx=P.ix+ix*dt;if(!roomBlocked(R,nx,P.iy,4))P.ix=nx;const ny=P.iy+iz*dt;if(!roomBlocked(R,P.ix,ny,4))P.iy=ny;
 const aiming=mouse.down||keys.j;
 if(aiming)P.a=aimA;else if(ix||iz){const ta=Math.atan2(iz,ix);P.a+=angDiff(P.a,ta)*Math.min(1,dt*14)}
 const c=R.clerk;if(c.sayT>0){c.sayT-=dt;if(c.sayT<=0)c.says=null}
 // what E does here, shown as a hint
 const spot=R.spots.find(s=>Math.hypot(P.ix-s.x,P.iy-s.y)<s.r);
 if(atRoomExit(R)){leaveRoom();return}            // out through the doorway
 S.hint=spot?'<kbd>E</kbd> '+spot.hint:'';
 robTill(R,dt,aiming);                            // (may replace the hint with the robbery's progress)
 if(!pressed.e)return;
 delete pressed.e;                                // so the same press doesn't also take a car outside
 if(spot)useSpot(R,spot)}
function useSpot(R,s){
 if(s.act==='shop'){S.shop=true;keys.j=false;mouse.down=false;return}
 if(s.act==='snack'||s.act==='meal'){const cost=s.act==='snack'?5:12,heal=s.act==='snack'?30:100;
  if(P.hp>=100){clerkSay(R,R.kind==='diner'?'You look fed to me, sugar.':'You good, you don\'t need nothing.');return}
  if(S.cash<cost){clerkSay(R,'No money, no food. Sorry.');return}
  S.cash-=cost;P.hp=Math.min(100,P.hp+heal);markSave();toast('+'+Math.round(heal)+' HEALTH','#35e0c2');
  clerkSay(R,R.kind==='diner'?pick(['Coffee\'s on the house.','Enjoy, hon.']):pick(['There you go, my friend.','Five bucks. Enjoy.']));return}
 if(s.act==='bombs'){const g=GUNS.bomb,cost=P.arms.bomb?g.ammoPrice:g.price;
  if(S.cash<cost){clerkSay(R,'Bombs cost $'+cost+'. Come back richer.');return}
  buyGun('bomb');clerkSay(R,pick(['Stick it, walk away, don\'t look back.','Four seconds. Count them.','Pleasure doing business.']));return}
 if(s.act==='bank'){clerkSay(R,'Your balance is $'+S.cash+'. Have a nice day.');return}
 if(s.act==='rest'){if(S.wanted>=1){clerkSay(R,'Not with the police outside, Mr. Rook.');return}
  P.hp=100;S.hour=(S.hour+3)%24;toast('RESTED · 3 HOURS PASS','#8fb4ff');clerkSay(R,'Sleep well, Mr. Rook.')}}
// Pointing a real gun at the clerk of the bodega or the diner for 3 seconds empties the till; at the bank it takes
// longer, pays far more and brings three stars. Armed robbery is a serious crime and a wanted level, and the police
// know where you are until you leave. R.rob overrides the till's numbers (the bank).
const ROB_TIME=3,TILL={time:ROB_TIME,min:110,max:300,stars:1.5,again:240,msg:'ROBBED'};
function robTill(R,dt,aiming){
 if(R.kind!=='bodega'&&R.kind!=='diner'&&R.kind!=='bank')return;
 const rule=R.rob||(R.kind==='diner'?{...TILL,min:150,max:380}:TILL);
 const g=GUNS[P.gun],c=R.clerk,dx=c.x-P.ix,dy=c.y-P.iy;
 const pointing=aiming&&g.price&&!g.bomb&&Math.abs(angDiff(P.a,Math.atan2(dy,dx)))<.45&&Math.hypot(dx,dy)<(R.kind==='bank'?130:95);
 c.handsUp=pointing&&S.time-R.robbedAt>4;
 if(!pointing){R.robT=Math.max(0,R.robT-dt*.5);return}
 if(S.time-R.robbedAt<rule.again){if(!c.says)clerkSay(R,R.kind==='bank'?'The vault\'s empty! You cleaned us out!':'The register\'s empty! You already took it!');return}
 if(R.robT===0){clerkSay(R,R.kind==='bank'?pick(['Okay! Okay! Filling the bags!','Please, I have kids!','Don\'t hurt anyone!']):pick(['Whoa, whoa! Okay! Okay!','Don\'t shoot! Please!','Take it easy, man!']));
  if(R.kind==='bank'&&S.time-R.alarmAt>60){addWanted(1,'BANK ALARM');S.robbing=S.time;R.alarmAt=S.time}}   // once, not each time you aim again                   // the silent alarm goes off at once
 R.robT+=dt;S.hint=(R.kind==='bank'?'FILLING THE BAGS ':'EMPTYING THE TILL ')+Math.round(R.robT/rule.time*100)+'%';
 if(R.robT<rule.time)return;
 const take=ri(rule.min,rule.max);
 S.cash+=take;R.robT=0;R.robbedAt=S.time;markSave();toast(rule.msg+' +$'+take,'#ffb62e');
 clerkSay(R,'Take it and get out!');
 crime(3,R.door.x,R.door.y);addWanted(rule.stars,R.kind==='bank'?'BANK ROBBERY':'STORE ROBBERY');S.robbing=S.time;
 if(R.kind==='bank')say('Pidge: That\'s a LOT of money. And a LOT of police. Run!')}
// Inside, the police can't see you, unless you just robbed this place.
function hiddenInside(){return!!P.inside&&!(S.robbing&&S.time-S.robbing<60&&P.inside.robbedAt===S.robbing)}
