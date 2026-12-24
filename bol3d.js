// BOL & CO : the 3D bowl of the composer. Loaded only when the composer comes near; the page works without it.
// start(api) -> Promise that resolves once the bowl is drawn. api comes from index.html (state, data, change events).
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {loadGrains,grainFile,warmGrains} from './grains/grains.js';
import {loadPinces,pinceFiles,warmPinces,PINCES} from './pinces/pinces.js';
import {loadBase,baseFiles,warmBases} from './bases/bases.js';
import {photoLook,dressBowl} from './rendu/rendu.js';
import {serve,makeFinish} from './rendu/appetit.js';
import {greenBowl} from './rendu/bol-vert.js';
import {LITE,json,now,ahead} from './rendu/leger.js';

export async function start(api){
const $=id=>document.getElementById(id);
const {I,find,DIP_KEYS}=api;
const cv=$('c');
const R=new THREE.WebGLRenderer({canvas:cv,antialias:true,alpha:true,powerPreference:'high-performance'});
if(!R.getContext())throw new Error('WebGL indisponible');
// one sharpness, moving or still: changing it empties the canvas and shows as a flash or a jump. Smoothed edges cost a phone little
R.setPixelRatio(Math.min(devicePixelRatio,LITE?1.75:1.5));R.outputColorSpace=THREE.SRGBColorSpace;
const S=new THREE.Scene();
const cam=new THREE.PerspectiveCamera(32,1,.1,200);
// photographic look (rendu/rendu.js): window light, soft shadows, studio reflections
const look=photoLook(R,S,{lite:LITE});
// the light sand table shows the whole shadow: wider shadow area so it isn't cut, same softness
for(const l of[look.key,look.sky])if(l){const c=l.shadow.camera,k=9.5/c.right;Object.assign(c,{left:-9.5,right:9.5,top:9.5,bottom:-9.5});c.updateProjectionMatrix();l.shadow.radius/=k}
if(LITE&&look.sky)look.sky.castShadow=false; // phones: one shadow pass instead of two
const ground=new THREE.Mesh(new THREE.CircleGeometry(30,64),new THREE.ShadowMaterial({color:0x020a06,opacity:.24}));ground.rotation.x=-Math.PI/2;ground.position.y=-.31;ground.receiveShadow=true;S.add(ground);
R.shadowMap.autoUpdate=false; // shadows are redrawn only when the food moves
const world=new THREE.Group();S.add(world);
const user=serve(new THREE.Group());world.add(user); // bases, toppings and sauce: a generous helping
const fin=makeFinish(R,user);let finT=0,finOn=false; // parsley, pepper, oil beads on the finished bowl
const hideFin=()=>{if(finOn||finT){fin.set(0);finOn=false;finT=0}};

// ---------- loading: glTF JSON with an embedded buffer, rebuilt as GLB in memory
const L=new GLTFLoader(),cache={};
function toGLB(js){const u=js.buffers[0].uri,b64=u.slice(u.indexOf(',')+1),bin=Uint8Array.from(atob(b64),c=>c.charCodeAt(0));delete js.buffers[0].uri;
 let j=new TextEncoder().encode(JSON.stringify(js));const jp=(4-j.length%4)%4,bp=(4-bin.length%4)%4;
 const total=12+8+j.length+jp+8+bin.length+bp,out=new ArrayBuffer(total),dv=new DataView(out),u8=new Uint8Array(out);
 dv.setUint32(0,0x46546C67,true);dv.setUint32(4,2,true);dv.setUint32(8,total,true);
 dv.setUint32(12,j.length+jp,true);dv.setUint32(16,0x4E4F534A,true);u8.set(j,20);u8.fill(32,20+j.length,20+j.length+jp);
 let o=20+j.length+jp;dv.setUint32(o,bin.length+bp,true);dv.setUint32(o+4,0x004E4942,true);u8.set(bin,o+8);return out}
function glb(name){return cache[name]||(cache[name]=json(`models/${name}.json`).then(js=>new Promise((ok,ko)=>L.parse(toGLB(js),'',g=>{g.scene.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true}});ok(g.scene)},ko))).catch(e=>{delete cache[name];throw e}))}
const TL=new THREE.TextureLoader(),tex={};
function photo(n){if(!tex[n]){tex[n]=TL.load(`photos/${n}.webp`,()=>{moved=true;kick()});tex[n].colorSpace=THREE.SRGBColorSpace;tex[n].anisotropy=8}
 const g=new THREE.CircleGeometry(1.2,48),pos=g.attributes.position;for(let i=0;i<pos.count;i++){const x=pos.getX(i),y=pos.getY(i);pos.setZ(i,.32*(1-(x*x+y*y)/1.44))}g.computeVertexNormals();
 const m=new THREE.Mesh(g,new THREE.MeshStandardMaterial({map:tex[n],color:0xe4e4e4,transparent:true,alphaTest:.4,roughness:.65}));m.rotation.x=-Math.PI/2;m.visible=false;const o=new THREE.Group();o.add(m);o.userData.ph=m;return o}
