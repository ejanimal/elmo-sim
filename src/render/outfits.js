/* ======== people: about 40 original outfit types ======== */
const SKIN=['#e4b07a','#8d5524','#c68642','#f1c27d','#d9a066','#b9773f','#6f4326'];
const ARCH=[
 {top:'#d9cfb8',sl:'long',pants:'#4b5f84',shoe:'#4a3a2a',hair:'#bdbdbd',hs:'short'},
 {top:'#b5432a',inner:'#2a1a16',sl:'long',pants:'#1c1c20',sh:1,shoe:'#7a5a3a',hair:'#15110e',hs:'short'},
 {top:'#8c8c8c',inner:'#d4d4d4',sl:'long',pants:'#4a5d7c',shoe:'#e8e8e8',hair:'#1a1612',hs:'mid'},
 {top:'#aab4be',inner:'#a4524c',sl:'long',pants:'#6d86a6',shoe:'#4a4a44',hair:'#22190f',hs:'short'},
 {top:'#1d1d21',sl:'long',pants:'#18181b',shoe:'#0c0c0e',hair:'#000',hs:'bald'},
 {top:'#3a3a40',inner:'#9a9ca2',sl:'long',pants:'#25252a',shoe:'#f2f2f2',hair:'#111',hs:'short'},
 {top:'#2d3138',sl:'long',pants:'#58708f',shoe:'#b9b0a0',hair:'#a58c5c',hs:'mid',bag:'#1f1f22'},
 {top:'#3a9aa8',sl:'short',pants:'#8b8f96',sh:1,shoe:'#34343a',hair:'#14100c',hs:'mid',bulk:1.18},
 {top:'#f0f0f2',sl:'long',pants:'#6a6d74',shoe:'#1a1412',hair:'#7a4a2a',hs:'short',tie:'#a63a3a'},
 {top:'#8b8d8f',sl:'none',pants:'#d8d2c4',sh:1,shoe:'#c9c1a8',hair:'#3a2a1a',hs:'short',beard:'mus'},
 {top:'#6b4328',sl:'none',pants:'#3b5b8a',sh:1,shoe:'#5a5448',hair:'#a8431d',hs:'spiky',bulk:1.1},
 {top:'#1c1c20',slc:'#d9d9d9',sl:'long',pants:'#c9b48a',sh:1,shoe:'#2a2a2c',hair:'#14100e',hs:'long'},
 {top:'#e8e0d8',slc:'#7b2c2c',sl:'long',pants:'#4a5c76',shoe:'#e8e8e8',hair:'#14100e',hs:'bald'},
 {top:'#1f1f23',inner:'#caa98a',sl:'long',pants:'#5a7396',shoe:'#e6e6e6',hair:'#1b1510',hs:'mid'},
 {top:'#c9bc9a',sl:'short',pants:'#34425a',shoe:'#1c1c20',hair:'#000',hs:'bald',jersey:'#2a4a8a'},
 {top:'#e8eaee',sl:'long',pants:'#1c1c20',shoe:'#18181a',hair:'#111',hs:'short'},
 {top:'#7fb2e0',sl:'short',pants:'#5d6552',shoe:'#f4f4f4',hair:'#000',hs:'bald',jersey:'#ffffff'},
 {top:'#e0802e',sl:'short',pants:'#18181a',sh:1,shoe:'#f4f4f4',hair:'#222',hs:'short'},
 {top:'#e8a24a',sl:'short',pants:'#3f5f8a',shoe:'#1c1c20',hair:'#111',hs:'short',stripe:['#35a8a0','#e04a7a','#35a8a0']},
 {top:'#f4f4f4',sl:'short',pants:'#f4f4f4',sh:1,shoe:'#f4f4f4',hair:'#c4c4c4',hs:'bald',band:'#ffffff'},
 {top:'#b8a2d8',sl:'short',pants:'#cfcdc4',sh:1,shoe:'#d0d0d0',hair:'#14100e',hs:'mid',badge:'#2a6ac8',bulk:1.08},
 {top:'#7a8aa8',inner:'#c9c9c9',sl:'long',pants:'#4f6a90',shoe:'#6a5a42',hair:'#222',hs:'beanie',hat:'#6a7d60',beard:'full'},
 {top:'#c43b5f',skirt:'#c43b5f',sl:'short',pants:'#e4b07a',shoe:'#1a1a1a',hair:'#3a2415',hs:'long',f:1},
 {top:'#c9a46a',coat:'#c9a46a',sl:'long',pants:'#1c1c20',shoe:'#2a1a12',hair:'#14100e',hs:'long',f:1},
 {top:'#4a8f6a',sl:'long',pants:'#1a1a22',shoe:'#eeeeee',hair:'#6a3a1a',hs:'long',f:1},
 {top:'#2f3a52',skirt:'#2f3a52',sl:'long',pants:'#e4b07a',shoe:'#111111',hair:'#1a1410',hs:'mid',f:1},
 {top:'#35422f',sl:'long',pants:'#46678f',shoe:'#4a3626',hair:'#241a12',hs:'short',collar:'#35422f'},
 {top:'#2c3038',inner:'#5a6676',sl:'long',pants:'#5d6f86',shoe:'#cfd2d8',hair:'#1a1410',hs:'mid',collar:'#2c3038'},
 {top:'#9fb8dc',sl:'long',pants:'#1d1d22',shoe:'#e0702a',sole:'#f2f2f2',hair:'#0f0c0a',hs:'bald',collar:'#9fb8dc'},
 {top:'#1d2c4c',sl:'short',pants:'#d0a878',shoe:'#f2f2f2',hair:'#4a3420',hs:'short',collar:'#1d2c4c'},
 {top:'#141418',inner:'#e8eaee',sl:'long',pants:'#141418',shoe:'#0c0c0e',hair:'#0f0c0a',hs:'short',tie:'#2a2a32',collar:'#e8eaee'},
 {top:'#e6e6ea',sl:'none',pants:'#7e838c',shoe:'#c8c8cc',hair:'#2a1c12',hs:'mid',bag:'#3a5a8a'},
 {top:'#4b4034',inner:'#d8c8a8',sl:'short',pants:'#8a7a5a',shoe:'#5a4630',hair:'#7a4a2a',hs:'long',sandal:1,beard:'full',slc:'#4b4034'},
 {top:'#d8dce2',sl:'long',pants:'#3a4a68',shoe:'#6a5236',hair:'#8a6a3a',hs:'short',glasses:1,collar:'#d8dce2'},
 {top:'#a43a3a',sl:'long',pants:'#2a2c34',shoe:'#18181a',hair:'#5a2a1a',hs:'long',f:1,collar:'#a43a3a'},
 {top:'#e8e0d0',sl:'short',skirt:'#3a5a8a',pants:'#e4b07a',shoe:'#d8d8d8',hair:'#1a1410',hs:'bun',f:1},
 {top:'#f2f2f2',vest:'#1c1c20',tie:'#2a3a6a',pants:'#141418',shoe:'#0c0c0e',hair:'#8a6a3a',hs:'slick',collar:'#f2f2f2',sl:'long'},
 {top:'#3c4a5c',sl:'long',pants:'#2a2a30',shoe:'#3a2a1c',hair:'#111',hs:'puff',collar:'#3c4a5c',glasses:1},
 {top:'#d6c7a8',coat:'#6a4a3a',sl:'long',slc:'#6a4a3a',pants:'#2a2a30',shoe:'#1a1412',hair:'#c8a060',hs:'long',f:1}];
