// Rice and bulgur poured grain by grain, carrot and red cabbage grated above the bowl strand by strand
// (InstancedMesh + recorded physics from bol-3d/gsim.py and bol-3d/shred.py).
//
//   import {loadGrains} from './grains/grains.js';
//   const g = await loadGrains('riz','c');   // 'riz' | 'boulgour' | 'lentilles'; 'c' whole bowl, 's' half bowl (+x side)
//                                            // 'carotte' | 'betteraverapee' | 'chou' | 'chouvert' with 'v': vegetable slot x=1.7,z=0 on the domed top of a settled rice/bulgur base;
//                                            //   for another slot turn it: g.object.rotation.y = Math.atan2(-z,x)
//   world.add(g.object);                     // bowl space: no offset, no scale. Other half: g.object.rotation.y = Math.PI
//   g.set(p);                                // 0 = empty bowl, 1 = settled; any order, so scroll can play it backwards
//   g.duration                               // natural length in ms (g.set((now-t0)/g.duration))
import * as THREE from 'three';
import {LITE,json,poses,castThin} from '../rendu/leger.js';

const bytes=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0)),clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const HERE=new URL('./',import.meta.url).href;
// phones: rice and bulgur without the grains their fixed camera never sees, in a file five times smaller (<key>_<v>_m.json)
// lentils, grated beetroot and green cabbage fall like bulgur, carrot and red cabbage: same recorded physics, other shapes and colours
const LIKE={lentilles:'boulgour',betteraverapee:'carotte',chouvert:'chou'};
export const grainFile=(key,v)=>{const k=LIKE[key]||key;return HERE+k+'_'+v+(LITE&&(k==='riz'||k==='boulgour')?'_m':'')+'.json'};
// z: differences between pictures, one printable character each ('!' + 3 for the large ones): x, y, z (from a straight path) then the turn
function rnd(seed){return()=>{seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}

// closed surface around z: at(u,a) returns [x,y,z,shade]
function surface(rings,seg,at){
 const P=[],C=[],I=[];
 for(let i=0;i<=rings;i++)for(let j=0;j<seg;j++){const[x,y,z,c]=at(i/rings,j/seg*Math.PI*2);P.push(x,y,z);C.push(...c)}
 for(let i=0;i<rings;i++)for(let j=0;j<seg;j++){const k=(j+1)%seg,a=i*seg+j,b=i*seg+k,c=a+seg,d=b+seg;if(i)I.push(a,b,c);if(i<rings-1)I.push(b,d,c)}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('color',new THREE.Float32BufferAttribute(C,3));g.setIndex(I);g.computeVertexNormals();
 // the same surface with 3 or 4 sides and a few rings, for the shadow
 if(LITE){const S=seg>7?4:3,K=rings>8?5:1,low=g.userData.low=[],id=(i,j)=>Math.round(1+(rings-2)*i/K)*seg+Math.round(j%S*seg/S);for(let i=0;i<K;i++)for(let j=0;j<S;j++){const a=id(i,j),b=id(i,j+1),c=id(i+1,j),d=id(i+1,j+1);low.push(a,b,c,b,d,c)}}
 // the pole vertices share a point: give them the axis normal
 const n=g.attributes.normal;for(let j=0;j<seg;j++){n.setXYZ(j,0,0,-1);n.setXYZ(rings*seg+j,0,0,1)}
 return g}
// one simulated body is drawn as a few grains stuck together: that is how cooked rice and bulgur clump, and it doubles the grain count for free
function clump(parts){const P=[],C=[],N=[],I=[],low=[],m=new THREE.Matrix4(),q=new THREE.Quaternion(),e=new THREE.Euler(),v=new THREE.Vector3(),one=new THREE.Vector3(1,1,1);
 for(const[g,pos,rot]of parts){const o=P.length/3,p=g.attributes.position,n=g.attributes.normal,c=g.attributes.color;m.compose(v.set(...pos),q.setFromEuler(e.set(...rot)),one);p.applyMatrix4(m);n.transformDirection(m);P.push(...p.array);N.push(...n.array);C.push(...c.array);for(const k of g.index.array)I.push(k+o);for(const k of g.userData.low||[])low.push(k+o);g.dispose()}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));g.setAttribute('color',new THREE.Float32BufferAttribute(C,3));g.setIndex(I);if(LITE)g.userData.low=low;return g}
