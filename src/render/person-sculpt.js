/* ======== realistic people, part 2: sculpting one person ======== */
// Head shape from a unit sphere: narrower jaw, flatter face, rounder back of skull.
function headFn(x,y,z){let X=x*.8,Y=y*.92,Z=z*.66;
 if(y<-.1){const k=(-.1-y)/.9;Z*=1-.32*k;if(x>0)X*=1-.1*k}
 if(y<-.7&&x>.3)X+=.04;
 if(x>.55)X=.44+(X-.44)*.6;
 if(x<-.2&&y>-.3)X*=1.06;
 return[X,Y,Z]}
function hairFn(style){return(x,y,z)=>{
 let hide=(x>.22&&y<.4)||(style!=='long'&&y<-.32)||(style!=='long'&&Math.abs(z)>.55&&y<.08&&x>-.35);
 let X=x*.86,Y=y*.99,Z=z*.72;
 if(style==='mid'&&y>.3)Y*=1.09;
 if(style==='slick'&&y>.15){Y+=.1*sat(x+.4);X+=.04}
 if(style==='buzz'){X*=.965;Y*=.965;Z*=.965}
 if(style==='crop'){if(y<.35){X*=.97;Z*=.95}else{Y*=1.05;X*=1.01}}
 if(style==='puff'){X*=1.12;Y*=1.12;Z*=1.18}
 if(hide){X*=.78;Y*=.78;Z*=.78}
 return[X,Y,Z]}}
