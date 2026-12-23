// Lighter on phones: files fetched ahead of the tap, and simpler shapes for the shadows and the small pieces.
//
//   import {LITE,json,ahead,thin,castThin} from '../rendu/leger.js';
//   LITE                       // phones, tablets and narrow windows: the bowl is seen from one side only
//   await json(url)            // a JSON file, right away; uses the copy fetched ahead when there is one
//   ahead([url,...])           // fetches these quietly, two at a time; a new list replaces what is still waiting
//   thin(geometry,cell)        // same shape with fewer triangles: corners closer than cell become one
//   poses(data,count)          // recorded falls, 10 bytes per piece and picture, from the small differences kept in the file
//   castThin(mesh,index)       // the mesh throws its shadow with these triangles only (index into its own vertices)
import * as THREE from 'three';
export const LITE=matchMedia('(pointer:coarse)').matches||innerWidth<900;

const got=new Map(),wait=[],early=new Map(); // got: url -> promise of a Blob, small in memory, read again if the food comes back. early: url -> what stops it
const one=(u,o)=>fetch(u,o).then(r=>{if(!r.ok)throw Error(u+' '+r.status);return r.blob()});
const keep=(u,p)=>{p.catch(()=>got.get(u)===p&&got.delete(u));got.set(u,p);return p};
// asked for now: the files fetched ahead give way and go back in the queue
function get(u){early.delete(u);for(const[k,c]of early){early.delete(k);got.delete(k);wait.push(k);c.abort()}
 // a phone network drops now and then: one more try
 return got.get(u)||keep(u,(u==='models/bol.json'&&window.bolFile||one(u,{priority:'high'})).catch(()=>new Promise(r=>setTimeout(r,700)).then(()=>one(u))).finally(()=>{asked--;pump()}),asked++)}
let asked=0;
export const json=async u=>JSON.parse(await(await get(u)).text());
const blobURL=async u=>URL.createObjectURL(await get(u));
export const now=u=>{get(u).catch(()=>{})};
export function ahead(list){if(navigator.connection?.saveData)return;wait.splice(0,wait.length,...list.filter(u=>!got.has(u)));pump()}
function pump(){while(!asked&&early.size<2&&wait.length){const u=wait.shift(),c=new AbortController();if(got.has(u))continue;early.set(u,c);keep(u,one(u,{priority:'low',signal:c.signal})).catch(()=>{}).then(()=>{if(early.get(u)===c){early.delete(u);pump()}})}}

// texture from a file, decoded before use so its first picture doesn't freeze the page
export async function texture(u){const url=await blobURL(u),i=new Image();i.src=url;try{await i.decode()}finally{URL.revokeObjectURL(url)}
 const t=new THREE.Texture(i);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=LITE?4:8;t.needsUpdate=true;return t}

// vertex -> number of its cell, and one vertex per cell
function cells(p,c){const id=new Uint32Array(p.count),rep=[],m=new Map();for(let i=0;i<p.count;i++){const k=Math.round(p.getX(i)/c)+','+Math.round(p.getY(i)/c)+','+Math.round(p.getZ(i)/c);let n=m.get(k);if(n===undefined){m.set(k,n=rep.length);rep.push(i)}id[i]=n}return{id,rep}}
export function lowIndex(g,c){const{id,rep}=cells(g.attributes.position,c),x=g.index.array,o=[],seen=new Set();for(let i=0;i<x.length;i+=3){const a=id[x[i]],b=id[x[i+1]],d=id[x[i+2]];if(a===b||b===d||a===d)continue;const k=[a,b,d].sort((p,q)=>p-q).join();if(seen.has(k))continue;seen.add(k);o.push(rep[a],rep[b],rep[d])}return o}
// every vertex moves to its cell's point but keeps its own normal and place in the picture, so seams stay closed
export function thin(g,c){const p=g.attributes.position,{id,rep}=cells(p,c),x=g.index.array,o=[];for(let i=0;i<x.length;i+=3){const a=id[x[i]],b=id[x[i+1]],d=id[x[i+2]];if(a!==b&&b!==d&&a!==d)o.push(x[i],x[i+1],x[i+2])}
 const q=p.array.slice();for(let i=0;i<p.count;i++){const r=rep[id[i]]*3;q[i*3]=p.array[r];q[i*3+1]=p.array[r+1];q[i*3+2]=p.array[r+2]}
 g.setAttribute('position',new THREE.BufferAttribute(q,3));g.setIndex(o);return g}
export function castThin(m,low){const g=m.geometry;if(!g.userData.full){const x=g.index.array,n=x.length,all=new(g.attributes.position.count>65535?Uint32Array:Uint16Array)(n+low.length);all.set(x);all.set(low,n);g.setIndex(new THREE.BufferAttribute(all,1));g.setDrawRange(0,n);g.userData.full=[n,low.length]}
 const[n,k]=g.userData.full;m.onBeforeShadow=()=>g.setDrawRange(n,k);m.onAfterShadow=()=>g.setDrawRange(0,n);return m}

export function poses(d,count){const s=d.z,N=count.reduce((a,b)=>a+b,0),out=new ArrayBuffer(N*10),dv=new DataView(out);let at=0;const one=()=>{const c=s.charCodeAt(at++);return c>92?c-36:c-35},next=()=>{let z;if(s.charCodeAt(at)===33){at++;z=one()*7744+one()*88+one()}else z=one();return z&1?-(z+1)/2:z/2};
 for(let c=0;c<3;c++)for(let i=0,o=0;i<count.length;i++)for(let k=0,a=0,b=0;k<count[i];k++,o++){const v=next()+(k>1?2*a-b:a);b=a;a=v;dv.setInt16(o*10+c*2,v*4,true)}
 for(let c=0;c<4;c++)for(let i=0,o=0;i<count.length;i++)for(let k=0,a=0;k<count[i];k++,o++){a+=next();dv.setInt8(o*10+6+c,Math.max(-127,Math.min(127,a*3)))}
 return new Uint8Array(out)}
