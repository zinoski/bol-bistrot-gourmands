// Pieces of food served with tongs, or a spoon for the small round ones, in 3 servings (InstancedMesh + recorded physics from bol-3d/pinces.py).
// Same use as ../grains/grains.js:
//   import {loadPinces,PINCES} from './pinces/pinces.js';
//   PINCES                                  // {oignon:'v', ..., pommeterre:'v',patatedouce:'v',choufleur:'v',brocoli:'v',fenouil:'v',auberginerotie:'v',falafel:'c',viande:'c',pouletemiette:'c',poulet:'c', ...}: foods available and their only variant
//   const g = await loadPinces('oignon');   // vegetables: slot x=1.7,z=0 (turn g.object.rotation.y for the others); proteins: centre
//   world.add(g.object); g.set(p); g.duration; g.dispose()      // bowl space, p from 0 to 1 in any order
// Each food has <key>_<v>.json and its texture <key>.webp in this folder.
import * as THREE from 'three';
import {dew} from '../rendu/appetit.js';
import {LITE,json,poses,texture as picture,thin,lowIndex,castThin} from '../rendu/leger.js';

export const PINCES={oignon:'v',oignoncara:'v',haricotvert:'v',concombre:'v',champi:'v',poivron:'v',betterave:'v',carotterotie:'v',tomate:'v',olive:'v',mais:'v',poischiche:'v',haricotrouge:'v',pommeterre:'v',patatedouce:'v',choufleur:'v',brocoli:'v',fenouil:'v',auberginerotie:'v',courgette:'v',falafel:'c',viande:'c',pouletemiette:'c',poulet:'c',saumon:'c',oeuf:'c',feta:'c',thon:'c',avocat:'v'};
const HERE=new URL('./',import.meta.url).href,tex={},bytes=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0)),clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
// courgette rounds and avocado slices are drawn here and fall like the cucumber slices
const MADE={courgette:s=>round(s),avocat:s=>wedge(s)};
export const pinceFiles=k=>[HERE+(MADE[k]?'concombre':k)+'_'+PINCES[k]+'.json',HERE+k+'.webp'];
const texture=k=>tex[k]||(tex[k]=picture(HERE+k+'.webp').catch(e=>{delete tex[k];throw e}));

// one arm of the tongs: a steel strip from the hinge (x=L) to a scalloped, cupped tip past the food (x<0); side = +1 / -1
function arm(L,side){const N=44,M=12,P=[],I=[],pt=(s,t,o)=>{ // s along, t across, o = outer / inner skin
  const x=L+.06-s*(L+.42),tip=clamp((s-.76)/.24,0,1),round=Math.sqrt(Math.max(0,1-Math.pow(clamp((s-.93)/.07,0,1),2))),w=(.085+.03*s+.2*Math.sin(Math.min(1,tip*1.25)*Math.PI/2))*Math.max(.04,round)*(1+.05*tip*Math.cos(t*11));
  const bow=.17*Math.sin(Math.min(1,s*1.18)*Math.PI),cup=tip*(.13*(1-t*t)+.02),hook=-Math.pow(tip,3)*.1,ridge=.012*(1-tip)*Math.cos(t*Math.PI);
  return[x,t*w,side*(bow+cup+hook+ridge+(o?.022:0))]};
 for(const o of[1,0])for(let i=0;i<=N;i++)for(let j=0;j<=M;j++)P.push(...pt(i/N,j/M*2-1,o));
 const K=(N+1)*(M+1),id=(o,i,j)=>(o?0:K)+i*(M+1)+j,quad=(a,b,c,d)=>side>0?I.push(a,b,c,a,c,d):I.push(a,c,b,a,d,c);
 for(let i=0;i<N;i++)for(let j=0;j<M;j++){quad(id(1,i,j),id(1,i,j+1),id(1,i+1,j+1),id(1,i+1,j));quad(id(0,i,j),id(0,i+1,j),id(0,i+1,j+1),id(0,i,j+1))}
 for(let i=0;i<N;i++){quad(id(1,i,0),id(1,i+1,0),id(0,i+1,0),id(0,i,0));quad(id(1,i,M),id(0,i,M),id(0,i+1,M),id(1,i+1,M))}
 for(let j=0;j<M;j++)quad(id(1,N,j),id(1,N,j+1),id(0,N,j+1),id(0,N,j));
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setIndex(I);g.computeVertexNormals();return g}
function makeTongs(d){const g=new THREE.Group(),L=d.len,steel=new THREE.MeshStandardMaterial({color:0xdfe3e6,metalness:.92,roughness:.24,envMapIntensity:1.5,side:THREE.DoubleSide}),grip=new THREE.MeshStandardMaterial({color:0x1f2a24,roughness:.55});
 const arms=[1,-1].map(s=>{const pivot=new THREE.Group(),m=new THREE.Mesh(arm(L,s),steel);m.position.x=-L;pivot.position.x=L;pivot.add(m);
  // dark sleeve where the hand holds
  const h=new THREE.Mesh(new THREE.CapsuleGeometry(.06,.62,6,14),grip);h.rotation.z=Math.PI/2;h.scale.set(1.9,1,1);h.position.set(-.72,0,s*.125);h.rotation.y=0;const hold=new THREE.Group();hold.add(h);hold.rotation.y=s*.1;pivot.add(hold);g.add(pivot);return pivot});
 const hinge=new THREE.Mesh(new THREE.CylinderGeometry(.085,.085,.24,20),steel);hinge.position.x=L+.02;g.add(hinge);const ring=new THREE.Mesh(new THREE.TorusGeometry(.085,.02,8,20),steel);ring.position.x=L+.16;ring.rotation.x=Math.PI/2;g.add(ring);
 g.traverse(o=>{if(o.isMesh)o.castShadow=o.receiveShadow=true});g.rotation.z=d.slope;
 return{g,set(T){g.visible=T.show>.02;if(!g.visible)return;g.position.copy(T.c);g.scale.setScalar(Math.max(.05,T.show));arms[0].rotation.y=T.half;arms[1].rotation.y=-T.half}}}