const GCACHE={};
function personGeo(a,sk){
 const key=JSON.stringify([a,sk]);if(GCACHE[key])return GCACHE[key];
 const F=!!a.f,pr=F?PROF_F:PROF_M,pb=new PB(),hc=a.hair||'#111',slc=a.slc||a.top,shZ=F?1.62:1.85,lk=F?.88:1,waist=a.untucked?6.95:7.55,hs=a.hs||'short';
 const plaid=(c,u,y)=>a.plaid?shade(c,1-.13*(Math.sin(u*18)>.5)-.13*(Math.sin(y*11)>.5)):c;
 const lip=F?'#a4525c':shade(sk,.78),eye=a.eye||'#3a2616',noBelt=a.skirt||a.coat||a.sh||a.untucked;
 // torso: one smooth tube, colored by region (pants, shirt, vest, open jacket, skin at the neck)
 const torsoCol=(x,y,z)=>{const r=profAt(pr,y),fr=(x-r[3])/r[2],az=Math.abs(z)/r[1];
  if(y<waist)return a.skirt||a.pants;
  if(y>10.5&&!a.collar)return sk;
  if(a.sl==='none'&&az>.72&&y>9.5)return sk;
  return a.vest?a.vest:plaid(a.top,Math.atan2(z,x),y)};
 pb.add(loft(dense(pr,.24),24,0,0,true,true),torsoCol,(x,y,z)=>y<6.95?W1('root'):y<7.95?WB('root','spine',y-6.95):y<8.7?W1('spine'):y<9.3?WB('spine','chest',(y-8.7)/.6):W1('chest'));
 if(a.vest&&!a.tac)pb.add(frontPanel(pr,8.25,10.42,(y,w)=>(y-8.25)*.36),a.top,(x,y)=>y<8.7?W1('spine'):y<9.3?WB('spine','chest',(y-8.7)/.6):W1('chest'));
 if(a.inner)pb.add(frontPanel(pr,7.62,10.3,(y,w)=>w*.3),a.inner,(x,y)=>y<8.7?W1('spine'):y<9.3?WB('spine','chest',(y-8.7)/.6):W1('chest'));
 if(a.placket){const tw2=(y,w)=>.16;pb.add(frontPanel(pr,6.98,10.4,tw2,.035),shade(a.top,.8),(x,y)=>y<8.7?W1('spine'):W1('chest'));
  for(let y=7.4;y<10.3;y+=.62)pb.add(boxG(.04,.09,.09,frontAt(pr,y)+.06,y,0),'#d8d0c0',y<8.7?W1('spine'):W1('chest'));
  for(const s2 of [-1,1]){const y=9.55,fx=frontAt(pr,y);pb.add(boxG(.05,.72,.62,fx+.02,y,s2*.78),shade(a.top,.95),W1('chest'));pb.add(boxG(.07,.2,.66,fx+.05,y+.3,s2*.78),shade(a.top,.86),W1('chest'))}}
 if(a.untucked)pb.add(loft(grow(pr,6.9,7.2,.06),32,0,0,false,false),shade(a.top,.9),WB('root','spine',.3));
 // neck and head
 pb.add(loft([[10.5,.47,.5,0],[11.0,.43,.45,.03],[11.5,.4,.42,.05]],12,0,0,false,false),sk,(x,y)=>y<11?WB('chest','neck',(y-10.5)/.5+.3):WB('neck','head',(y-11)/.5));
 pb.add(ellip(0,0,0,.04,11.97,0,16,12,headFn),sk,W1('head'));
 for(const s of [-1,1]){
  pb.add(ellip(.05,.075,.12,.665,12.02,s*.24),'#f2efe8',W1('head'));
  pb.add(ellip(.03,.055,.06,.705,12.02,s*.24,8,6),eye,W1('head'));
  pb.add(boxG(.05,.05,.28,.69,12.15,s*.25,0,0),hc,W1('head'));
  pb.add(ellip(.1,.2,.06,.0,11.92,s*.67,8,6),sk,W1('head'))}
 pb.add(ellip(.17,.28,.11,.72,11.8,0,10,8),sk,W1('head'));
 pb.add(ellip(.05,.045,.19,.69,11.52,0,10,6),lip,W1('head'));
 // hair, beards and hats
 if(hs!=='bald')pb.add(ellip(0,0,0,-.02,12.0,0,16,12,hairFn(['cap','beanie','pcap','brim'].includes(hs)?'buzz':hs)),hc,W1('head'));
 if(hs==='long')pb.add(loft([[12.1,.72,.52,-.38],[11.2,.74,.46,-.42],[10.3,.68,.32,-.5],[9.8,.58,.2,-.5]],16,0,0,false,true),hc,W1('head'));
 if(hs==='bun')pb.add(ellip(.34,.32,.34,-.8,12.5,0),hc,W1('head'));
 if(hs==='spiky')for(let i=-1;i<=1;i++)pb.add(cylG(0,.22,.55,0,12.95,i*.3,6),hc,W1('head'));
 if(hs==='cap'){const h=a.hat||'#222';pb.add(ellip(0,0,0,-.03,12.42,0,18,10,(x,y,z)=>y<-.05?[x*.6,y*.3,z*.5]:[x*.9,y*.6,z*.76]),h,W1('head'));pb.add(boxG(.8,.05,.95,.82,12.38,0,0,-.12),h,W1('head'))}
 if(hs==='pcap'){const h=a.hat||'#14203d';pb.add(cylG(.8,.72,.5,-.02,12.72,0,18),h,W1('head'));pb.add(cylG(.74,.74,.14,-.02,12.5,0,18),'#0b0b0d',W1('head'));pb.add(boxG(.5,.05,.95,.7,12.47,0,0,-.2),'#0b0b0d',W1('head'));pb.add(boxG(.04,.18,.16,.78,12.7,0),'#d8b84a',W1('head'))}
 if(hs==='brim'){const h=a.hat;pb.add(cylG(.62,.72,.6,0,12.9,0,16),h,W1('head'));pb.add(cylG(1.4,1.4,.06,0,12.6,0,22),h,W1('head'));pb.add(cylG(.73,.73,.12,0,12.66,0,16),shade(h,.6),W1('head'))}
 if(hs==='beanie'){const h=a.hat||'#555';pb.add(ellip(0,0,0,0,12.32,0,18,10,(x,y,z)=>y<-.3?[x*.6,-.2,z*.5]:[x*.92,y*.78,z*.78]),h,W1('head'));pb.add(loft([[12.02,.79,.92,0],[12.3,.8,.93,0]],18,0,0,false,false),shade(h,.85),W1('head'))}
 if(a.band)pb.add(loft([[12.28,.7,.84,.02],[12.45,.69,.83,.02]],18,0,0,false,false),a.band,W1('head'));
 if(a.beard==='full')pb.add(ellip(0,0,0,.04,11.97,0,16,12,(x,y,z)=>{const h=headFn(x,y,z),keep=(x>-.1&&y<-.2&&!(x>.6&&Math.abs(z)<.32&&y>-.6))||(Math.abs(z)>.5&&y<.1&&x>-.2&&y>-.5);const k=keep?1.06:.8;return[h[0]*k,h[1]*k,h[2]*k]}),hc,W1('head'));
 if(a.beard==='stubble'){const sc='#'+tc(sk).clone().lerp(tc(hc),.26).getHexString();pb.add(ellip(0,0,0,.04,11.97,0,16,12,(x,y,z)=>{const h=headFn(x,y,z),keep=(x>-.15&&y<-.18&&!(x>.62&&Math.abs(z)<.3&&y>-.55&&y<-.38))||(Math.abs(z)>.48&&y<.12&&x>-.25&&y>-.5);const k=keep?1.012:.8;return[h[0]*k,h[1]*k,h[2]*k]}),sc,W1('head'));pb.add(boxG(.04,.1,.36,.735,11.62,0),sc,W1('head'))}
 if(a.beard==='mus'||a.beard==='full')pb.add(boxG(.06,.07,.34,.74,11.62,0),hc,W1('head'));
 if(a.glasses){pb.add(boxG(.04,.1,.62,.72,12.04,0),'#151515',W1('head'));for(const s of [-1,1])pb.add(boxG(.03,.14,.22,.725,12.02,s*.24),'#2a3440',W1('head'))}
 if(a.earpiece)pb.add(ellip(.06,.1,.06,0,11.9,.72,6,4),'#111',W1('head'));
 // clothing extras on the torso
 if(!noBelt){pb.add(loft(grow(pr,7.42,7.7,.045),32,0,0,false,false),a.belt||shade(a.pants,.55),WB('root','spine',.55));pb.add(boxG(.05,.2,.3,frontAt(pr,7.55)+.06,7.55,0),'#c9b36a',W1('spine'))}
 if(a.collar){pb.add(loft([[10.52,.68,.58,0],[10.88,.62,.53,.02]],18,0,0,false,false),a.collar,WB('chest','neck',.3));for(const s of [-1,1])pb.add(boxG(.05,.32,.22,.62,10.55,s*.2,0,.3),a.collar,W1('chest'))}
 if(a.tie){pb.add(boxG(.14,.2,.24,.86,10.42,0),shade(a.tie,.8),W1('chest'));pb.add(boxG(.06,.95,.32,1.02,9.95,0,0,.3),a.tie,W1('chest'));pb.add(boxG(.06,1.2,.38,1.15,9.0,0,0,-.1),a.tie,WB('spine','chest',.6))}
 if(a.vest&&!a.tac)for(let i=0;i<3;i++){const y=8.15-i*.28;pb.add(boxG(.05,.08,.08,frontAt(pr,y)+.04,y,0),'#cfcfcf',W1('spine'))}
 if(a.tac){pb.add(loft(grow(pr,7.75,10.25,.12),32,0,0,false,false),a.vest,(x,y)=>y<8.7?W1('spine'):W1('chest'));for(const s of [-1,1])pb.add(boxG(.3,.55,.5,frontAt(pr,8.2)+.3,8.2,s*.55),shade(a.vest,.75),W1('spine'))}
 if(a.vestPatch)pb.add(boxG(.04,.36,.7,frontAt(pr,9.8)+.17,9.8,-.65),'#d8dadc',W1('chest'));
 if(a.badge)pb.add(boxG(.05,.3,.24,frontAt(pr,9.75)+.06+(a.tac?.12:0),9.75,-.8),a.badge,W1('chest'));
 if(a.radio){pb.add(boxG(.22,.45,.22,frontAt(pr,10)+.12,10.0,.95),'#111',W1('chest'));pb.add(boxG(.45,.9,.35,.2,6.95,1.62),'#111',W1('root'))}
 if(a.jersey)pb.add(boxG(.04,.9,.8,frontAt(pr,9)+.03,9.0,0),a.jersey,W1('chest'));
 if(a.stripe)a.stripe.forEach((c,i)=>pb.add(boxG(.04,2.4,.22,frontAt(pr,9)+.03,9.0,(i-(a.stripe.length-1)/2)*.6),c,W1('chest')));
 if(a.tape)pb.add(loft(grow(pr,8.5,8.8,.035),32,0,0,false,false),'#dcdcdc',W1('chest'));
 if(a.hood)pb.add(ellip(.55,.38,.85,-.72,10.6,0),a.top,W1('chest'));
 if(a.bag&&!a.strap){pb.add(boxG(.9,2.3,1.9,-1.5,9.0,0),a.bag,W1('chest'));for(const s of [-1,1])pb.add(boxG(.06,2.2,.22,1.08,9.3,s*.75),'#222',W1('chest'))}
 if(a.strap){pb.add(boxG(.05,4.4,.26,1.12,8.6,.15,.5),a.strap,W1('chest'));pb.add(boxG(.05,4.4,.26,-1.06,8.6,.15,.5),a.strap,W1('chest'));pb.add(boxG(.5,1.2,1.6,-1.3,7.1,-.6),a.bag||'#222',W1('root'))}
 if(a.skirt)pb.add(loft([[7.6,1.47,1.02,0],[6.3,1.78,1.38,0],[5.0,2.02,1.66,0]],28,0,0,false,false),a.skirt,W1('root'));
 if(a.coat)pb.add(loft([[7.6,1.62,1.1,0],[6.0,1.86,1.36,0],[4.2,2.0,1.6,0]],28,0,0,false,false),a.coat,W1('root'));
 // arms and hands
 for(const [side,s] of [['L',-1],['R',1]]){const cz=s*shZ,ua='ua'+side,fa='fa'+side,ha='ha'+side;
  const upc=(x,y,z)=>a.sl==='none'?sk:(a.sl==='short'&&y<9.25)?sk:plaid(slc,Math.atan2(z-cz,x)*.55,y);
  pb.add(loft(dense([[7.9,.36*lk,.37*lk,0],[8.8,.42*lk,.45*lk,0],[9.7,.47*lk,.5*lk,0],[10.3,.5*lk,.54*lk,0],[10.5,.44*lk,.48*lk,0]],.18).concat([[10.66,.34*lk,.37*lk,0],[10.76,.19*lk,.21*lk,0],[10.8,.06,.06,0]]),16,0,cz,true,false),upc,(x,y)=>y>9.9?WB(ua,'chest',(y-9.9)/.85*.5):y<8.3?WB(ua,fa,(8.3-y)/.4*.5):W1(ua));
  const fc=(x,y,z)=>a.sl==='long'?(y<6.1?shade(slc,.9):plaid(slc,Math.atan2(z-cz,x)*.55,y)):sk;
  pb.add(loft(dense([[5.85,.26*lk,.27*lk,0],[6.5,.33*lk,.34*lk,0],[7.3,.39*lk,.41*lk,.03],[7.9,.36*lk,.37*lk,0]],.3),9,0,cz,false,true),fc,(x,y)=>y>7.5?WB(fa,ua,(y-7.5)/.4*.5):y<6.2?WB(fa,ha,(6.2-y)/.35*.4):W1(fa));
  const hand=a.glove||sk;
  pb.add(ellip(.22*lk,.44*lk,.12,.02,5.38,cz,10,8),hand,W1(ha));
  pb.add(ellip(.08,.2,.07,.2,5.6,cz-s*.06,6,6),hand,W1(ha))}
 // legs and shoes
 for(const [side,s] of [['L',-1],['R',1]]){const cz=s*.85,th='th'+side,sh='sh'+side,ft='ft'+side,lp=!(a.sh||a.skirt),k=lp?1.04:1;
  const thc=(x,y)=>a.skirt?sk:(a.sh&&y<4.7)?sk:a.pants;
  pb.add(loft(dense([[3.55,.53*k*lk,.57*k,0],[4.4,.6*k*lk,.7*k,.03],[5.4,.72*k*lk,.88*k,.05],[6.3,.8*k*lk,.98*k,0],[6.9,.8*k*lk,1.0*k,0]],.3),12,0,cz,false,false),thc,(x,y)=>y>6.3?WB(th,'root',(y-6.3)/.6*.6):y<3.95?WB(th,sh,(3.95-y)/.4*.5):W1(th));
  const sr=lp?[[3.55,.53,.57,0],[3.0,.51,.56,-.02],[2.2,.49,.53,-.04],[1.3,.45,.47,0],[.75,.44,.46,0],[.52,.44,.46,0]]:[[3.55,.5,.54,.02],[3.0,.48,.6,-.05],[2.4,.47,.62,-.1],[1.5,.36,.4,-.03],[.8,.28,.3,0],[.55,.27,.29,0]];
  pb.add(loft(dense(sr.map(r=>[r[0],r[1]*lk,r[2],r[3]]).sort((a,b)=>a[0]-b[0]),.3),10,0,cz,false,true),lp?a.pants:sk,(x,y)=>y>3.15?WB(sh,th,(y-3.15)/.4*.5):y<.95?WB(sh,ft,(.95-y)/.4*.5):W1(sh));
  const sole=a.sole||shade(a.shoe,.6);
  if(a.sandal){pb.add(ellip(.95*lk,.22,.36*lk,.48,.3,cz),sk,W1(ft));pb.add(boxG(.4,.1,.8,.5,.42,cz),a.shoe,W1(ft));pb.add(boxG(2.05,.12,.78,.45,.06,cz),sole,W1(ft))}
  else{pb.add(ellip(1.02*lk,.4,.4*lk,.5,.38,cz,10,7),a.shoe,W1(ft));pb.add(ellip(.45,.42,.4*lk,-.2,.45,cz,10,8),a.shoe,W1(ft));pb.add(boxG(2.12*lk,.18,.8*lk,.42,.09,cz),sole,W1(ft));
   if(a.boot)pb.add(cylG(.46,.48,1.0,0,.95,cz,14),a.shoe,W1(ft))}}
 return GCACHE[key]=pb.build()}
