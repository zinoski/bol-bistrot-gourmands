// What makes the bowl look fresh: water droplets on the raw vegetables, and a finishing touch once everything has landed
// (parsley leaves, cracked pepper, beads of olive oil).
//
//   import {serve,makeFinish} from './rendu/appetit.js';
//   serve(food);                     // food = THREE.Group holding the bases and toppings (not the bowl): a more generous helping
//   const f=makeFinish(R,food);      // once
//   f.build();                       // when the last piece has landed (reads the relief of what is in food, a few ms)
//   f.set(p);                        // p from 0 to 1 over f.duration ms: the garnish falls. f.set(0) hides it, call it before changing the bowl
import * as THREE from 'three';

// the pile sits a little higher and wider; stays inside the bowl's wall
export function serve(food){food.position.y=.24;food.scale.set(1.02,1.04,1.02);return food}

// Droplets on the surface of an instanced material. much = share of the surface cells with a drop, size = cell in bowl units (1 = 4.6 cm)
export function dew(m,much=.3,size=.17){
 const was=m.onBeforeCompile,key=m.customProgramCacheKey?.()||'';
 m.onBeforeCompile=(s,r)=>{was?.call(m,s,r);s.uniforms.dewMuch={value:much};
  s.vertexShader='varying vec3 vDew;varying vec3 vDewX;varying vec3 vDewY;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
 vDew=position/${size.toFixed(3)}+float(gl_InstanceID)*5.13;{mat3 q=mat3(viewMatrix)*mat3(modelMatrix)*mat3(instanceMatrix);vDewX=normalize(q[0]);vDewY=normalize(q[1]);}`);
  // drop = part of a small sphere that sticks out of the surface; d points from its centre, in the piece's own axes
  s.fragmentShader=`uniform float dewMuch;varying vec3 vDew;varying vec3 vDewX;varying vec3 vDewY;
vec4 dewHash(vec3 p){vec4 q=fract(vec4(p.xyzx)*vec4(.1031,.1030,.0973,.1099));q+=dot(q,q.wzxy+33.33);return fract((q.xxyz+q.yzzw)*q.zywx);}
`+s.fragmentShader.replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
 vec4 dewR=dewHash(floor(vDew));float dewS=.12+.2*fract(dewR.w*91.7);vec3 dewD=(fract(vDew)-(.38+.24*dewR.xyz))/dewS;float dewL=length(dewD),dewM=dewR.w<dewMuch?1.-smoothstep(1.-min(.5,fwidth(dewL)*1.5),1.,dewL):0.;
 roughnessFactor=mix(roughnessFactor,.04,dewM);`)
   .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
 vec3 dewV=(vDewX*dewD.x+vDewY*dewD.y+cross(vDewX,vDewY)*dewD.z)*dewM;dewV-=normal*dot(dewV,normal);dewV*=1.15;normal=normalize(normal+dewV);
 diffuseColor.rgb*=1.+dewM*(.10-.30*dewL*dewL*step(0.,dewV.y));`)
   .replace('#include <clearcoat_normal_fragment_maps>',`#include <clearcoat_normal_fragment_maps>
 #ifdef USE_CLEARCOAT
 clearcoatNormal=normalize(clearcoatNormal+dewV);
 #endif`)};
 m.customProgramCacheKey=()=>key+'dew'+size;return m}

function rnd(a){return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}

// flat parsley: three toothed lobes on a short stem, curled; lighter along the veins
function parsley(seed){const r=rnd(seed),P=[],C=[],I=[],N=66,K=5,curl=.5+r()*.7,wave=r()*6;
 const lobe=(a,at,w,l)=>{const x=(a-at)/w;return Math.abs(x)<1?l*Math.pow(Math.cos(x*Math.PI/2),.75)*(1-.17*(.5+.5*Math.cos(x*11+Math.PI))):0};
 for(let k=0;k<=K;k++)for(let i=0;i<=N;i++){const a=(i/N-.5)*Math.PI*1.72,R=Math.max(.12,lobe(a,0,.74,1),lobe(a,1.02,.78,.86),lobe(a,-1.02,.78,.86),.52*Math.sqrt(Math.max(0,Math.cos(a*.56)))),t=k/K,x=Math.sin(a)*R*t,y=Math.cos(a)*R*t,vein=Math.max(...[0,1.02,-1.02].map(v=>Math.exp(-Math.pow((a-v)*t*9,2))));
  P.push(x*.5,(-curl*(x*x+y*y)*.32+.05*Math.sin(a*5+wave)*t*t+.03*vein*t)*.5,-y*.5);const c=.75+.45*vein+.15*t;C.push(.058*c,.150*c,.008*c)}
 for(let k=0;k<K;k++)for(let i=0;i<N;i++){const a=k*(N+1)+i,b=a+N+1;I.push(a,a+1,b,b,a+1,b+1)}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('color',new THREE.Float32BufferAttribute(C,3));g.setIndex(I);g.computeVertexNormals();return g}