// each food: a Blender-tuned fall played back frame by frame (bases, tongs/spoon, grater)
const BASES=new Set(I.base.map(b=>b[0])),GRATED=new Set(['carotte','betteraverapee','chou','chouvert','choumix']);
async function simFood(n,v){
 const tongs=PINCES[n]&&PINCES[n]===v,isBase=BASES.has(n)&&(v==='c'||v==='s');
 if(tongs||isBase||(GRATED.has(n)&&v==='v'))try{const g=tongs?await loadPinces(n):isBase?await loadBase(n,v):await loadGrains(n,v),o=new THREE.Group(),sc=new THREE.Group();sc.matrixAutoUpdate=false;sc.add(g.object);o.add(sc);o.userData.sim={sc,grains:g,dur:g.duration};return o}
 catch(e){console.warn(n,e)}
 const o=photo(n);o.userData.ph.visible=true;return o}
// dips without a pot of their own use the houmous one
const POTS=new Set(['houmousbet','houmous','tzatziki','aubergine']),pot=n=>POTS.has(n)?n:'houmous';
// the files a food needs, so they can be fetched before the tap
const files=(c,n)=>n==='sans'?[]:c==='base'?baseFiles(n,(api.st().p.base||[]).length?'s':'c'):c==='dip'?[`models/${pot(n)}.json`]:PINCES[n]?pinceFiles(n):GRATED.has(n)?[grainFile(n,'v')]:[];
const _m=new THREE.Matrix4(),_r=new THREE.Matrix4(),_k=new THREE.Matrix4(),_v=new THREE.Vector3();
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),sm=k=>k*k*(3-2*k);
const easeB=k=>{const n=7.5625,d=2.75;if(k<1/d)return n*k*k;if(k<2/d)return n*(k-=1.5/d)*k+.75;if(k<2.5/d)return n*(k-=2.25/d)*k+.9375;return n*(k-=2.625/d)*k+.984375};
// p: 0 = nothing yet, 1 = settled
function fall(o,p){const u=o.userData;
 if(u.dip){const a=clamp(p/.55,0,1),b=clamp((p-.45)/.55,0,1);o.position.y=u.home.y+(1-easeB(a))*7;o.visible=p>0;
  const f=u.fill,s=b<=0?0.001:1+Math.sin(b*Math.PI)*.18*(1-b)-(1-b)**3;f.scale.set(f.userData.s*s,f.userData.s*.5*s,f.userData.s*s);f.rotation.y=(1-b)*2.5;f.visible=b>0;return}
 const S_=u.sim;
 if(!S_){o.position.y=u.home.y+(1-easeB(clamp(p,0,1)))*7;o.visible=p>0;return}
 o.position.y=u.home.y;o.visible=p>0;if(p<=0)return;
 // undo the pile's slot transform, then turn the simulated slot to this one (the bowl is round)
 o.updateMatrix();_m.copy(o.matrix).invert();_r.makeRotationY(u.phi||0);
 // helping: bigger piles when there are few of them, so the bowl always looks full
 const g=u.gen;if(g){_k.makeScale(g[0],g[1],g[0]).setPosition(u.home.x*(1-g[0]),g[2]*(1-g[1]),u.home.z*(1-g[0]));if(g.length>3)_k.setPosition(g[3],g[4],g[5]);_r.premultiply(_k)}
 S_.sc.matrix.multiplyMatrices(_m,_r);S_.grains.set(p)}
// dips: the 3D ramekin, its filling replaced by the photo
async function dipPhoto(n){const r=(await glb(pot(n))).clone();r.updateMatrixWorld(true);const box=new THREE.Box3();
 r.traverse(o=>{if(o.isMesh&&!/ramekin/i.test(o.material.name)){box.expandByObject(o);o.visible=false}});
 const p=photo(n);p.userData.ph.visible=true;const w=Math.max(box.max.x-box.min.x,box.max.z-box.min.z),sc=w/2.4;p.scale.set(sc,sc*.5,sc);
 p.position.set((box.min.x+box.max.x)/2,box.max.y-.16*sc,(box.min.z+box.max.z)/2);p.userData.s=sc;const g=new THREE.Group();g.add(r,p);g.userData.dip=1;g.userData.fill=p;return g}
