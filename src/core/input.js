/* ---------- input ---------- */
const keys={};let mouse={x:0,y:0,down:false};
addEventListener('keydown',e=>{const k=e.key.length===1?e.key.toLowerCase():e.key;if([' ','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.key))e.preventDefault();
 if(!keys[k])pressed[k]=true;keys[k]=true});
addEventListener('keyup',e=>{const k=e.key.length===1?e.key.toLowerCase():e.key;keys[k]=false});
const pressed={};
cv.addEventListener('mousemove',e=>{const r=cv.getBoundingClientRect();mouse.x=e.clientX-r.left;mouse.y=e.clientY-r.top});
cv.addEventListener('mousedown',e=>{mouse.down=true;e.preventDefault()});
addEventListener('mouseup',()=>{mouse.down=false});
addEventListener('blur',()=>{for(const k in keys)keys[k]=false;mouse.down=false});