export function makeFinish(R,food,{seed=5}={}){
 const object=new THREE.Group(),SZ=192,HALF=3,TOP=4.5,LOW=0;object.name='finition';object.visible=false;food.add(object);
 const leafM=new THREE.MeshPhysicalMaterial({vertexColors:true,side:THREE.DoubleSide,roughness:.42,clearcoat:.25,clearcoatRoughness:.25,envMapIntensity:.8});leafM.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n totalEmissiveRadiance+=diffuseColor.rgb*vec3(.26,.24,.08);')};
 const pepM=new THREE.MeshStandardMaterial({color:0x1d130c,roughness:.75}),oilM=new THREE.MeshPhysicalMaterial({color:0xd9a520,roughness:.04,clearcoat:1,clearcoatRoughness:.03,transparent:true,opacity:.5,envMapIntensity:1.3,depthWrite:false});
 const dryM=new THREE.MeshStandardMaterial({color:0x3d5216,roughness:.8,side:THREE.DoubleSide}),flake=new THREE.PlaneGeometry(1,.42,2,1);flake.rotateX(-Math.PI/2);{const a=flake.attributes.position;for(let i=0;i<a.count;i++)if(Math.abs(a.getX(i))<.1)a.setY(i,.16);flake.computeVertexNormals()}
 // fresh burst: beads of water jump off the vegetables and small sparks of light run over the bowl, then everything is calm again
 const splash=new THREE.InstancedMesh(new THREE.SphereGeometry(1,10,8),new THREE.MeshPhysicalMaterial({color:0xf4fbff,roughness:.02,clearcoat:1,transparent:true,opacity:.6,envMapIntensity:2.6,depthWrite:false}),70);
 const star=new THREE.InstancedMesh(new THREE.PlaneGeometry(1,1),new THREE.ShaderMaterial({transparent:true,depthWrite:false,depthTest:false,blending:THREE.AdditiveBlending,vertexShader:'varying vec2 v;void main(){v=uv*2.-1.;vec4 c=modelViewMatrix*instanceMatrix*vec4(0.,0.,0.,1.);float s=length(instanceMatrix[0].xyz);c.xy+=position.xy*s;gl_Position=projectionMatrix*c;}',fragmentShader:'varying vec2 v;void main(){vec2 a=abs(v);float c=max(0.,1.-length(v)),s=max(0.,1.-a.x)*exp(-a.y*34.)+max(0.,1.-a.y)*exp(-a.x*34.);float k=s*s*1.3+pow(c,7.)*1.6;gl_FragColor=vec4(vec3(1.,.98,.9)*k,k);}'}),22),jump=[],spark=[];
 for(const m of[splash,star]){m.frustumCulled=false;m.renderOrder=m===star?5:3;object.add(m)}
 const drop=new THREE.SphereGeometry(1,18,10,0,Math.PI*2,0,Math.PI/2);drop.scale(1,.42,1);
 const kinds=[...[1,2,3].map(s=>({g:parsley(s),m:leafM,n:6,s:[.34,.54],lift:.035,pinch:1})),{g:new THREE.IcosahedronGeometry(1,0),m:pepM,n:46,s:[.006,.015],lift:.008},{g:flake,m:dryM,n:210,s:[.026,.056],lift:.007},{g:drop,m:oilM,n:46,s:[.018,.05],lift:-.002,flat:1}];
 for(const k of kinds){k.im=new THREE.InstancedMesh(k.g,k.m,k.n);k.im.frustumCulled=false;k.im.castShadow=k.m!==oilM;k.im.receiveShadow=true;k.at=[];object.add(k.im)}
 const depth=new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking,side:THREE.DoubleSide}),cam=new THREE.OrthographicCamera(-HALF,HALF,HALF,-HALF,0,TOP-LOW),rt=new THREE.WebGLRenderTarget(SZ,SZ,{minFilter:THREE.NearestFilter,magFilter:THREE.NearestFilter});
 cam.position.y=TOP;cam.up.set(0,0,-1);cam.lookAt(0,0,0);
 // relief of the food seen from above, in the food group's own space
 function relief(){const s=new THREE.Scene(),kids=food.children.filter(o=>o!==object&&!o.userData.sauce),px=new Uint8Array(SZ*SZ*4),old=R.getRenderTarget(),col=R.getClearColor(new THREE.Color()),al=R.getClearAlpha(),sh=R.shadowMap.autoUpdate;
  s.overrideMaterial=depth;for(const o of kids)s.add(o);R.shadowMap.autoUpdate=false;R.setRenderTarget(rt);R.setClearColor(0xffffff,1);R.clear();R.render(s,cam);R.readRenderTargetPixels(rt,0,0,SZ,SZ,px);R.setRenderTarget(old);R.setClearColor(col,al);R.shadowMap.autoUpdate=sh;for(const o of kids)food.add(o);food.add(object);
  const H=new Float32Array(SZ*SZ);for(let i=0;i<H.length;i++)H[i]=TOP-(px[i*4+3]/256+px[i*4+2]/65536)*(TOP-LOW);return H}
 // height(x,z) -> top of the food at that point, for what is in the bowl now
 function heights(){const H=relief(),cell=2*HALF/SZ;return(x,z)=>{const i=Math.round((x+HALF)/cell-.5),j=Math.round((HALF-z)/cell-.5);return i<0||j<0||i>=SZ||j>=SZ?0:H[j*SZ+i]}}
 function build(){const h=heights(),r=rnd(seed),up=new THREE.Vector3(0,1,0);
  // two pinches of parsley near the middle, the rest scattered
  const pin=[0,1].map(()=>{const a=r()*6.28;return[Math.cos(a)*.75*r(),Math.sin(a)*.75*r()]});let late=0;
  for(const k of kinds){k.at.length=0;for(let i=0;i<k.n;i++){let x,z,y=0,t=0;do{if(k.pinch&&i<3){const c=pin[i%2],a=r()*6.28,d=.36*Math.sqrt(r());x=c[0]+Math.cos(a)*d;z=c[1]+Math.sin(a)*d}else{const a=r()*6.28,d=2.3*Math.sqrt(r());x=Math.cos(a)*d;z=Math.sin(a)*d}y=h(x,z)}while(y<1.05&&++t<20);
    const w=k.pinch?.13:.035,g=v=>Math.max(-1.1,Math.min(1.1,v)),n=new THREE.Vector3(g((h(x-w,z)-h(x+w,z))/(2*w)),1,g((h(x,z-w)-h(x,z+w))/(2*w)));
    if(k.pinch){n.x*=.6;n.z*=.6;y=Math.max(y,(h(x-w,z)+h(x+w,z)+h(x,z-w)+h(x,z+w))/4)}n.normalize();
    const q=new THREE.Quaternion().setFromUnitVectors(up,n).multiply(new THREE.Quaternion().setFromAxisAngle(up,r()*6.28)),s=k.s[0]+(k.s[1]-k.s[0])*r();
    k.at.push({p:new THREE.Vector3(x,y+k.lift,z),q,s:y<1.05?0:s,t:r()*.45+(k.flat?.5:0)*0,spin:(r()-.5)*7,sway:r()*6.28})}}
  jump.length=spark.length=0;for(let i=0;i<70;i++){const a=r()*6.28,d=2.1*Math.sqrt(r()),x=Math.cos(a)*d,z=Math.sin(a)*d,y=h(x,z);jump.push({x,y:Math.max(1.2,y),z,vx:Math.cos(a)*(.2+r()*.7),vz:Math.sin(a)*(.2+r()*.7),vy:2.3+r()*2.4,t:r()*.32,s:.022+.05*r()*r()})}
  for(let i=0;i<22;i++){const a=r()*6.28,d=2.2*Math.sqrt(r()),x=Math.cos(a)*d,z=Math.sin(a)*d;spark.push({x,y:h(x,z)+.03,z,t:.12+.7*r(),s:.42+.55*r()})}
  set(0)}
 const M=new THREE.Matrix4(),P=new THREE.Vector3(),Q=new THREE.Quaternion(),S=new THREE.Vector3(),Y=new THREE.Vector3(.3,1,.2).normalize();let cur=-1;
 function set(p){if(p===cur)return;cur=p;object.visible=p>0;if(!p)return;
  for(const k of kinds){k.at.forEach((o,i)=>{const e=Math.max(0,Math.min(1,(p-o.t)/.55)),u=k.pinch?1-Math.pow(1-e,1.6):e*e,left=1-u;P.copy(o.p);if(!k.flat){P.y+=left*1.9;if(k.pinch){P.x+=Math.sin(o.sway+e*7)*.16*left;P.z+=Math.cos(o.sway+e*6)*.12*left}}
    Q.setFromAxisAngle(Y,o.spin*left).multiply(o.q);k.im.setMatrixAt(i,M.compose(P,Q,S.setScalar(e>0?o.s*(k.flat?Math.min(1,e*2):1):0)))});k.im.instanceMatrix.needsUpdate=true}
  Q.identity();jump.forEach((o,i)=>{const e=(p-o.t)*1.75,y=o.y+o.vy*e-3.6*e*e;splash.setMatrixAt(i,M.compose(P.set(o.x+o.vx*e,y,o.z+o.vz*e),Q,S.setScalar(e>0&&y>=o.y-.02&&p<1?o.s:0)))});splash.instanceMatrix.needsUpdate=true;
  spark.forEach((o,i)=>{const e=(p-o.t)/.2,k=e>0&&e<1&&p<1?Math.sin(e*Math.PI):0;star.setMatrixAt(i,M.compose(P.set(o.x,o.y,o.z),Q,S.setScalar(o.s*k)))});star.instanceMatrix.needsUpdate=true}
 return{object,build,heights,set,duration:1700,dispose(){object.removeFromParent();rt.dispose();for(const m of[splash,star]){m.geometry.dispose();m.material.dispose();m.dispose()}depth.dispose();for(const k of kinds){k.g.dispose();k.m.dispose();k.im.dispose()}}}}