const inst=(n,c,v)=>c==='dip'?dipPhoto(n):simFood(n,v);

// ---------- placement
const zf=r=>.55+Math.max(0,r-1.3)*.42;
function place(o,x,z,y,s){o.userData.phi=(x||z)?Math.atan2(-z,x):0;o.position.set(x,y,z);if(Array.isArray(s))o.scale.set(...s);else o.scale.setScalar(s);o.userData.home=o.position.clone();return o}
const baseSlots=n=>n>1?[[-1.05,0,1.55],[1.05,0,1.55]]:[[0,0,2.55]];
const vegSlot=api.vegSlot;
const SUPP_Y={v:.95,c:.85,avocat:.92};
const DIP=LITE?[3.05,-.31,2.9]:[4.55,-.31,1.9];
// the sauce lies on the food: side to side over the middle, like a spoon going back and forth, thick and thin, with a few drops
function drizzle(color){
 const top=fin.heights(),N=LITE?300:460,Q=LITE?6:8,P=[],I=[],pts=[],w=[],T=6.5;
 const at=(x,z)=>{let y=0,m=0;for(const[p,q]of[[0,0],[.06,0],[-.06,0],[0,.06],[0,-.06]]){const h=top(x+p,z+q);y+=h;m=Math.max(m,h)}return Math.max(1.02,m*.7+y*.06)};
 for(let i=0;i<=N;i++){const u=i/N,a=u*Math.PI*T,e=1.75*Math.pow(Math.sin(Math.PI*(.1+.8*u)),.7);
  const x=Math.sin(a)*e*(.88+.12*Math.sin(u*23))+.05*Math.sin(u*61),z=-1.45+2.9*u+.16*Math.cos(a*2)+.09*Math.sin(u*31);
  pts.push(new THREE.Vector3(x,at(x,z),z));
  w.push((.075+.03*Math.abs(Math.sin(a))+.016*Math.sin(u*97+1))*Math.min(1,.2+u*25,.2+(1-u)*25))}
 // thick sauce: it softens the small bumps but goes down into the wide gaps
 for(let k=0;k<6;k++){const y=pts.map(p=>p.y);for(let i=1;i<N;i++)pts[i].y=(y[i-1]+2*y[i]+y[i+1])/4}
 const t=new THREE.Vector3(),n=new THREE.Vector3(),c=new THREE.Vector3();
 for(let i=0;i<=N;i++){t.subVectors(pts[Math.min(N,i+1)],pts[Math.max(0,i-1)]).normalize();c.set(t.z,0,-t.x).normalize();n.crossVectors(t,c);if(n.y<0)n.negate();
  for(let k=0;k<=Q;k++){const a=k/Q*Math.PI*2,r=w[i];_v.copy(pts[i]).addScaledVector(c,Math.cos(a)*r*1.25).addScaledVector(n,Math.sin(a)*r*.6+r*.35);P.push(_v.x,_v.y,_v.z);
   if(i<N&&k<Q){const o=i*(Q+1)+k,d=o+Q+1;I.push(o,d,o+1,d,d+1,o+1)}}}
 // drops beside the thread
 const drop=new THREE.SphereGeometry(1,10,6);for(let j=0;j<14;j++){const i=Math.floor((j+.5)/14*N),s=j%2?1:-1,x=pts[i].x+s*(.16+.1*Math.sin(j*7)),z=pts[i].z+.2*Math.sin(j*5),r=.035+.025*Math.abs(Math.sin(j*3)),y=at(x,z),g=drop.attributes.position,o=P.length/3;
  for(let k=0;k<g.count;k++)P.push(x+g.getX(k)*r,y+g.getY(k)*r*.55+.01,z+g.getZ(k)*r);for(const k of drop.index.array)I.push(o+k)}
 drop.dispose();
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setIndex(I);g.computeVertexNormals();
 const m=new THREE.Mesh(g,new THREE.MeshPhysicalMaterial({color,roughness:.24,clearcoat:1,clearcoatRoughness:.1,side:THREE.DoubleSide}));m.castShadow=m.receiveShadow=true;m.userData.sauce=g.index.count;g.setDrawRange(0,0);return m}

