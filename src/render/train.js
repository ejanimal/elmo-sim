/* ======== the elevated train ========
 A steel viaduct over the avenue on the west side of block column EL_COL (core/world.js), the whole length of the
 map, with two tracks and a four-car train on each. The trains are scenery: their position is worked out from
 the clock, shuttling end to end and slowing into each end. Pillars stand just inside the curb, clear of the lanes. */
const EL_X=EL_COL*BS*T,EL_W=2*T,EL_Y=46,EL_LEN=H*T;
const EL_CX=EL_X+EL_W/2,EL_TRACKS=[EL_CX-12,EL_CX+12];
{
 const steel=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.6,metalness:.55});
 // one block-long piece of viaduct (local z along the line), repeated for every block row
 const L=BS*T,seg=[];
 for(const sx of [-EL_W/2+2,EL_W/2-2])seg.push(colBox(3,6,L,sx,EL_Y-3,L/2,'#3c4a44'),colBox(1,4,L,sx+(sx<0?-1.6:1.6),EL_Y+2,L/2,'#3c4a44'));   // girders, parapets
 seg.push(colBox(EL_W-4,1.2,L,0,EL_Y+.2,L/2,'#4a4d50'));                                                                  // deck
 for(let z=4;z<L;z+=8)seg.push(colBox(EL_W-8,.7,2,0,EL_Y+1.1,z,'#3a2c22'));                                              // ties
 for(const tx of EL_TRACKS)for(const o of [-3.2,3.2])seg.push(colBox(.6,.8,L,tx-EL_CX+o,EL_Y+1.8,L/2,'#9aa0a6'));          // rails
 for(let z=12;z<L;z+=24)for(const sx of [-EL_W/2+2,EL_W/2-2])seg.push(colBox(1.6,8,1.6,sx,EL_Y-9,z,'#33403a'));            // knee braces under the girders
 const segs=[];for(let bj=0;bj<BW;bj++)segs.push([EL_CX,0,bj*L,0]);
 instGeo(merge(seg),steel,segs);
 // pillars every four tiles, skipping the cross streets; a cross beam on top
 const pil=merge([colBox(3,EL_Y-6,3,0,(EL_Y-6)/2,0,'#33403a'),colBox(4.4,1.2,4.4,0,.6,0,'#2a2f2c')]),pils=[];
 for(let ty=0;ty<H;ty++){if(ty%BS<2||ty%4!==2)continue;for(const sx of [-EL_W/2+2,EL_W/2-2])pils.push([EL_CX+sx,0,ty*T+T/2,0])}
 instGeo(pil,steel,pils);
}
// The trains: four cars, a silver body and a strip of windows that glows after dark.
const EL_CAR=50,elBodyM=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.35,metalness:.7}),elWinM=new THREE.MeshBasicMaterial({color:'#2a3440'});
const elTrains=EL_TRACKS.map((x,k)=>{const g=new THREE.Group();
 const body=merge([colBox(10,10,EL_CAR-2,0,7,0,'#b9bec4'),colBox(10.2,1.4,EL_CAR-2,0,2.8,0,'#7a1c24'),colBox(8,1,EL_CAR-6,0,12.4,0,'#8d9399'),
  colBox(6,2.4,4,0,1.4,-EL_CAR/2+8,'#222'),colBox(6,2.4,4,0,1.4,EL_CAR/2-8,'#222')]);
 const win=new THREE.BoxGeometry(10.3,3,EL_CAR-8).translate(0,8.4,0);
 for(let i=0;i<4;i++){const c=new THREE.Group(),b=new THREE.Mesh(body,elBodyM),w=new THREE.Mesh(win,elWinM);b.castShadow=true;c.add(b,w);c.position.z=(i-1.5)*(EL_CAR+2);g.add(c)}
 g.position.set(x,EL_Y+2.2,0);scene.add(g);return{g,k}});
function syncTrain(n){
 elWinM.color.set(n>.3?'#ffe9b0':'#2a3440');
 const m=150,span=EL_LEN-2*m;
 for(const t of elTrains){const ph=S.time*.03+t.k*Math.PI;t.g.position.z=m+span*(.5-.5*Math.cos(ph))}}
