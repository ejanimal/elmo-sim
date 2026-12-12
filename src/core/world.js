/* ---------- the map: a grid of city blocks made of tiles ----------
   T = tile size in world units, BS = tiles per block side, BW = blocks per map side.
   Simulation x/y is world x/z in 3D (2D y becomes 3D z; 3D y is height). */
const T=32,BS=12,BW=20,W=BW*BS,H=BW*BS;
// The city: Manhattan west of the river (block column RIVER), Queens east of it, the Bronx along the top,
// Brooklyn along the bottom (block rows from BROOKLYN down). BRIDGES: block rows whose top road crosses the river.
const RIVER=8,BROOKLYN=14,BRIDGES=[2,6,10,14,17];
// The elevated train runs over the avenue on the west side of this block column, the whole length of the map
// (render/train.js builds it; it is scenery, so the simulation ignores it).
const EL_COL=3;
// Landmark towers (block column, block row, kind); render/buildings.js builds them.
const LANDMARKS=[[6,4,'esb'],[6,6,'chrysler'],[2,10,'wtc'],[7,3,'woolworth'],[5,3,'round'],[3,6,'round']];
const DX=[1,0,-1,0],DY=[0,1,0,-1];

/* ---------- world ---------- */
const cityRng=rng(20261206);   // shapes the city: the same every visit
const tile=new Uint8Array(W*H); // 0 road 1 sidewalk 2 building 3 park 4 water 5 sand
const blocks=[];
const PAL=[['#7b3c35','#5a2a26'],['#34506a','#223648'],['#8a867e','#625f59'],['#223040','#151e2a'],['#2f6a6a','#1d4646'],['#6d4a7a','#47304f'],['#a9a395','#77735f']];
for(let bj=0;bj<BW;bj++)for(let bi=0;bi<BW;bi++){
 let kind='bld';
 if(bi===RIVER)kind='water';
 else if(bi===4&&bj>=3&&bj<=6)kind='park';              // Central Park
 else if(bi===3&&bj===9)kind='park';                    // Washington Square
 else if((bi===2||bi===3)&&bj===16)kind='park';         // Prospect Park
 else if(bi===12&&(bj===6||bj===7))kind='park';         // Flushing Meadows
 else if(bi===15&&bj===2)kind='park';                   // Astoria Park
 else if(bi===16&&(bj===12||bj===13))kind='park';       // Forest Park
 else if(bi===5&&bj===5)kind='ts';
 else if(cityRng()<.06)kind='plaza';
 const mid=1-Math.hypot(bi-5,bj-5)/9;
 const p=PAL[Math.floor(cityRng()*PAL.length)];
 // An alley cuts through the middle of many ordinary blocks (not midtown's towers or the landmarks), like real
 // New York blocks: a narrow walkway between the two rows of buildings.
 const midtown=Math.hypot(bi-5.5,bj-5)<2.6,landmark=LANDMARKS.some(l=>l[0]===bi&&l[1]===bj);
 const alley=kind==='bld'&&!midtown&&!landmark&&cityRng()<.45;
 blocks.push({bi,bj,kind,alley,h:34+cityRng()*70+Math.max(0,mid)*95,c:p[0],d:p[1],sign:cityRng()<.8?pick(['#ff3b6b','#35e0c2','#ffb62e','#6a8bff','#d95bff']):null,hasAc:cityRng()<.7});
}
// Coney Island: the south shore of Brooklyn, west of the river, is a beach instead of a row of blocks. Its street
// stays; then a boardwalk (a sidewalk row), sand (tile 5) and the sea (water you can swim in). Set after the city's
// random draws so the rest of the city is the same as before.
const BEACH_ROW=BW-1,SAND_LY=3,SEA_LY=7;
for(const b of blocks)if(b.bj===BEACH_ROW&&b.bi<RIVER){b.kind='beach';b.alley=false}
const BEACH_Y0=(BEACH_ROW*BS+SAND_LY)*T,SEA_Y=(BEACH_ROW*BS+SEA_LY)*T,BEACH_X1=RIVER*BS*T;   // where the sand starts, the waterline, the east end
const SEA_LEVEL=-1.2;                         // the height of calm water (3D y); sim/beach.js adds the waves
// The ground under the beach and the sea (3D y): the sand slopes gently down from the boardwalk to the waterline,
// then the sea floor keeps going down. A swimmer is out of their depth about 100 units out.
function beachY(y){return y<SEA_Y?1.6-2.2*(y-BEACH_Y0)/(SEA_Y-BEACH_Y0):Math.max(-34,-.6-(y-SEA_Y)*.075)}
const blockAt=(tx,ty)=>blocks[Math.floor(ty/BS)*BW+Math.floor(tx/BS)];
for(let ty=0;ty<H;ty++)for(let tx=0;tx<W;tx++){
 const b=blockAt(tx,ty),lx_=tx%BS,ly=ty%BS;let t;
 if(b.kind==='water')t=(BRIDGES.includes(b.bj)&&ly<2)?0:4;
 else if(b.kind==='beach'&&ly>=2)t=ly===2?1:ly<SEA_LY?5:4;     // the boardwalk, the sand, the sea
 else if(lx_<2||ly<2)t=0;
 else if(b.kind==='park')t=3;
 else if(lx_===2||lx_===BS-1||ly===2||ly===BS-1)t=1;
 else if(b.alley&&ly===BS/2+1)t=1;                     // the alley (between the north and south rows of buildings)
 else t=b.kind==='plaza'?1:2;
 tile[ty*W+tx]=t;
}
const tileAt=(tx,ty)=>(tx<0||ty<0||tx>=W||ty>=H)?2:tile[ty*W+tx];
// The sea off the beach: you can swim there, out past the south edge of the map up to SEA_REACH from the shore
// (the river you cannot swim in).
const SEA_REACH=700;
const seaAt=(x,y)=>y>=SEA_Y&&y<SEA_Y+SEA_REACH&&x>=0&&x<BEACH_X1&&(y>=H*T||tileAt(Math.floor(x/T),Math.floor(y/T))===4);
const solidAt=(x,y)=>{const t=tileAt(Math.floor(x/T),Math.floor(y/T));return t===2||t===4};
const hitsWorld=(x,y,r)=>solidAt(x-r,y-r)||solidAt(x+r,y-r)||solidAt(x-r,y+r)||solidAt(x+r,y+r);
function zoneName(x,y){const bi=Math.floor(x/T/BS),bj=Math.floor(y/T/BS);
 if(y>=BEACH_Y0&&x<BEACH_X1)return'Coney Island';
 if(bi===RIVER)return'East River Bridge';
 if(bi===12&&(bj===6||bj===7))return'Flushing Meadows';
 if(bi===15&&bj===2)return'Astoria Park';
 if(bi===16&&(bj===12||bj===13))return'Forest Park';
 if(bi>RIVER)return'Queens';
 if(bi===4&&bj>=3&&bj<=6)return'Central Park';
 if(bi===5&&bj===5)return'Times Square';
 if(bi===3&&bj===9)return'Washington Sq';
 if((bi===2||bi===3)&&bj===16)return'Prospect Park';
 if(bj>=BROOKLYN)return'Brooklyn';
 if(bj>=9&&bi<=3)return'Financial District';
 if(bj>=10)return'Lower East Side';
 if(bj<2)return'The Bronx';
 return'Manhattan'}