// cooked long-grain rice: even width, blunt ends, slight bend; now and then a broken grain
function riceGrain(r,hi,short){const L=(short?.18:.31)+r()*.06,R=.0245+r()*.004,bend=(r()-.35)*.12*L,b0=4.5+r()*3,b1=5+r()*4,fl=.78+r()*.14,ph=r()*6;
 return surface(hi?LITE?5:7:4,hi?LITE?5:6:4,(u,a)=>{const t=-Math.cos(u*Math.PI),q=Math.pow(Math.max(0,1-Math.pow(Math.abs(t),t>0?b0:b1)),.5)*(1-.1*t),w=R*q*(1+.05*Math.cos(a*3+ph)+.05*Math.sin(t*4+ph)),c=.9+.1*(1-t*t);
  return[Math.cos(a)*w+bend*(1-t*t),Math.sin(a)*w*fl,t*L/2,[c,c,c]]})}
function rice(L,R,v,hi){const r=rnd(v*31+1),s=()=>r()<.5?-1:1,a=.1+r()*.3;
 return clump([[riceGrain(r,hi,0),[.031,.012+(r()-.5)*.03,(r()-.5)*.06],[(r()-.5)*.3,a,r()*6]],[riceGrain(r,hi,v%4===3),[-.031,.012+(r()-.5)*.03,(r()-.5)*.08],[s()*(.1+r()*.25),-a,r()*6]],[riceGrain(r,hi,v%4===1),[(r()-.5)*.03,-.034,(r()-.5)*.08],[(r()-.5)*.3,s()*(.25+r()*.5),r()*6]]])}
// cracked wheat: small angular chips of very different sizes, some opened up with a pale floury break
function wheatChip(r,hi){const len=.12+r()*.08,R=.041+r()*.015,fl=.7+r()*.25,cut=.25+r()*.6,cut2=r()<.5?.45+r()*.4:1,k1=2+Math.floor(r()*2),p1=r()*6,p2=r()*6,p3=r()*6;
 return surface(hi?LITE?5:7:LITE?3:4,hi?LITE?6:9:LITE?4:5,(u,a)=>{let t=-Math.cos(u*Math.PI);const q=Math.pow(Math.max(0,1-t*t),.42);let f=0;if(t>cut){f=Math.min(1,(t-cut)*4);t=cut+(t-cut)*.2}if(t<-cut2)t=-cut2+(t+cut2)*.2;
  const cr=Math.exp(-Math.pow(Math.atan2(Math.sin(a+p3),Math.cos(a+p3))/.38,2))*q,w=R*q*(1-.34*cr+.17*Math.sin(a*k1+p1+t*2)+.1*Math.sin(a*5+p2-t*5)+.09*Math.sin(t*6+p1));
  const k=.9+.1*q-cr*.3;return[Math.cos(a)*w,Math.sin(a)*w*fl,t*len/2,[k+f*.22,k*(1-.05*cr)+f*.26,k*(1-.2*cr)+f*.42]]})}
function wheat(L,R,v,hi){const r=rnd(v*17+3),j=k=>(r()-.5)*k;
 return clump([[-.075,.03],[.06,-.035],[.0,.05],[.01,-.02]].map(([z,x],i)=>[wheatChip(r,hi),[x+j(.03),[.02,.02,-.045,-.05][i]+j(.03),z+j(.03)],[j(2.2),j(2.2),r()*6]]))}
// cooked green lentils: small flat discs with a blunt rim, a few of them split
function lentil(r,hi){const R=.066+r()*.014,H=.027+r()*.008,ph=r()*6;
 return surface(hi?LITE?5:7:LITE?3:4,hi?LITE?8:12:LITE?5:6,(u,a)=>{const t=-Math.cos(u*Math.PI),w=R*Math.pow(Math.max(0,1-t*t),.42)*(1+.03*Math.cos(a*2+ph)),rim=Math.pow(1-Math.abs(t),3),c=.9+.1*Math.sin(a*3+ph)*t+.16*rim;return[Math.cos(a)*w,Math.sin(a)*w,t*H,[c,c,c*(1-.1*rim)]]})}