// ---------- follow the composer
let userObjs={},userSauce=null,pour=false,bump=0,moved=true,lastPick=performance.now(),want={},turn=0;
const pending=new Map(); // foods on their way: key -> {fresh: falls when it arrives}
// shaders and pictures of a new food are prepared before it falls, so its first image doesn't freeze the page
const ready=async o=>{const maps=new Set();o.traverse(m=>{if(m.material?.map?.image)maps.add(m.material.map)});for(const t of maps)R.initTexture(t);
 if(R.compileAsync)await Promise.race([R.compileAsync(o,cam,S),new Promise(r=>setTimeout(r,1500))]).catch(()=>{})};
const drop=k=>{const o=userObjs[k];o.parent?.remove(o);o.userData.sim?.grains?.dispose?.();delete userObjs[k];moved=true};
// base:riz:c and base:riz:s are the same food in a whole or a half bowl
const food=k=>k.split(':').slice(0,2).join(':');
function put(k,o,fresh){const w=want[k];userObjs[k]=o;(w.out?S:user).add(o);place(o,w.x,w.z,w.y,w.s);o.userData.gen=w.gen;moved=true;hideFin();
 if(fresh){o.userData.t0=performance.now();fall(o,.0001);bump=performance.now()}else{o.userData.t0=0;fall(o,1)}}
// puts in place whatever has arrived: bases together (one may replace a whole bowl by a half), then what lies on them
function serveUp(){const bases=[...pending.keys()].some(k=>k.startsWith('base:')&&!pending.get(k).o);
 for(const[k,p]of[...pending]){if(!p.o||(bases&&!want[k].out))continue;pending.delete(k);for(const q in userObjs)if(!want[q]&&food(q)===food(k))drop(q);put(k,p.o,p.fresh)}
 for(const k in userObjs)if(!want[k]&&![...pending.keys()].some(q=>food(q)===food(k)))drop(k);
 kick()}
// every food loads on its own, so quick taps don't wait for each other. Resolves when everything wanted is in place
function syncUser(added){
 lastPick=performance.now();hideFin();
 const st=api.st(),f=api.form(),jobs=[];want={};
 if(f){const b=st.p.base||[],v=b.length>1?'s':'c';b.forEach((id,i)=>{const s=baseSlots(b.length)[i];want['base:'+id+':'+v]={x:s[0],z:s[1],y:.95,s:[s[2]*.76,.6,s[2]*.76],v,gen:v==='c'?[1.1,1.12,.5]:null}});
  (st.p.veg||[]).forEach(id=>{const[x,z]=vegSlot(api.slot(id),f.q.veg),k={2:1.18,3:1.1}[f.q.veg];want['veg:'+id]={x,z,y:zf(1.85)+.25,s:.82,v:'v',gen:k?[k,k,1.1]:null}});
  (st.p.prot||[]).forEach(id=>want['prot:'+id]={x:0,z:0,y:1.05,s:1.05,v:'c',gen:[1.14,1.25,.6]});
  // extras: small heaps on top of the rest. Their falls were recorded at a vegetable's place (1.7 from the centre) or in the middle
  (st.p.supp||[]).forEach(id=>{const[x,z]=api.suppSpot(id),v=PINCES[id],k=id==='avocat'?.86:.62,h=Math.hypot(x,z),r=v==='v'?1.7*k/h:0;want['supp:'+id]={x,z,y:1.6,s:.6,v,gen:[k,k,0,x*(1-r),SUPP_Y[id]||SUPP_Y[v],z*(1-r)]}});
  (st.p.dip||[]).forEach(id=>want['dip:'+id]={x:DIP[0],z:DIP[2],y:DIP[1],s:1.1,out:1})}
 moved=true;if(added)bump=performance.now(); // the bowl answers the tap at once, even if the food is still loading
 for(const[k,p]of[...pending])if(!want[k]){pending.delete(k);p.o?.userData.sim?.grains?.dispose?.()}
 for(const k in want){const w=want[k],[c,n]=k.split(':'),fresh=!!added&&food(k)===added;
  if(userObjs[k]){place(userObjs[k],w.x,w.z,w.y,w.s);userObjs[k].userData.gen=w.gen;if(!userObjs[k].userData.t0)fall(userObjs[k],1);continue}
  if(pending.has(k)){if(fresh)pending.get(k).fresh=true;continue}
  const p={fresh};pending.set(k,p);
  jobs.push(inst(n,c,w.v).then(async o=>{if(pending.get(k)===p)await ready(o);if(pending.get(k)!==p)return o.userData.sim?.grains?.dispose?.();p.o=o;serveUp()}).catch(e=>{console.warn(k,e);if(pending.get(k)===p){pending.delete(k);serveUp()}}))}
 const sc=(st.p.sauce||[])[0];
 if(userSauce&&userSauce.userData.id!==sc){user.remove(userSauce);userSauce.geometry.dispose();userSauce.material.dispose();userSauce=null}
 if(added==='sauce:'+sc)pour=true;
 serveUp();return Promise.all(jobs)}