// Gang members (sim/gangs.js): dark streetwear with the gang's colour on a cap, a beanie, a jersey or a headband.
const GANG_FITS=new Map();
function gangLook(p){const g=p.gang.gang;let fits=GANG_FITS.get(g);
 if(!fits){const c=g.col;fits=[{top:'#18181c',sl:'long',pants:'#2a2c34',shoe:'#f0f0f0',hair:'#111',hs:'beanie',hat:c},
  {top:'#202024',sl:'short',pants:'#1c1c20',shoe:'#e8e8e8',hair:'#14100c',hs:'short',jersey:c},
  {top:'#26262c',sl:'long',pants:'#3a4a68',shoe:'#18181a',hair:'#111',hs:'cap',hat:c,collar:'#26262c'},
  {top:'#101014',slc:c,sl:'long',pants:'#18181c',shoe:'#c8c8c8',hair:'#000',hs:'bald',band:c,bulk:1.12},
  {top:c,inner:'#141416',sl:'none',pants:'#22242a',shoe:'#e0e0e0',hair:'#0f0c0a',hs:'crop',bulk:1.08}];GANG_FITS.set(g,fits)}
 const h=Math.imul(p.id,2654435761)>>>0;return{a:fits[h%fits.length],sk:SKIN[(h>>>8)%SKIN.length],b:1+((h>>>14)%8)/100,h:.98+((h>>>20)%8)/100}}