function lentils(L,R,v,hi){const r=rnd(v*23+9),j=k=>(r()-.5)*k;
 return clump([[-.075,.03],[.06,-.035],[.0,.055],[.01,-.03]].map(([z,x],i)=>[lentil(r,hi),[x+j(.03),[.022,.02,-.045,-.05][i]+j(.03),z+j(.03)],[j(2.4),j(2.4),r()*6]]))}
// grated strand: rounded bar w x h swept along the centre line used by the physics; paint(k,face,side,u) gives its colour
function strand(d,k,paint){const c=new THREE.CatmullRomCurve3(d.curves[k].map(p=>new THREE.Vector3(...p))),r=rnd(k*13+5),cut0=(r()-.5)*.9,cut1=(r()-.5)*.9,leafy=paint!==carrot,rings=LITE?leafy?18:11:leafy?26:15,ph=r()*6,wide=leafy?.75+r()*.75:1,f1=9+r()*6,f2=19+r()*9,am=leafy?.022+r()*.02:0,tw=leafy?(r()-.5)*2.4:0;
 return surface(rings,LITE?8:12,(u,a)=>{const end=u===0||u===1,v=Math.min(1,Math.max(0,(u*rings-1)/(rings-2))),p=c.getPoint(v),t=c.getTangent(v);
  const ca=Math.cos(a),sa=Math.sin(a),sq=e=>Math.sign(e)*Math.pow(Math.abs(e),.45),tp=end?0:.82+.18*Math.min(1,Math.min(v,1-v)*9)+.05*Math.sin(v*17+ph),y0=sq(sa)*d.w/2*tp*wide*(leafy?1+.22*Math.sin(v*11+ph*2):1),e0=Math.abs(y0)/(d.w/2),n0=sq(ca)*d.h/2*tp*(leafy?.62:1)+am*e0*(Math.sin(v*f1+ph+(sa>0?0:2.1))+.5*Math.sin(v*f2+ph*3+(sa>0?1:0))),an=tw*(v-.5),n=n0*Math.cos(an)-y0*Math.sin(an),y=y0*Math.cos(an)+n0*Math.sin(an);
  const sl=(v<.5?cut0:cut1)*y;return[p.x+t.z*n+t.x*sl,y,p.z-t.x*n+t.z*sl,paint(k,Math.abs(ca),Math.abs(sa),v,r)]})}
