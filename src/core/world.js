/* ---------- the map: a grid of city blocks made of tiles ----------
   T = tile size in world units, BS = tiles per block side, BW = blocks per map side.
   Simulation x/y is world x/z in 3D (2D y becomes 3D z; 3D y is height). */
const T=32,BS=12,BW=16,W=BW*BS,H=BW*BS;
// The city: Manhattan west of the river (block column RIVER), Queens east of it, the Bronx along the top,
// Brooklyn along the bottom. BRIDGES: block rows whose top road crosses the river.
const RIVER=8,BRIDGES=[2,6,10,14];
// Landmark towers (block column, block row, kind); render/buildings.js builds them.
const LANDMARKS=[[6,4,'esb'],[6,6,'chrysler'],[2,10,'wtc'],[7,3,'woolworth'],[5,3,'round'],[3,6,'round']];
const DX=[1,0,-1,0],DY=[0,1,0,-1];

/* ---------- world ---------- */
const R=rng(20261206);
const tile=new Uint8Array(W*H); // 0 road 1 sidewalk 2 building 3 park 4 water
const blocks=[];
const PAL=[['#7b3c35','#5a2a26'],['#34506a','#223648'],['#8a867e','#625f59'],['#223040','#151e2a'],['#2f6a6a','#1d4646'],['#6d4a7a','#47304f'],['#a9a395','#77735f']];
for(let bj=0;bj<BW;bj++)for(let bi=0;bi<BW;bi++){
 let kind='bld';
 if(bi===RIVER)kind='water';
 else if(bi===4&&bj>=3&&bj<=6)kind='park';              // Central Park
 else if(bi===3&&bj===9)kind='park';                    // Washington Square
 else if((bi===2||bi===3)&&bj===13)kind='park';         // Prospect Park
 else if(bi===12&&(bj===6||bj===7))kind='park';         // Flushing Meadows
 else if(bi===5&&bj===5)kind='ts';
 else if(R()<.06)kind='plaza';
 const mid=1-Math.hypot(bi-5,bj-5)/9;
 const p=PAL[Math.floor(R()*PAL.length)];
 // An alley cuts through the middle of many ordinary blocks (not midtown's towers or the landmarks), like real
 // New York blocks: a narrow walkway between the two rows of buildings.
 const midtown=Math.hypot(bi-5.5,bj-5)<2.6,landmark=LANDMARKS.some(l=>l[0]===bi&&l[1]===bj);
 const alley=kind==='bld'&&!midtown&&!landmark&&R()<.45;
 blocks.push({bi,bj,kind,alley,h:34+R()*70+Math.max(0,mid)*95,c:p[0],d:p[1],sign:R()<.8?pick(['#ff3b6b','#35e0c2','#ffb62e','#6a8bff','#d95bff']):null,hasAc:R()<.7});
}
const blockAt=(tx,ty)=>blocks[Math.floor(ty/BS)*BW+Math.floor(tx/BS)];
for(let ty=0;ty<H;ty++)for(let tx=0;tx<W;tx++){
 const b=blockAt(tx,ty),lx_=tx%BS,ly=ty%BS;let t;
 if(b.kind==='water')t=(BRIDGES.includes(b.bj)&&ly<2)?0:4;
 else if(lx_<2||ly<2)t=0;
 else if(b.kind==='park')t=3;
 else if(lx_===2||lx_===BS-1||ly===2||ly===BS-1)t=1;
 else if(b.alley&&ly===BS/2+1)t=1;                     // the alley (between the north and south rows of buildings)
 else t=b.kind==='plaza'?1:2;
 tile[ty*W+tx]=t;
}
const tileAt=(tx,ty)=>(tx<0||ty<0||tx>=W||ty>=H)?2:tile[ty*W+tx];
const solidAt=(x,y)=>{const t=tileAt(Math.floor(x/T),Math.floor(y/T));return t===2||t===4};
const hitsWorld=(x,y,r)=>solidAt(x-r,y-r)||solidAt(x+r,y-r)||solidAt(x-r,y+r)||solidAt(x+r,y+r);
function zoneName(x,y){const bi=Math.floor(x/T/BS),bj=Math.floor(y/T/BS);
 if(bi===RIVER)return'East River Bridge';
 if(bi===12&&(bj===6||bj===7))return'Flushing Meadows';
 if(bi>RIVER)return'Queens';
 if(bi===4&&bj>=3&&bj<=6)return'Central Park';
 if(bi===5&&bj===5)return'Times Square';
 if(bi===3&&bj===9)return'Washington Sq';
 if((bi===2||bi===3)&&bj===13)return'Prospect Park';
 if(bj>=12)return'Brooklyn';
 if(bj>=9&&bi<=3)return'Financial District';
 if(bj<2)return'The Bronx';
 return'Manhattan'}
function findFree(tx,ty,types=[0,1]){for(let r=0;r<30;r++)for(let dy=-r;dy<=r;dy++)for(let dx=-r;dx<=r;dx++){if(Math.max(Math.abs(dx),Math.abs(dy))!==r)continue;const x=tx+dx,y=ty+dy;if(types.includes(tileAt(x,y)))return{x:x*T+T/2,y:y*T+T/2}}return{x:tx*T,y:ty*T}}
const sidewalks=[],roads=[];
for(let ty=0;ty<H;ty++)for(let tx=0;tx<W;tx++){const t=tile[ty*W+tx];if(t===1||t===3)sidewalks.push([tx,ty]);if(t===0)roads.push([tx,ty])}
function laneDirs(tx,ty){const d=[],lx_=tx%BS,ly=ty%BS;if(ly<2)d.push(ly===1?0:2);if(lx_<2)d.push(lx_===1?1:3);return d}
