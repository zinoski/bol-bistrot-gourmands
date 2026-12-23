// The bases of the bowl, poured with recorded physics. Rice, bulgur and lentils come from ../grains/grains.js; pasta, potatoes and leaves are drawn here
// (physics and leaf shapes: bol-3d/bases.py).
//
//   import {loadBase,BASES} from './bases/bases.js';
//   const b = await loadBase('laitue','c');  // 'riz' | 'boulgour' | 'lentilles' | 'pates' | 'patateepicee' | 'patatepiquante' | 'laitue' | 'mesclun'; 'c' whole bowl, 's' half bowl (+x side)
//   world.add(b.object);                     // bowl space: no offset, no scale, nothing to put underneath. Other half: b.object.rotation.y = Math.PI
//   b.set(p); b.duration; b.dispose();       // same as loadGrains
import * as THREE from 'three';
import {dew} from '../rendu/appetit.js';
import {loadGrains,grainFile} from '../grains/grains.js';
import {LITE,json,poses,texture,lowIndex,castThin} from '../rendu/leger.js';
export const BASES=['riz','boulgour','lentilles','pates','patateepicee','patatepiquante','laitue','mesclun'];
// roasted potatoes: the cubes of ../pinces (cut from zino's photo), two by two on the recorded fall of the pasta. Tint: mild spices or chilli
const POTATO={patateepicee:[1.12,1.08,.86],patatepiquante:[1.12,.62,.34]},GRAIN=new Set(['riz','boulgour','lentilles']);

const HERE=new URL('./',import.meta.url).href,bytes=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0)),clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const load=n=>json(HERE+n+'.json');
const CUBES=new URL('../pinces/pommeterre',import.meta.url).href;
export const baseFiles=(k,v)=>GRAIN.has(k)?[grainFile(k,v)]:POTATO[k]?[HERE+'pates_'+v+'.json',CUBES+'_v.json',CUBES+'.webp']:[HERE+k+'_'+v+'.json',...(k==='pates'?[]:[HERE+k+'_mesh.json',HERE+k+'.webp'])];
function rnd(seed){return()=>{seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}

// penne: ridged tube, slanted cuts, hollow, slightly bent and squashed by cooking. Axis z.
function penne(L,R,v){const r=rnd(v*13+7),A=LITE?40:60,rings=LITE?4:7,RIB=LITE?2:3,wall=.036,cut=.62+r()*.2,twist=r()*6.28,bend=(r()-.4)*.09,sq=.9+r()*.12,P=[],C=[],I=[];
 const pt=(a,u,rad)=>{const y=Math.sin(a)*rad*sq,x=Math.cos(a)*rad,z=(u-.5)*(L-R*1.1)+x*cut,b=z/(L/2);return[x+bend*(1-b*b),y,z]};
 // profile around the wall: outside from end to end, over the lip, back through the inside
 const prof=[];for(let i=0;i<=rings;i++)prof.push([i/rings,0]);prof.push([1.004,.5]);for(let i=rings;i>=0;i--)prof.push([i/rings,1]);prof.push([-.004,.5]);
 for(const[u,d]of prof)for(let j=0;j<A;j++){const a=j/A*Math.PI*2,ridge=d===0?.0055*Math.cos(j*Math.PI*2/RIB):0,rad=R+ridge-wall*d,[x,y,z]=pt(a,u,rad),deep=d===1?.5+.5*Math.pow(Math.abs(u*2-1),2):1,groove=d===0?(j%RIB?.9:1.03):1;P.push(x,y,z);C.push(deep*groove,deep*groove*(d===1?.93:1),deep*groove*(d===1?.8:1))}
 const n=prof.length;for(let i=0;i<n;i++)for(let j=0;j<A;j++){const k=(j+1)%A,a=i*A+j,b=i*A+k,c=(i+1)%n*A+j,e=(i+1)%n*A+k;I.push(a,b,c,b,e,c)}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('color',new THREE.Float32BufferAttribute(C,3));g.setIndex(I);g.rotateZ(twist);g.computeVertexNormals();return g}
function flake(){const g=new THREE.PlaneGeometry(.075,.11,2,3),p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i);p.setXYZ(i,x*(1-Math.pow(Math.abs(y)/.075,2)*.8),Math.abs(x)*.5,y)}g.computeVertexNormals();return g}