// serving spoon: level oval bowl, handle rising outwards; rolls over its own axis to pour
function makeSpoon(d){const g=new THREE.Group(),steel=new THREE.MeshStandardMaterial({color:0xdfe3e6,metalness:.92,roughness:.22,envMapIntensity:1.5,side:THREE.DoubleSide}),[a,b,c]=d.cup;
 const pts=[];for(let i=0;i<=16;i++){const t=i/16*Math.PI/2;pts.push(new THREE.Vector2(Math.sin(t),-Math.cos(t)))}for(let i=16;i>=0;i--){const t=i/16*Math.PI/2;pts.push(new THREE.Vector2(Math.sin(t)*.96,-Math.cos(t)*.93))}
 const bowl=new THREE.Mesh(new THREE.LatheGeometry(pts,40),steel);bowl.scale.set(a,c,b);g.add(bowl);
 const cv=new THREE.CatmullRomCurve3([[a*.93,-.03,0],[a*1.15,.03,0],[a+.45,.3,0],[a+1.0,.72,0],[a+1.75,1.2,0]].map(p=>new THREE.Vector3(...p))),h=new THREE.Mesh(new THREE.TubeGeometry(cv,40,.05,10),steel);h.scale.z=1.5;g.add(h);
 const e=cv.getPoint(.86),t=cv.getTangent(.86),k=new THREE.Mesh(new THREE.CapsuleGeometry(.075,.6,6,14),new THREE.MeshStandardMaterial({color:0x1f2a24,roughness:.55}));k.position.copy(e);k.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),t);g.add(k);
 g.traverse(o=>{if(o.isMesh)o.castShadow=o.receiveShadow=true});
 return{g,set(T){g.visible=T.show>.02;if(!g.visible)return;g.position.copy(T.c);g.scale.setScalar(Math.max(.05,T.show));g.rotation.x=T.roll}}}

