/* ---------- light sprites ---------- */
const glowCache={};
function glow(col){if(glowCache[col])return glowCache[col];const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d'),gr=g.createRadialGradient(64,64,0,64,64,64);
 gr.addColorStop(0,col);gr.addColorStop(.35,col.replace(/[\d.]+\)$/,'.35)'));gr.addColorStop(1,col.replace(/[\d.]+\)$/,'0)'));g.fillStyle=gr;g.fillRect(0,0,128,128);return glowCache[col]=c}
const WHITE=glow('rgba(255,255,255,1)');

/* ======== helpers shared by the model builders ======== */
function colBox(w,h,d,x,y,z,c,rot){const g=new THREE.BoxGeometry(w,h,d);if(rot){if(rot[0])g.rotateX(rot[0]);if(rot[1])g.rotateY(rot[1]);if(rot[2])g.rotateZ(rot[2])}g.translate(x,y,z);
 const col=new THREE.Color(c),n=g.attributes.position.count,a=new Float32Array(n*3);for(let i=0;i<n;i++){a[i*3]=col.r;a[i*3+1]=col.g;a[i*3+2]=col.b}g.setAttribute('color',new THREE.BufferAttribute(a,3));return g}
function merge(list){let nv=0,ni=0;for(const g of list){nv+=g.attributes.position.count;ni+=g.index.count}
 const A=new Float32Array(nv*3),N=new Float32Array(nv*3),C=new Float32Array(nv*3),I=new Uint16Array(ni);let vo=0,io=0;
 for(const g of list){A.set(g.attributes.position.array,vo*3);N.set(g.attributes.normal.array,vo*3);C.set(g.attributes.color.array,vo*3);const ix=g.index.array;for(let i=0;i<ix.length;i++)I[io+i]=ix[i]+vo;vo+=g.attributes.position.count;io+=ix.length;g.dispose()}
 const m=new THREE.BufferGeometry();m.setAttribute('position',new THREE.BufferAttribute(A,3));m.setAttribute('normal',new THREE.BufferAttribute(N,3));m.setAttribute('color',new THREE.BufferAttribute(C,3));m.setIndex(new THREE.BufferAttribute(I,1));return m}
const glowTex=new THREE.CanvasTexture(WHITE);
function addM(geo,mat,x,y,z,cast){const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);m.castShadow=cast!==false;m.receiveShadow=true;scene.add(m);return m}