// uSet = 1 once settled: pieces deep in the pile lose light (the bowl and the pieces above hide the sky). aBend = leaves flexing while they fall.
function dress(m,{leaf,shade,pepper=0}){const U={uSet:{value:0}};m.onBeforeCompile=s=>{s.uniforms.uSet=U.uSet;
  s.vertexShader='varying vec3 vBow;varying vec3 vLoc;varying float vSeed;\n'+(leaf?'attribute float aBend;\n':'')+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
 ${leaf?'transformed.y+=aBend*dot(position.xz,position.xz);':''}
 vLoc=position;vSeed=float(gl_InstanceID)*3.17;vBow=(instanceMatrix*vec4(transformed,1.)).xyz;`);
  s.fragmentShader=`uniform float uSet;varying vec3 vBow;varying vec3 vLoc;varying float vSeed;
float bh(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
`+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
 float r2=length(vBow.xz),surf=1.52-.075*r2*r2,deep=clamp((surf-vBow.y)/.62,0.,1.)*uSet;
 diffuseColor.rgb*=mix(vec3(1.),vec3(${shade}),deep*deep*(3.-2.*deep));
 ${pepper?`vec3 cell=floor((vLoc+vSeed)*26.),q=fract((vLoc+vSeed)*26.)-.5;float h=bh(cell);if(h>.965)diffuseColor.rgb*=mix(1.,.22,smoothstep(.34,.18,length(q)));`:''}`)
  .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
 totalEmissiveRadiance+=diffuseColor.rgb*${leaf?'(.05+.26*pow(1.-abs(dot(normalize(vViewPosition),normal)),1.5))*vec3(.95,1.,.55)':'.045'};`)};
 m.customProgramCacheKey=()=>'base'+[leaf,shade,pepper];return U}

const leafLook=(t,bumpScale)=>{const m=new THREE.MeshStandardMaterial({map:t,bumpMap:t,bumpScale,alphaTest:.5,side:THREE.DoubleSide,roughness:.46,envMapIntensity:.75}),U=dress(m,{leaf:1,shade:'.20,.24,.13'});m.userData={get U(){return U}};return dew(m,.3,.15)};
const pastaLook=()=>{const m=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.3,envMapIntensity:.8}),U=dress(m,{shade:'.50,.32,.14',pepper:1});m.userData={get U(){return U}};return m};
export function warmBases(){const g=new THREE.Group(),t=new THREE.DataTexture(new Uint8Array([200,200,200,255]),1,1);t.colorSpace=THREE.SRGBColorSpace;t.needsUpdate=true;
 for(const m of[leafLook(t,1.2),pastaLook()]){const q=new THREE.PlaneGeometry(.01,.01);q.setAttribute('color',new THREE.Float32BufferAttribute(new Float32Array(12).fill(1),3));const i=new THREE.InstancedMesh(q,m,1);i.setColorAt(0,new THREE.Color());i.castShadow=i.receiveShadow=true;g.add(i)}return g}
function cubes(d,k){const P=[],N=[],U=[],I=[],q=new THREE.Quaternion(),e=new THREE.Euler(),v=new THREE.Vector3();
 for(const s of[-1,1]){const m=d.meshes[(k*2+(s>0))%d.meshes.length],o=P.length/3,p=new Int16Array(bytes(m.p).buffer),n=new Int8Array(bytes(m.n).buffer),w=p.length/3,st=n.length/w;q.setFromEuler(e.set(k*1.7+s,k*.9-s*.6,k*2.3));
  for(let i=0;i<w;i++){v.set(p[i*3],p[i*3+1],p[i*3+2]).multiplyScalar(d.unit/32767*.98).applyQuaternion(q);P.push(v.x+s*.03,v.y,v.z+s*.2);v.set(n[i*st],n[i*st+1],n[i*st+2]).applyQuaternion(q).normalize();N.push(v.x,v.y,v.z)}
  for(const u of new Uint16Array(bytes(m.uv).buffer))U.push(u/65535);for(const i of new Uint16Array(bytes(m.i).buffer))I.push(i+o)}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));g.setIndex(I);return g}
const potatoLook=(t,tint)=>{const m=new THREE.MeshStandardMaterial({map:t,color:new THREE.Color(...tint),bumpMap:t,bumpScale:.7,roughness:.42,envMapIntensity:.8}),U=dress(m,{shade:'.42,.24,.09'});m.userData={get U(){return U}};return m};
export async function loadBase(key,v='c'){
 if(GRAIN.has(key))return loadGrains(key,v);
 const tint=POTATO[key],leafy=key!=='pates'&&!tint,[d,meshes]=await Promise.all([load((tint?'pates':key)+'_'+v),leafy?load(key+'_mesh'):tint?json(CUBES+'_v.json'):null]);
 const n=d.n,all=n+d.herbs,start=bytes(d.start),count=bytes(d.count),b=poses(d,count),dv=new DataView(b.buffer),i8=new Int8Array(b.buffer),off=new Uint32Array(all);for(let i=1;i<all;i++)off[i]=off[i-1]+count[i-1];
 const object=new THREE.Group(),r=rnd(n),slot=[],ims=[],us=[],res=[];object.name='base-'+key;
 let mat,geos;
 if(leafy){const t=await texture(HERE+key+'.webp');res.push(t);
  mat=leafLook(t,key==='laitue'?1.6:1.2);us.push(mat.userData.U);
  geos=meshes.map(m=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(m.p,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(m.t,2));g.setIndex(m.i);g.computeVertexNormals();return g})}
 else if(tint){const t=await texture(CUBES+'.webp');res.push(t);mat=potatoLook(t,tint);us.push(mat.userData.U);geos=Array.from({length:6},(_,i)=>cubes(meshes,i))}
 else{mat=pastaLook();us.push(mat.userData.U);geos=Array.from({length:6},(_,i)=>penne(d.L,d.R,i))}
 res.push(mat,...geos);
 const add=(g,m,ids,bend)=>{if(!ids.length)return;const im=new THREE.InstancedMesh(g,m,ids.length);im.frustumCulled=false;im.castShadow=im.receiveShadow=true;if(LITE&&g.index.count>120)castThin(im,lowIndex(g,leafy?.12:.11));im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  if(bend)g.setAttribute('aBend',new THREE.InstancedBufferAttribute(new Float32Array(ids.length),1).setUsage(THREE.DynamicDrawUsage));
  ids.forEach((i,k)=>{slot[i]=[im,k];const c=new THREE.Color();if(i>=n)c.setHSL(.27+r()*.04,.6,.2+r()*.1,THREE.SRGBColorSpace);else if(leafy)c.setRGB(.8+r()*.14,.82+r()*.1,.72+r()*.12);else if(tint)c.setScalar(.84+r()*.3);else{const w=r();c.setRGB((240-w*10)/255,(200-w*16)/255,(112-w*24)/255,THREE.SRGBColorSpace)}im.setColorAt(k,c)});ims.push(im);object.add(im)};
 geos.forEach((g,k)=>{const ids=[];for(let i=0;i<n;i++)if(d.kind[i]===k)ids.push(i);add(g,mat,ids,leafy)});
 if(d.herbs){const g=flake(),m=new THREE.MeshStandardMaterial({roughness:.6,side:THREE.DoubleSide});res.push(g,m);add(g,m,Array.from({length:d.herbs},(_,i)=>n+i))}
 const M=new THREE.Matrix4(),P=new THREE.Vector3(),P1=new THREE.Vector3(),Q=new THREE.Quaternion(),Q1=new THREE.Quaternion(),S=new THREE.Vector3(),zero=new THREE.Matrix4().makeScale(0,0,0),last=new Float32Array(all).fill(-2);
 const read=(o,p,q)=>{o*=10;p.set(dv.getInt16(o,true)/4000,dv.getInt16(o+2,true)/4000,dv.getInt16(o+4,true)/4000);q.set(i8[o+6],i8[o+7],i8[o+8],i8[o+9]).normalize()};
 let cur=-1;
 function set(p){p=clamp(p,0,1);if(p===cur)return;cur=p;object.visible=p>0;if(!p)return;const f=p*(d.frames-1);us.forEach(u=>u.uSet.value=clamp(p*2-.6,0,1));
  for(let i=0;i<all;i++){const e=f-start[i],end=count[i]-1,t=e<0?-1:Math.min(e,end);if(t===last[i])continue;last[i]=t;const[im,k]=slot[i];im.instanceMatrix.needsUpdate=true;
   if(e<0){im.setMatrixAt(k,zero);continue}
   const x=Math.min(e,end),a=Math.floor(x),u=x-a;read(off[i]+a,P,Q);if(u>0){read(off[i]+a+1,P1,Q1);P.lerp(P1,u);Q.slerp(Q1,u)}
   im.setMatrixAt(k,M.compose(P,Q,S.setScalar(Math.min(1,.3+e*.35))));
   const w=im.geometry.attributes.aBend;if(w){w.setX(k,.55*Math.sin(e*.75+i)*Math.pow(1-x/Math.max(1,end),1.5)*(end?1:0));w.needsUpdate=true}}}
 set(0);
 return{object,set,duration:(d.frames-1)/d.fps*1000,count:n,dispose(){object.removeFromParent();ims.forEach(m=>m.dispose());res.forEach(x=>x.dispose())}}}