// files of the foods in sight in the list are fetched before they are tapped
const baseList=()=>I.base.flatMap(b=>files('base',b[0]));
function lookAhead(){const c=$('panel').dataset.step,q=api.form()?.q[c];if(q&&(api.st().p[c]||[]).length>=q){const k=Object.keys(I),n=k[k.indexOf(c)+1];return ahead(n?I[n].slice(0,6).flatMap(b=>files(n,b[0])):[])} // enough chosen: on to the next list
 const l=[...$('panel').querySelectorAll('.chip')].filter(b=>{const r=b.getBoundingClientRect();return r.width&&r.right>0&&r.left<innerWidth}).flatMap(b=>files(b.dataset.c,b.dataset.i));ahead(l.length?l:api.st().step?[]:baseList())}

// ---------- loop: draws only while the composer is on screen
let W=1,H=1;
// resizing empties the canvas, so it is done in frame(), right before drawing, and only when the size really changed
function size(){kick()}
function fitCanvas(){const w=cv.clientWidth,h=cv.clientHeight;if(!w||!h||(w===W&&h===H))return;W=w;H=h;R.setSize(W,H,false);cam.aspect=W/H;cam.updateProjectionMatrix();camD=0;moved=true}
addEventListener('resize',size);
let camE=LITE?66:55,camD=0,camX=0,camY=0,spin=0,t0=performance.now(),running=false,onScreen=true,lost=false,raf=0,odd=false;
function kick(){if(running||lost||!onScreen||document.hidden||!api.live())return;running=true;t0=performance.now();raf=requestAnimationFrame(frame)}
new IntersectionObserver(es=>{onScreen=es[0].isIntersecting;if(onScreen)kick()},{rootMargin:'0px'}).observe($('compose'));
function frame(now){
 if(lost||!onScreen||document.hidden||!api.live()){running=false;return}
 let live=false;try{live=draw(now)}catch(e){console.warn(e)} // an error must not leave the picture frozen for good
 if(live)raf=requestAnimationFrame(frame);else running=false}