// Beachgoers (sim/beach.js p.beach): swim trunks and swimsuits, bare feet. bare: no shirt (a swimsuit top band
// for women, in the top colour); sh:2: bare legs from the hip.
const BEACH_ARCH=[
 {top:'#2a6fd0',bare:1,sl:'none',pants:'#2a6fd0',sh:1,sandal:1,shoe:'#2a6fd0',hair:'#15110e',hs:'short'},
 {top:'#e0442e',bare:1,sl:'none',pants:'#e0442e',sh:1,sandal:1,shoe:'#e0442e',hair:'#1a1612',hs:'bald'},
 {top:'#1d8a6a',bare:1,sl:'none',pants:'#f2c230',sh:1,sandal:1,shoe:'#f2c230',hair:'#6a4a2a',hs:'mid'},
 {top:'#f0f0f0',sl:'short',pants:'#3a5a8a',sh:1,sandal:1,shoe:'#3a5a8a',hair:'#22190f',hs:'cap',hat:'#e0442e'},
 {top:'#d8306a',bare:1,sl:'none',pants:'#d8306a',sh:2,sandal:1,shoe:'#d8306a',hair:'#3a2415',hs:'long',f:1},
 {top:'#141418',bare:1,sl:'none',pants:'#141418',sh:2,sandal:1,shoe:'#141418',hair:'#14100e',hs:'long',f:1},
 {top:'#f2c230',bare:1,sl:'none',pants:'#f2c230',sh:2,sandal:1,shoe:'#f2c230',hair:'#d8b070',hs:'mid',f:1},
 {top:'#35a8c8',sl:'none',pants:'#f0f0f0',sh:1,sandal:1,shoe:'#35a8c8',hair:'#1a1410',hs:'long',f:1}];
function beachLook(id){const l=pedLook(id),h=Math.imul(id,40503)>>>0;l.a=BEACH_ARCH[h%BEACH_ARCH.length];return l}
function pedLook(id){const h=Math.imul(id,2654435761)>>>0;return{a:ARCH[h%ARCH.length],sk:SKIN[(h>>>8)%SKIN.length],b:.94+((h>>>14)%12)/100,h:.94+((h>>>20)%13)/100}}
function buildPidge(){const g=new THREE.Group();
 g.add(new THREE.Mesh(merge([colBox(2.6,1.9,1.8,0,0,0,'#8e95a3'),colBox(1.3,1.3,1.3,1.5,1.2,0,'#a7aebc'),colBox(.9,.35,.5,2.4,1.1,0,'#e9a33a'),colBox(.9,.9,1.6,1.1,.55,0,'#7a5aa8'),colBox(1.6,.5,1.4,-1.8,.3,0,'#6e7585'),colBox(.2,.3,.3,2.1,1.5,.5,'#111'),colBox(.2,.3,.3,2.1,1.5,-.5,'#111')]),vcMat));
 g.position.set(-.2,11.1,-3.7);g.scale.setScalar(1);return g}
