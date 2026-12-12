/* ---------- Pidge and the story ---------- */
const STEPS=[
 {t:'Walk to the yellow taxi nearby. Press E to get in.',say:'Pidge: Welcome to New York, Rook. Take that taxi-yellow ride. Press E near it.',at:null},
 {t:'Get into the nearby car (E).',say:'Pidge: Any car works. Try the one with the lights on.',at:null},
 {t:'Drive to the pickup in Times Square.',say:'Pidge: Package is at the glowing ring. Obey the lights. Or do not.',at:'ts'},
 {t:'Deliver to the Brooklyn dock.',say:'Pidge: Got it. Now to Brooklyn. Pedestrians remember faces, so be nice.',at:'bk'},
 {t:'Job done. Roam free or earn $200 more.',say:'Pidge: Payment in. This city has a long memory. So do I.',at:null}];
const story={step:0,target:null,done:false};
function setStep(n){story.step=n;const s=STEPS[Math.min(n,STEPS.length-1)];say(s.say);   // ui/hud.js shows the step's text
 if(s.at==='ts')story.target=findFree(5*BS+6,5*BS+6,[0]);else if(s.at==='bk')story.target=findFree(4*BS+6,(BROOKLYN+1)*BS+6,[0]);else story.target=null}   // 'bk': Brooklyn, the block rows from BROOKLYN down
function advance(){if(story.step===1){setStep(2)}else if(story.step===0){setStep(1)}else if(story.step===2){setStep(3);S.cash+=150;markSave();toast('PICKED UP +$150','#35e0c2')}else if(story.step===3){setStep(4);S.cash+=200;markSave();toast('DELIVERED +$200','#35e0c2');story.done=true}}
function updateStory(){const t=story.target;if(!t)return;const o=P.car||P;if(Math.hypot(o.x-t.x,o.y-t.y)<36&&story.step>=2&&P.car){advance()}}