// a round of grilled courgette, lying flat. Texture: the cut face on the left half, the skin on the right half
function round(s){const R=.235+(s*7%5)*.012,H=.042+(s*3%4)*.005,ov=.9+(s*5%4)*.05,n=28,P=[],U=[],I=[],a0=s*1.3;
 for(const y of[1,-1]){const o=P.length/3;P.push(0,y*H*.86,0);U.push(.25,.5);for(const[q,h]of[[.55,.9],[.93,1],[1,.7]])for(let j=0;j<n;j++){const a=j/n*Math.PI*2;P.push(Math.cos(a)*R*q,y*H*h,Math.sin(a)*R*q*ov);U.push(.25+.24*q*Math.cos(a+a0),.5+.48*q*Math.sin(a+a0))}
  const tri=(a,b,c)=>y>0?I.push(a,c,b):I.push(a,b,c);for(let j=0;j<n;j++){const k=(j+1)%n;tri(o,o+1+j,o+1+k);for(let r=0;r<2;r++){const a=o+1+r*n+j,b=o+1+r*n+k;tri(a,a+n,b);tri(b,a+n,b+n)}}}
 const o=P.length/3;for(let i=0;i<=2;i++)for(let j=0;j<=n;j++){const a=j/n*Math.PI*2,b=i===1?1.02:1;P.push(Math.cos(a)*R*b,(i-1)*H*.72,Math.sin(a)*R*ov*b);U.push(.53+.44*j/n,.1+.4*i)}
 for(let i=0;i<2;i++)for(let j=0;j<n;j++){const a=o+i*(n+1)+j,b=a+1,c=a+n+1;I.push(a,c,b,b,c,c+1)}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));g.setIndex(new THREE.BufferAttribute(new Uint16Array(I),1));g.computeVertexNormals();return g}

// a slice of ripe avocado: a crescent, thick in the middle. Texture: from the yellow heart (v=0) to the green edge (v=1)
function wedge(s){const N=20,M=8,P=[],U=[],I=[],R=.3+(s*7%5)*.014,W=.125+(s*3%4)*.008,H=.07;
 for(let i=0;i<=N;i++){const u=i/N,a=(u-.5)*2.5,e=Math.pow(Math.sin(Math.PI*(.04+.92*u)),.6);for(let j=0;j<=M;j++){const b=j/M*Math.PI*2,c=Math.cos(b),d=Math.sin(b),r=R+Math.sign(c)*Math.pow(Math.abs(c),.7)*W*e;P.push(Math.cos(a)*r-R*.75,Math.sign(d)*Math.pow(Math.abs(d),.6)*H*(.45+.55*e),Math.sin(a)*r);U.push(u,.5+.48*c)}}
 const K=M+1;for(let i=0;i<N;i++)for(let j=0;j<M;j++){const a=i*K+j,b=a+K;I.push(a,a+1,b,b,a+1,b+1)}
 for(const[i,f]of[[0,1],[N,0]]){const o=i*K;for(let j=1;j<M-1;j++)f?I.push(o,o+j+1,o+j):I.push(o,o+j,o+j+1)}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));g.setIndex(new THREE.BufferAttribute(new Uint16Array(I),1));g.computeVertexNormals();return g}