function draw(now){
 fitCanvas();const rdt=Math.max(0,now-t0)/1000;look.tick(rdt);let live=false;const dt=Math.min(.05,rdt);t0=now;const wide=innerWidth>=900&&!api.side(),red=matchMedia('(prefers-reduced-motion: reduce)').matches;
 for(const k in userObjs){const o=userObjs[k],t=o.userData.t0;if(t){live=moved=true;const p=clamp((now-t)/(o.userData.sim?(o.userData.sim.dur||1700)*.42:o.userData.dip?1000:500),0,1);fall(o,p);if(p>=1)o.userData.t0=0}}
 // the sauce is poured once the food under it has settled, and again if that food changes
 const sc=(api.st().p.sauce||[])[0],calm=!pending.size&&!Object.values(userObjs).some(o=>o.userData.t0),key=sc+Object.keys(userObjs).filter(k=>k[0]!=='d').join();
 if(sc&&calm&&userSauce?.userData.key!==key){if(userSauce){user.remove(userSauce);userSauce.geometry.dispose();userSauce.material.dispose()}
  userSauce=drizzle(new THREE.Color(find('sauce',sc)[2]).offsetHSL(0,.08,-.05));Object.assign(userSauce.userData,{id:sc,key,t0:pour?now:1});pour=false;user.add(userSauce);hideFin()}
 if(userSauce&&!userSauce.userData.set){const p=clamp((now-userSauce.userData.t0)/700,0,1);live=moved=true;userSauce.userData.set=p>=1;userSauce.geometry.setDrawRange(0,Math.floor(userSauce.userData.sauce*sm(p)/3)*3)}
 // finished bowl: once everything has landed, the garnish falls
 const done=api.done();
 if(!done)hideFin();
 else if(!finOn&&!finT&&!pending.size&&!Object.values(userObjs).some(o=>o.userData.t0)&&(!userSauce||now-userSauce.userData.t0>700)){try{fin.build();finT=now;live=true}catch(e){console.warn('finition',e);finOn=true}}
 if(done&&!finOn)live=true;
 if(finT){moved=true;const p=clamp((now-finT)/fin.duration,0,1);fin.set(p);if(p>=1){finT=0;finOn=true}}
 // camera: distance fits the bowl, the view offset keeps it clear of the panel
 const asp=W/H,fit=5.3/(Math.tan(cam.fov*Math.PI/360)*Math.min(asp,1));
 const ph=wide?0:($('panel').offsetHeight||H*.4),// phones: the bowl (6.9 across) fills the room above the panel; the board may run out of the frame
  flat=!wide&&api.side(),pw=flat?$('panel').offsetWidth:0,px=flat?Math.min((W-pw)*.86,H-70):Math.min(W*.82,Math.max(150,H-ph-50)*1.03),d=wide?(done?.8:1)*fit*1.2:6.9*H/(2*Math.tan(cam.fov*Math.PI/360)*px),ox=wide?W*.24:pw/2,oy=wide?0:flat?-22:(ph-44)/2;
 if(!camD){camD=d;camX=ox;camY=oy}
 const ct=Math.min(.25,rdt);camD+=(d-camD)*(1-Math.exp(-ct*3.4));camX+=(ox-camX)*(1-Math.exp(-ct*3));camY+=(oy-camY)*(1-Math.exp(-ct*3)); // real time, so slow devices settle as fast
 const er=camE*Math.PI/180;cam.position.set(0,.6+Math.sin(er)*camD,Math.cos(er)*camD);cam.lookAt(0,.6,0);
 cam.setViewOffset(W,H,camX,camY,W,H);
 // computers: the bowl turns while you compose, then slows to a stop. Phones: it stays still, which saves the battery
 const v=red||LITE?0:clamp((3500-(now-lastPick))/1500,0,1);if(v){spin+=dt*.18*v;live=moved=true}world.rotation.y=spin;
 if(Math.abs(d-camD)>.02||Math.abs(ox-camX)>.7||Math.abs(oy-camY)>.7)live=true;
 const b=clamp((now-bump)/450,0,1);if(b<1)live=moved=true;// a food that is still loading: the bowl keeps swaying gently, so the tap doesn't seem lost
 let sway=0;if(pending.size&&b>=1&&!red){live=true;sway=Math.sin((now-bump-450)/160)*.006}
 world.scale.setScalar(1+Math.sin(b*Math.PI)*.035*(b<1?1:0)+sway);
 // shadows every other picture while something moves
 if(moved&&(!live||(odd=!odd))){R.shadowMap.needsUpdate=true;moved=false}
 if(!live){R.shadowMap.needsUpdate=true;moved=false}
 R.render(S,cam);
 return live}
const wake=()=>{if(document.hidden)return;cancelAnimationFrame(raf);running=false;moved=true;kick()};
document.addEventListener('visibilitychange',wake);addEventListener('pageshow',wake);
// phones take the graphics memory back when they need it: photos meanwhile, then the 3D again
cv.addEventListener('webglcontextlost',e=>{e.preventDefault();lost=true;cancelAnimationFrame(raf);running=false;setTimeout(()=>{if(lost)api.show(false)},400)});
cv.addEventListener('webglcontextrestored',()=>{lost=false;look.relight();api.show(true);wake()});

const bowl=(await glb('bol')).clone();dressBowl(bowl);greenBowl(bowl);/* the bistro's sage-green bowl */world.add(bowl);
api.onChange(added=>syncUser(added));
await Promise.all([ready(S),syncUser()]);
// after a step change the camera and the garnish follow; the foods of the new list are fetched ahead
const panel=$('panel');new ResizeObserver(kick).observe(panel);
new MutationObserver(()=>{kick();lookAhead();panel.querySelector('.chips')?.addEventListener('scroll',()=>{clearTimeout(turn);turn=setTimeout(lookAhead,120)},{passive:true})}).observe(panel,{childList:true});
panel.addEventListener('pointerdown',e=>{const b=e.target.closest('.chip');if(b&&b.dataset.c!=='sauce')for(const u of files(b.dataset.c,b.dataset.i))now(u)},{passive:true});
lookAhead();
// the shaders of the foods, one group at a time once the bowl is on screen. Kept, so removing a food doesn't throw them away
const kept=[];(async()=>{for(const make of[warmBases,warmGrains,warmPinces]){await new Promise(r=>setTimeout(r,60));if(lost)return;const g=make();kept.push(g);await ready(g)}})().catch(()=>{});
return {kick,size,kept}}