const lin=(r,g,b)=>new THREE.Color().setRGB(r/255,g/255,b/255,THREE.SRGBColorSpace).toArray(),mix3=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
const carrot=(k,face,side,u,r)=>{const e=Math.pow(Math.abs(u*2-1),8),c=.9+r()*.12;return[c,c*(1+.06*e),c*(1+.5*e)]};
// cabbage: strips cut across the leaf, purple skin with a pale heart on about a third of them
const PUR=lin(112,28,116),DEEP=lin(74,14,84),PINK=lin(166,92,170),PALE=lin(238,226,230),IVORY=lin(238,238,206),LEAF=lin(196,216,128),GREEN=lin(120,166,62);
const cabbage=(k,face,side,u,r)=>{const heart=k%3===0,m=heart?Math.min(1,Math.pow(face,2.2)*1.2*(.75+.25*Math.sin(u*9+k))):Math.pow(face,6)*.25*(1+Math.sin(u*14+k*2));return mix3(mix3(k%2?PUR:DEEP,PINK,r()*.22+(heart?.15:0)),heart?mix3(PALE,PINK,.18):PINK,Math.max(0,m,Math.pow(side,10)*(heart?.9:.7)))};
// red and white cabbage together: a good third of the strips are ivory, greener towards one end
const greenCabbage=(k,face,side,u,r)=>mix3(mix3(IVORY,LEAF,Math.min(1,.15+(k%4)*.22+r()*.2)),GREEN,Math.min(1,Math.pow(u,3)*.45+Math.pow(side,8)*.35+(k%5===0?.3:0)));
const cabbageMix=(k,face,side,u,r)=>k%5<2?mix3(IVORY,LEAF,Math.min(1,Math.pow(u,3)*.7+r()*.12+Math.pow(face,4)*.1)):cabbage(k,face,side,u,r);
// hand grater (plate along x, handle at +x, rough side up) and the food rubbed on it
function graterPlate(){const g=new THREE.Group(),W=.56,H=.78,o=new THREE.Shape(),q=.12;
 o.moveTo(-H+q,-W);o.lineTo(H-q,-W);o.quadraticCurveTo(H,-W,H,-W+q);o.lineTo(H,W-q);o.quadraticCurveTo(H,W,H-q,W);o.lineTo(-H+q,W);o.quadraticCurveTo(-H,W,-H,W-q);o.lineTo(-H,-W+q);o.quadraticCurveTo(-H,-W,-H+q,-W);
 const spots=[];for(let i=0;i<9;i++)for(let j=0;j<6;j++){const x=-.62+i*.155,y=-.41+j*.155+(i%2?.04:-.04);spots.push([x,y]);const h=new THREE.Path();h.absellipse(x,y,.034,.05,0,Math.PI*2);o.holes.push(h)}
 const steel=new THREE.MeshStandardMaterial({color:0xd9dde0,metalness:.95,roughness:.28,envMapIntensity:1.5}),plate=new THREE.Mesh(new THREE.ExtrudeGeometry(o,{depth:.02,bevelEnabled:true,bevelSize:.008,bevelThickness:.008,bevelSegments:2,curveSegments:8}),steel);plate.rotation.x=-Math.PI/2;g.add(plate);
 // raised lip of every hole
 const lip=new THREE.InstancedMesh(new THREE.TorusGeometry(.046,.011,6,10,Math.PI),steel,spots.length),m=new THREE.Matrix4(),e=new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI/2+.75,0,-Math.PI/2,'YXZ'));spots.forEach(([x,y],i)=>lip.setMatrixAt(i,m.compose(new THREE.Vector3(x+.01,.03,-y),e,new THREE.Vector3(1,1,1))));g.add(lip);
 const rim=[-1,1].map(s=>{const r=new THREE.Mesh(new THREE.CapsuleGeometry(.03,H*2-.16,4,10),steel);r.rotation.z=Math.PI/2;r.position.set(0,.012,s*W);return r});g.add(...rim);
 const grip=new THREE.Mesh(new THREE.CapsuleGeometry(.115,.62,8,18),new THREE.MeshStandardMaterial({color:0x1f2a24,roughness:.5}));grip.rotation.z=Math.PI/2;grip.scale.z=1.25;grip.position.set(H+.42,.01,0);g.add(grip);return g}
// both foods stand on y=0 (the rubbed end) and grow along +y
function wholeCarrot(){const g=new THREE.Group(),pts=[[0,0],[.235,0],[.25,.02]];for(let i=1;i<=26;i++){const u=i/26;pts.push([.25+.1*u+.003*Math.sin(i*2.3),.02+u*1.2])}pts.push([.33,1.28],[.24,1.35],[.1,1.36],[0,1.35]);
 const l=new THREE.LatheGeometry(pts.map(p=>new THREE.Vector2(...p)),28),n=l.attributes.position,C=[];for(let i=0;i<n.count;i++){const y=n.getY(i),k=.94+.06*Math.sin(y*37+Math.sin(y*11)*2);C.push(k,k*.98,k*.9)}l.setAttribute('color',new THREE.Float32BufferAttribute(C,3));
 g.add(new THREE.Mesh(l,new THREE.MeshStandardMaterial({color:new THREE.Color(.93,.23,.015),vertexColors:true,roughness:.5,envMapIntensity:.7})));
 const green=new THREE.MeshStandardMaterial({color:0x4f8a2f,roughness:.6});for(let i=0;i<7;i++){const a=i*2.4,s=new THREE.Mesh(new THREE.CapsuleGeometry(.026,.16+.05*(i%3),3,8),green);s.position.set(Math.cos(a)*.055,1.43,Math.sin(a)*.055);s.rotation.set(Math.sin(a)*.3,0,-Math.cos(a)*.3);g.add(s)}return g}