// The nearest corner as a New York address: the avenue (block column) and the cross street (block row).
const AVES=['11th Ave','10th Ave','Amsterdam Ave','Broadway','5th Ave','Madison Ave','Park Ave','Lexington Ave','','Vernon Blvd','21st St','Crescent St','Steinway St','31st St','Broadway','Northern Blvd','Woodside Ave','Roosevelt Ave','Queens Blvd','Junction Blvd'];
function crossStreet(x,y){const bi=clamp(Math.round(x/T/BS),0,BW-1),bj=clamp(Math.round(y/T/BS),0,BW-1),n=bj*6+14;
 const th=n%100>=11&&n%100<=13?'th':['th','st','nd','rd'][n%10]||'th';return(AVES[bi]||AVES[bi+1])+' & '+n+th+' St'}
function findFree(tx,ty,types=[0,1]){for(let r=0;r<30;r++)for(let dy=-r;dy<=r;dy++)for(let dx=-r;dx<=r;dx++){if(Math.max(Math.abs(dx),Math.abs(dy))!==r)continue;const x=tx+dx,y=ty+dy;if(types.includes(tileAt(x,y)))return{x:x*T+T/2,y:y*T+T/2}}return{x:tx*T,y:ty*T}}
// A shop front: the sidewalk tile nearest (tx, ty) that has a building behind it and open ground in front.
// a: the way the front faces (toward the street). taken: other shop fronts; this one keeps clear of them.
function storefront(tx,ty,taken=[]){
 for(let r=0;r<16;r++)for(let dy=-r;dy<=r;dy++)for(let dx=-r;dx<=r;dx++){if(Math.max(Math.abs(dx),Math.abs(dy))!==r)continue;
  const x=tx+dx,y=ty+dy;if(tileAt(x,y)!==1)continue;
  const px=x*T+T/2,py=y*T+T/2;if(taken.some(o=>Math.hypot(o.x-px,o.y-py)<4*T))continue;
  for(let d=0;d<4;d++)if(tileAt(x+DX[d],y+DY[d])===2&&tileAt(x-DX[d],y-DY[d])!==2)return{x:px,y:py,a:Math.atan2(-DY[d],-DX[d])}}
 const f=findFree(tx,ty,[1]);return{x:f.x,y:f.y,a:0}}
const sidewalks=[],roads=[];
for(let ty=0;ty<H;ty++)for(let tx=0;tx<W;tx++){const t=tile[ty*W+tx];if(t===1||t===3)sidewalks.push([tx,ty]);if(t===0)roads.push([tx,ty])}
function laneDirs(tx,ty){const d=[],lx_=tx%BS,ly=ty%BS;if(ly<2)d.push(ly===1?0:2);if(lx_<2)d.push(lx_===1?1:3);return d}