// phones: small pieces are drawn with fewer triangles when the food has many (total), and every shadow with very few
function lighten(im,total){const g=im.geometry;g.computeBoundingBox();const b=g.boundingBox,d=Math.cbrt((b.max.x-b.min.x)*(b.max.y-b.min.y)*(b.max.z-b.min.z));if(total>30000)thin(g,d*(g.index.count>6000?.055:FINE));castThin(im,lowIndex(g,d/3.2))}
const FINE=.085;
// per food: roughness, gloss of skin or dressing, colour strength, tint, relief read from the photo, light passing through
const FEEL={tomate:[.24,.6,1.12,[1.08,.96,.92],.5,.07],olive:[.2,.8,1.12,[1.08,1.08,1],.15,.03],haricotrouge:[.42,.42,1.2,[1.08,.95,.92],.6,.015],mais:[.4,.3,1.12,[1.16,.94,.62],.6,.05],poischiche:[.52,.18,1.15,[1.08,1,.84],.8,.03],
 oignon:[.36,.3,1,[.98,.96,.96],.4,.09],concombre:[.28,.45,1.18,[1,1.05,.88],.4,.10],avocat:[.36,.35,1.1,[1,1,.95],.3,.07],courgette:[.38,.3,1,[.93,.9,.84],.5,.04],saumon:[.42,.32,1.1,[1.05,.97,.9],1,.05],oeuf:[.42,.16,1.2,[1,.985,.93],.6,.06],feta:[.62,.12,1.15,[1,.975,.90],1.2,.06],poulet:[.5,.2,1.32,[1.05,.88,.68],1.6,.03],thon:[.44,.25,1.05,[1.05,1.02,.92],1.2,.05],
 poivron:[.24,.6,1.3,[1.3,1.38,.8],.4,.08],betterave:[.28,.55,1.3,[1.75,1.05,1.45],.6,.05],carotterotie:[.3,.35,1.15,[1.15,1,.85],.7,.06],oignoncara:[.36,.5,1.2,[1.25,1.0,.85],.7,.2],haricotvert:[.28,.6,1.15,[.95,1.18,.72],.25,.07],pommeterre:[.4,.3,1.18,[1.1,1.02,.9],.7,.05],patatedouce:[.38,.28,1.15,[1.08,1,.9],.8,.06],choufleur:[.44,.22,1.12,[1.05,1.04,.96],1.5,.08],brocoli:[.42,.25,1.2,[.98,1.32,.75],1.1,.06],fenouil:[.28,.45,1.05,[1.04,1.06,.95],1.3,.12],auberginerotie:[.38,.4,1.1,[1,1,1],.8,.03],falafel:[.52,.18,1.15,[1.12,1.02,.9],1.4,.04],viande:[.52,.2,1.15,[1.15,1,.9],1.2,.03],pouletemiette:[.5,.18,1.12,[1.1,1.06,.92],1.2,.05],champi:[.6,.06,1.3,[.90,.855,.775],1.3,.06]};