// in: colours from the hollows to the ribs
function wholeCabbage(deep=DEEP,skin=PUR,rib_=PINK){const s=new THREE.SphereGeometry(.56,48,32),n=s.attributes.position,C=[],v=new THREE.Vector3();for(let i=0;i<n.count;i++){v.fromBufferAttribute(n,i).normalize();const a=Math.atan2(v.z,v.x),up=Math.acos(v.y),leaf=Math.sin(a*2.5+up*1.4),rib=Math.pow(Math.abs(Math.cos(a*4+Math.sin(up*3)*.6)),26)*Math.sin(up),fine=Math.pow(Math.abs(Math.cos(a*11+up*7)),14)*.35;
  v.multiplyScalar(.56*(1+.025*leaf+.012*rib));n.setXYZ(i,v.x,Math.max(0,v.y*1.0+.34),v.z);C.push(...mix3(mix3(deep,skin,.75+.25*leaf),rib_,Math.min(1,rib*.9+fine*.5)))}
 s.setAttribute('color',new THREE.Float32BufferAttribute(C,3));s.computeVertexNormals();const g=new THREE.Group();g.add(new THREE.Mesh(s,new THREE.MeshStandardMaterial({vertexColors:true,roughness:.38,envMapIntensity:.8})));return g}
function makeTool(d,key){const g=new THREE.Group(),tilted=new THREE.Group(),food=key==='carotte'?wholeCarrot():key==='chouvert'?wholeCabbage(GREEN,LEAF,IVORY):key==='betteraverapee'?wholeCabbage(lin(70,8,34),lin(104,16,52),lin(122,24,62)):wholeCabbage(),T=d.tool;tilted.rotation.z=d.tilt;tilted.add(graterPlate(),food);g.add(tilted);g.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true}});
 return{g,set(f){const a=Math.floor(f),b=Math.min(T.length-1,a+1),k=f-a,[x,y,z,v,left,show]=T[a].map((q,i)=>q+(T[b][i]-q)*k);g.visible=show>.02;if(!g.visible)return;
  g.position.set(x,y,z);g.scale.setScalar(Math.min(1,.25+show*.75));food.position.set(v,.045,0);
  if(key==='carotte'){food.scale.set(1,left,1);food.rotation.z=-.28-v*.18}else{food.scale.set(1,left,1);food.rotation.y=v*.5}}}}
// parsley flake: small pointed leaf, folded along its vein
function leaf(){const g=new THREE.PlaneGeometry(1,1,4,6),p=g.attributes.position,C=[];
 for(let i=0;i<p.count;i++){const x=p.getX(i)*2,t=p.getY(i)*2,w=.058*Math.pow(Math.max(0,1-t*t),.7)*(1+.25*Math.sin(t*9));p.setXYZ(i,x*w,Math.abs(x)*w*.45+.02*t*t,t*.115);const c=.75+.25*Math.abs(x);C.push(c,c,c)}
 g.setAttribute('color',new THREE.Float32BufferAttribute(C,3));g.computeVertexNormals();return g}

// look per grain: gain = calibration against zino's photo under the site's lights; shade = colour of light bounced between grains
const LOOK={riz:{shape:rice,per:3,vars:8,gain:1.3,tone:[1.08,1.0,.84],rough:.3,glow:.2,spots:0,pull:.3,shade:[.80,.72,.58]},boulgour:{shape:wheat,per:4,vars:10,gain:1.24,rough:.34,glow:.04,spots:.3,pull:.35,shade:[.52,.36,.16]},
 carotte:{paint:carrot,gain:1,two:[[1.0,.36,.03],[1.05,.76,.22],.30],rough:.3,glow:.16,spots:0,pull:.35,shade:[.80,.42,.20]},chou:{paint:cabbage,tint:1,gain:1,rough:.28,glow:.12,spots:0,pull:0,shade:[.42,.22,.42]},choumix:{paint:cabbageMix,tint:1,gain:1,rough:.28,glow:.13,spots:0,pull:0,shade:[.55,.42,.52]},
 lentilles:{shape:lentils,per:4,vars:10,gain:1.15,rough:.42,glow:.03,spots:.22,pull:0,shade:[.40,.34,.18],palette:[[118,104,56],[132,112,62],[104,96,50],[142,118,70],[96,82,46],[126,100,58],[112,108,62]]},
 betteraverapee:{paint:carrot,gain:1,two:[[.22,.006,.045],[.36,.02,.10],.35],rough:.26,glow:.1,spots:0,pull:0,shade:[.42,.12,.22]},
 chouvert:{paint:greenCabbage,tint:1,gain:1,rough:.3,glow:.12,spots:0,pull:0,shade:[.60,.68,.36]}};
