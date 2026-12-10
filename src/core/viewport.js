/* ---------- the canvas, the minimap canvas and the view size ---------- */
const cv=$('c'),mmc=$('mm'),mx=mmc.getContext('2d');
let VW=800,VH=500,DPR=1;
function resize(){const r=cv.getBoundingClientRect();VW=Math.max(200,r.width);VH=Math.max(200,r.height);DPR=Math.min(2,window.devicePixelRatio||1);if(typeof onResize3==='function')onResize3()}