// rinsed just before serving: share of the surface carrying water droplets
const DEW={tomate:.55,concombre:.5,poivron:.3,haricotvert:.4,olive:.4,oignon:.3,brocoli:.2,betterave:.3};
// all foods share one shader (two with the droplets), their settings are uniforms: only the first one has to be prepared
function look(key,map){const[rough,wet,sat,tint,bump,thru]=FEEL[key],mat=new THREE.MeshPhysicalMaterial({map,color:new THREE.Color(...tint),roughness:rough,clearcoat:wet,clearcoatRoughness:.2,envMapIntensity:.85,bumpMap:map,bumpScale:bump});
 mat.onBeforeCompile=s=>{Object.assign(s.uniforms,{fSat:{value:sat},fThru:{value:thru}});s.vertexShader='varying float vId;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vId=float(gl_InstanceID)+position.x*.0;');s.fragmentShader='uniform float fSat,fThru;varying float vId;\n'+s.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
 diffuseColor.rgb=max(vec3(0.),mix(vec3(dot(diffuseColor.rgb,vec3(.3,.59,.11))),diffuseColor.rgb,fSat));
 {vec3 k=fract(sin(vec3(vId,vId+1.7,vId+3.1)*vec3(12.9898,78.233,37.719))*43758.5453)-.5;diffuseColor.rgb*=(1.+.20*k.x)*(1.+vec3(.05,.0,-.07)*k.y*2.);}`).replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
 roughnessFactor=clamp(roughnessFactor*mix(1.35,.8,smoothstep(.05,.5,dot(diffuseColor.rgb,vec3(.333)))),.05,1.);`).replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
 float edge=1.-abs(dot(normalize(vViewPosition),normal));totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.12,.98,.80)*(fThru+fThru*2.5*edge*edge);`)};mat.customProgramCacheKey=()=>'feel';if(DEW[key])dew(mat,DEW[key]);return mat}
export function warmPinces(){const g=new THREE.Group(),t=new THREE.DataTexture(new Uint8Array([200,200,200,255]),1,1);t.colorSpace=THREE.SRGBColorSpace;t.needsUpdate=true;for(const k of['mais','tomate']){const i=new THREE.InstancedMesh(new THREE.PlaneGeometry(.01,.01),look(k,t),1);i.castShadow=i.receiveShadow=true;g.add(i)}g.add(makeTongs({len:2,slope:0}).g);return g}
export async function loadPinces(key){
 const[d,map]=await Promise.all([json(pinceFiles(key)[0]),texture(key)]),n=d.n,start=bytes(d.start),count=bytes(d.count),shape=bytes(d.shape),grab=bytes(d.grab),b=poses(d,count),dv=new DataView(b.buffer),i8=new Int8Array(b.buffer);
 const off=new Uint32Array(n);for(let i=1;i<n;i++)off[i]=off[i-1]+count[i-1];
 const mat=look(key,map);
 const object=new THREE.Group(),slot=[],meshes=[];object.name='pinces-'+key;
 const total=d.meshes.reduce((t,m,s)=>t+m.i.length/8*shape.reduce((a,x)=>a+(x===s),0),0);
 d.meshes.forEach((m,s)=>{const ids=[];for(let i=0;i<n;i++)if(shape[i]===s)ids.push(i);if(!ids.length)return;
  const g=MADE[key]?MADE[key](s):new THREE.BufferGeometry();if(!MADE[key]){const P=Float32Array.from(new Int16Array(bytes(m.p).buffer),v=>v/32767*d.unit);g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('normal',new THREE.BufferAttribute(new Int8Array(bytes(m.n).buffer),3,true));
  g.setAttribute('uv',new THREE.BufferAttribute(Uint16Array.from(new Uint16Array(bytes(m.uv).buffer)),2,true));g.setIndex(new THREE.BufferAttribute(new Uint16Array(bytes(m.i).buffer),1))}
  const im=new THREE.InstancedMesh(g,mat,ids.length);im.frustumCulled=false;im.castShadow=im.receiveShadow=true;im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);if(LITE)lighten(im,total);ids.forEach((i,k)=>slot[i]=[im,k]);meshes.push(im);object.add(im)});
 const tongs=d.cup?makeSpoon(d):makeTongs(d);object.add(tongs.g);
 const M=new THREE.Matrix4(),P=new THREE.Vector3(),P1=new THREE.Vector3(),Q=new THREE.Quaternion(),Q1=new THREE.Quaternion(),S=new THREE.Vector3(),zero=new THREE.Matrix4().makeScale(0,0,0),T={c:new THREE.Vector3(),half:0,show:0,roll:0};
 const read=(o,p,q)=>{o*=10;p.set(dv.getInt16(o,true)/4000,dv.getInt16(o+2,true)/4000,dv.getInt16(o+4,true)/4000);q.set(i8[o+6],i8[o+7],i8[o+8],i8[o+9]).normalize()};
 let cur=-1;
 function set(p){p=clamp(p,0,1);if(p===cur)return;cur=p;object.visible=p>0;if(!p)return;
  const f=p*(d.frames-1),a=Math.floor(f),A=d.tool[a],B0=d.tool[Math.min(d.frames-1,a+1)],B=B0[5]===A[5]?B0:A,k=f-a,mix=i=>A[i]+(B[i]-A[i])*k; // never blend two servings
  T.c.set(mix(0),mix(1),mix(2));T.half=mix(3);T.show=p<1?mix(4):0;T.roll=mix(6);tongs.set(T);
  for(let i=0;i<n;i++){const e=f-start[i],[im,k]=slot[i];if(e<0){im.setMatrixAt(k,zero);continue}
   const x=Math.min(e,count[i]-1),a=Math.floor(x),u=x-a;read(off[i]+a,P,Q);if(u>0){read(off[i]+a+1,P1,Q1);P.lerp(P1,u);Q.slerp(Q1,u)}
   // while held, the bunch grows in with the tongs
   const s=grab[i]===A[5]&&T.show<1&&f<d.release[grab[i]]?Math.max(.05,Math.min(1,T.show)):1,b=f-d.release[grab[i]]-7-(i%5)*.6,pop=b>0&&b<14?1+.16*Math.exp(-b/4)*Math.sin(b*.95):1;if(s<1)P.sub(T.c).multiplyScalar(s).add(T.c);im.setMatrixAt(k,M.compose(P,Q,S.setScalar(s*pop)))}
  for(const m of meshes)m.instanceMatrix.needsUpdate=true}
 set(0);
 return{object,set,duration:(d.frames-1)/d.fps*1000,count:n,dispose(){object.removeFromParent();for(const m of meshes){m.geometry.dispose();m.dispose()}mat.dispose();map.dispose();tongs.g.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose()}})}}}