// spots = strength of the bran marks, shade = colour of the light that reaches the underside and the thin see-through rims
function material(rough,glow,spots=0,shade=[.6,.6,.6]){const m=new THREE.MeshStandardMaterial({vertexColors:true,roughness:rough,envMapIntensity:.6});
 m.onBeforeCompile=s=>{Object.assign(s.uniforms,{gShade:{value:shade},gSpots:{value:spots},gGlow:{value:glow}});
  s.vertexShader='varying vec3 vGP;varying float vGY;varying float vGS;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
 vGP=position;vGS=float(gl_InstanceID)*7.31;vGY=normalize(mat3(modelMatrix)*mat3(instanceMatrix)*normal).y;`);
  s.fragmentShader=`uniform vec3 gShade;uniform float gSpots,gGlow;varying vec3 vGP;varying float vGY;varying float vGS;
float gh(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float gn(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(gh(i),gh(i+vec3(1,0,0)),f.x),mix(gh(i+vec3(0,1,0)),gh(i+vec3(1,1,0)),f.x),f.y),mix(mix(gh(i+vec3(0,0,1)),gh(i+vec3(1,0,1)),f.x),mix(gh(i+vec3(0,1,1)),gh(i+vec3(1,1,1)),f.x),f.y),f.z);}
`+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
 vec3 gp=vGP+vGS;
 float cloud=gn(gp*vec3(26.,26.,11.)),fine=gn(gp*vec3(95.,95.,30.));
 diffuseColor.rgb*=mix(vec3(1.),gShade,(1.-smoothstep(-.75,.75,vGY))*.8);
 diffuseColor.rgb*=.93+.12*cloud;
 diffuseColor.rgb*=mix(vec3(1.),vec3(.62,.42,.22),gSpots*smoothstep(.55,.95,cloud*.55+fine*.5));`)
  .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
 roughnessFactor*=.75+.6*cloud;`)
  .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
 float gRim=pow(1.-abs(dot(normalize(vViewPosition),normal)),2.5);
 diffuseColor.rgb*=mix(vec3(1.),gShade,gRim*.75);
 totalEmissiveRadiance+=diffuseColor.rgb*gGlow;`)};
 m.customProgramCacheKey=()=>'grain';return m}
// one tiny piece of everything drawn here: its shaders can be prepared before the first tap
export function warmGrains(){const g=new THREE.Group();for(const side of[THREE.FrontSide,THREE.DoubleSide]){const m=material(.3,.1);m.side=side;const i=new THREE.InstancedMesh(leaf(),m,1);i.setColorAt(0,new THREE.Color());i.receiveShadow=i.castShadow=true;g.add(i)}return g}

export async function loadGrains(key,v='c'){
 const d=await json(grainFile(key,v)),K=LOOK[key],n=d.n,all=n+d.herbs,start=bytes(d.start),count=bytes(d.count),ao=bytes(d.ao),b=poses(d,count),dv=new DataView(b.buffer),i8=new Int8Array(b.buffer),shape=d.shape&&bytes(d.shape),vars=shape?d.curves.length:K.vars;
 const off=new Uint32Array(all);for(let i=1;i<all;i++)off[i]=off[i-1]+count[i-1];
 const object=new THREE.Group(),meshes=[],slot=[],r=rnd(n),R=THREE.SRGBColorSpace,base=[],mat=material(K.rough,K.glow,K.spots,K.shade);object.name='grains-'+key;
 const add=(geo,m,ids,shadow)=>{if(!ids.length)return;const im=new THREE.InstancedMesh(geo,m,ids.length);im.frustumCulled=false;im.castShadow=shadow;im.receiveShadow=true;im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  im.setColorAt(0,new THREE.Color());ids.forEach((g,k)=>slot[g]=[im,k]);if(geo.userData.low)castThin(im,geo.userData.low);meshes.push(im);object.add(im);return im};
 // grains 0..visible-1 are seen in the finished pile: detailed. The rest end up buried: light geometry, hidden once settled
 const sets=Array.from({length:vars*2},()=>[]);for(let i=0;i<n;i++)sets[(shape?shape[i]:i%vars)+(i<d.visible?0:vars)].push(i);
 const buried=sets.map((ids,s)=>ids.length?add(shape?strand(d,s%vars,K.paint):K.shape(d.L,d.R,s%vars,s<vars),mat,ids,true):null).slice(vars);
 const herbs=[];for(let i=n;i<all;i++)herbs.push(i);
 if(herbs.length){const hm=material(.6,.12);hm.side=THREE.DoubleSide;add(leaf(),hm,herbs,true)}
 if(K.palette)d.palette=K.palette;
 const mean=[0,1,2].map(k=>d.palette.reduce((s,c)=>s+c[k],0)/d.palette.length); // pull = how much grains share one colour
 const tone=new THREE.Color(...(K.tone||[1,1,1])); // makes up for the washing out of strong colours by the tone mapping
 for(let i=0;i<all;i++){const c=new THREE.Color();if(K.tint)c.setScalar(.8+r()*.4);else if(K.two){const w=r()<K.two[2]?.6+.4*r():r()*.3,b=.82+r()*.2;c.setRGB(...K.two[0].map((v,k)=>(v+(K.two[1][k]-v)*w)*b))}else if(i<n){const p=d.palette[Math.floor(r()*d.palette.length)].map((v,k)=>v+(mean[k]-v)*K.pull),k=K.gain*(.97+r()*.06);c.setRGB(p[0]/255,p[1]/255,p[2]/255,R).multiplyScalar(k).multiply(tone)}else c.setHSL(.27+r()*.04,.62,.27+r()*.1,R);base.push(c)}
 const tool=d.tool&&makeTool(d,key);if(tool)object.add(tool.g);
 const M=new THREE.Matrix4(),P=new THREE.Vector3(),P1=new THREE.Vector3(),Q=new THREE.Quaternion(),Q1=new THREE.Quaternion(),S=new THREE.Vector3(),col=new THREE.Color(),zero=new THREE.Matrix4().makeScale(0,0,0);
 const last=new Float32Array(all).fill(-1); // skips grains whose pose has not changed
 const read=(o,p,q)=>{o*=10;p.set(dv.getInt16(o,true)/4000,dv.getInt16(o+2,true)/4000,dv.getInt16(o+4,true)/4000);q.set(i8[o+6],i8[o+7],i8[o+8],i8[o+9]).normalize()};
 let cur=-1;
 function set(p){
  p=clamp(p,0,1);if(p===cur)return;cur=p;object.visible=p>0;if(!p)return;
  const f=p*(d.frames-1);if(tool)tool.set(f);let touched=false;
  for(let i=0;i<all;i++){
   const e=f-start[i],end=count[i]-1,settle=clamp((e-end+4)/10,0,1),t=e<0?-1:Math.min(e,end)+settle;if(t===last[i])continue;last[i]=t;touched=true;const[im,k]=slot[i];
   if(e<0){im.setMatrixAt(k,zero);continue}
   const x=Math.min(e,end),a=Math.floor(x),u=x-a;read(off[i]+a,P,Q);if(u>0){read(off[i]+a+1,P1,Q1);P.lerp(P1,u);Q.slerp(Q1,u)}
   im.setMatrixAt(k,M.compose(P,Q,S.setScalar(Math.min(1,.2+e*.5)*(i<n?1:.62))));
   // buried or crowded grains receive less light, tinted by their neighbours
   const o=1-(1-Math.min(1,Math.pow(ao[i]/255,.75)*1.08))*settle,c=base[i],h=K.shade;
   im.setColorAt(k,col.setRGB(c.r*(h[0]*h[0]+(1-h[0]*h[0])*o),c.g*(h[1]*h[1]+(1-h[1]*h[1])*o),c.b*(h[2]*h[2]+(1-h[2]*h[2])*o)))}
  for(const m of buried)if(m)m.visible=p<1;
  if(touched)for(const m of meshes){m.instanceMatrix.needsUpdate=true;m.instanceColor.needsUpdate=true}}
 set(0);
 return{object,set,duration:(d.frames-1)/d.fps*1000,count:n*(K.per||1),dispose(){object.removeFromParent();if(tool)tool.g.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose()}});for(const m of meshes){m.geometry.dispose();m.material.dispose();m.dispose()}}}}
