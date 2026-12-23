// Photographic look for the bowl: window light with soft contact shadows, studio reflections, glazed ceramic, oiled wood.
//
//   import {photoLook,dressBowl} from './rendu/rendu.js';
//   const look=photoLook(R,S,{lite}); // once, before anything is rendered: sets tone mapping, shadows, reflections and lights of the scene
//   look.tick(dt);             // every frame, dt in seconds not capped: lowers the resolution if the device is slow
//   dressBowl(bowl);           // on the loaded models/bol.json scene
import * as THREE from 'three';

// Shadows that widen with distance, like behind a real window (percentage-closer soft shadows, orthographic lights).
// light.shadow.radius = penumbra width in map units per unit of depth. The noise turns into grain that the antialiasing smooths.
function softShadows(lite){
 const B=lite?7:12,N=lite?12:24,chunk=THREE.ShaderChunk;if(chunk.shadowmap_pars_fragment.includes('bolSoft'))return;
 let s=chunk.shadowmap_pars_fragment;const a=s.indexOf('#elif defined( SHADOWMAP_TYPE_PCF_SOFT )'),b=s.indexOf('#elif defined( SHADOWMAP_TYPE_VSM )',a);
 s=s.slice(0,a)+`#elif defined( SHADOWMAP_TYPE_PCF_SOFT )
   shadow = bolSoft( shadowMap, shadowMapSize, shadowRadius, shadowCoord.xyz );
  `+s.slice(b);
 const at=s.indexOf('float getShadow(');
 s=s.slice(0,at)+`
 vec2 bolDisk(int i,int n,float a){float r=sqrt((float(i)+.5)/float(n)),t=float(i)*2.399963+a;return r*vec2(cos(t),sin(t));}
 float bolSoft(sampler2D map,vec2 size,float wide,vec3 c){
  float a=6.28318*fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))),px=1./size.x,reach=clamp(wide*.075,px*2.,.09),sum=0.,n=0.;
  for(int i=0;i<${B};i++){vec2 o=bolDisk(i,${B},a)*reach;float d=unpackRGBAToDepth(texture2D(map,c.xy+o));if(d<c.z-length(o)*.12){sum+=d;n+=1.;}}
  if(n<.5)return 1.;
  float w=clamp((c.z-sum/n)*wide,px*1.2,.09),lit=0.;
  for(int i=0;i<${N};i++){vec2 o=bolDisk(i,${N},a+1.)*w;lit+=step(c.z-length(o)*.12,unpackRGBAToDepth(texture2D(map,c.xy+o)));}
  return lit/${N}.;}
 `+s.slice(at);
 chunk.shadowmap_pars_fragment=s}

// Film curve that keeps vivid colours vivid (Khronos PBR Neutral) instead of greying them, plus a touch of vibrance: dull colours gain more than strong ones
function freshColours(){const c=THREE.ShaderChunk,a='vec3 CustomToneMapping( vec3 color ) { return color; }';if(!c.tonemapping_pars_fragment.includes(a))return;
 c.tonemapping_pars_fragment=c.tonemapping_pars_fragment.replace(a,`vec3 CustomToneMapping( vec3 color ) {
  color*=toneMappingExposure;float hi=max(color.r,max(color.g,color.b)),lo=min(color.r,min(color.g,color.b)),l=dot(color,vec3(.25,.62,.13));
  color=max(vec3(0.),mix(vec3(l),color,1.+.20*(1.-(hi-lo)/max(hi,1e-4))));
  float x=min(color.r,min(color.g,color.b)),o=x<.08?x-6.25*x*x:.04;color-=o;float peak=max(color.r,max(color.g,color.b));if(peak>.76){float d=.24,n=1.-d*d/(peak+d-.76);color*=n/peak;color=mix(color,vec3(n),1.-1./(.15*(peak-n)+1.));}
  color=pow(clamp(color,0.,1.),vec3(.4545));color=mix(color,color*color*(3.-2.*color),.45);return pow(color,vec3(2.2));}`)}

// what the glaze and the wet food reflect: a dim warm room, a tall window with its bars, a white card on the other side
function studio(R){const s=new THREE.Scene(),add=(w,h,x,y,z,c,k)=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({color:new THREE.Color(c).multiplyScalar(k),side:THREE.DoubleSide}));m.position.set(x,y,z);m.lookAt(0,0,0);s.add(m)};
 s.add(new THREE.Mesh(new THREE.SphereGeometry(30,32,16),new THREE.ShaderMaterial({side:THREE.BackSide,vertexShader:'varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec3 p;void main(){vec3 c=mix(vec3(.12,.10,.07),vec3(.42,.42,.40),smoothstep(-.3,.9,p.y));gl_FragColor=vec4(c,1.);}'})));
 for(const i of[0,1,2])for(const j of[0,1])add(2.5,3.1,-11+i*1.6,5.4+j*3.4,-9+i*2.7-3.5*i*.0,0xf3f6ff,10);
 add(9,6,11,6,5,0xfff6ea,3.2);for(const[x,y,z]of[[5,11,-7],[-3,13,3],[8,9,-2],[-9,8,5],[1,12,8]])add(.8,.8,x,y,z,0xffffff,42); // small lamps: crisp sparks on wet food
 add(10,5,0,13,2,0xffffff,1.1);
 const pm=new THREE.PMREMGenerator(R),t=pm.fromScene(s,.012).texture;pm.dispose();return t}

export function photoLook(R,S,{lite=false}={}){
 softShadows(lite);R.shadowMap.enabled=true;R.shadowMap.type=THREE.PCFSoftShadowMap;freshColours();R.toneMapping=THREE.CustomToneMapping;R.toneMappingExposure=1.24;
 S.environment=studio(R);
 for(const o of[...S.children])if(o.isLight){S.remove(o);o.dispose?.()}
 const light=(c,i,x,y,z,tan,size)=>{const l=new THREE.DirectionalLight(c,i),near=5,far=26,half=6.6;l.position.set(x,y,z).setLength(15);l.castShadow=true;l.shadow.mapSize.set(size,size);Object.assign(l.shadow.camera,{left:-half,right:half,top:half,bottom:-half,near,far});l.shadow.radius=(far-near)*tan/(half*2);l.shadow.bias=-.0012;l.shadow.normalBias=.012;S.add(l);return l};
 const key=light(0xfff1da,3.9,-7,8.5,-5,.11,lite?1024:3072);   // window, behind left: long soft shadows, shine on wet surfaces
 const sky=light(0xffffff,1.75,2.5,12,5,.55,lite?512:1024);       // very wide light from above: darkens the gaps between pieces
 // called every frame with its length in seconds: a slow device gets fewer pixels instead of a jerky image
 // (an iPhone in low power mode draws 30 pictures a second whatever the load: 33 ms is not a slow device)
 let n=0,t=0;return{key,sky,relight(){S.environment=studio(R)},tick(dt){if(document.hidden||dt>.4)return;t+=dt;if(++n<14)return;const slow=t/n>.03,r=R.getPixelRatio();n=t=0;if(slow&&r>.8)R.setPixelRatio(Math.max(.8,r*.8));else if(slow&&sky)sky.castShadow=false}}}

const GL=`float dh(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float dn(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(dh(i),dh(i+vec3(1,0,0)),f.x),mix(dh(i+vec3(0,1,0)),dh(i+vec3(1,1,0)),f.x),f.y),mix(mix(dh(i+vec3(0,0,1)),dh(i+vec3(1,0,1)),f.x),mix(dh(i+vec3(0,1,1)),dh(i+vec3(1,1,1)),f.x),f.y),f.z);}
float df(vec3 p){return dn(p)*.55+dn(p*2.1+7.)*.3+dn(p*4.3+3.)*.15;}
`;
function paint(m,color,rough,bump){m.onBeforeCompile=s=>{s.vertexShader='varying vec3 vO;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vO=position;');
  s.fragmentShader='varying vec3 vO;\n'+GL+s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n'+color).replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\n'+rough)
   .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
 {float h=${bump};vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition),r1=cross(sy,normal),r2=cross(normal,sx);float det=dot(sx,r1);vec3 g=sign(det)*(dFdx(h)*r1+dFdy(h)*r2);normal=normalize(abs(det)*normal-g);}`)};m.customProgramCacheKey=()=>'dress'+color.length+rough+bump;return m}
export function dressBowl(root){root.traverse(o=>{if(!o.isMesh)return;const n=o.material.name;o.castShadow=o.receiveShadow=true;
  if(n==='wood'){// olive-wood board: long grain, darker veins, end of the boards visible, oiled
   o.material=paint(new THREE.MeshPhysicalMaterial({color:0xffffff,roughness:.5,clearcoat:.12,clearcoatRoughness:.4,envMapIntensity:.8}),`
 {vec3 q=vO*vec3(.55,1.,3.2);float warp=df(vec3(vO.x*.22,1.,vO.z*.8)),ring=.5+.5*sin((vO.z*2.2+warp*6.)*5.),fib=dn(vec3(vO.x*3.,vO.y*8.,vO.z*70.)),big=df(vO*vec3(.35,1.,1.1)+9.);
 vec3 a=vec3(.36,.175,.070),b=vec3(.150,.060,.022),c=vec3(.46,.255,.115);vec3 w=mix(a,b,smoothstep(.3,1.,ring)*.5*(.5+.5*df(vO*vec3(.5,1.,2.))));w=mix(w,c,smoothstep(.45,.85,big)*.6);w*=vec3(.66,.56,.50)*(.70+.42*fib);diffuseColor.rgb=w;}`,'roughnessFactor=.42+.3*dn(vec3(vO.x*3.,1.,vO.z*70.));','.0035*dn(vec3(vO.x*3.,vO.y*8.,vO.z*70.))')}
  else{// hand-made glaze: slightly uneven, iron specks on the green side, thinner on the rim where the clay shows
   const green=n==='sage';
   o.material=paint(new THREE.MeshPhysicalMaterial({color:0xffffff,roughness:.42,clearcoat:green?.75:.85,clearcoatRoughness:green?.12:.08,envMapIntensity:green?.85:.6,side:THREE.DoubleSide}),`
 {float c=df(vO*1.6),r=smoothstep(2.17,2.285,vO.y)*(.55+.45*df(vO*9.)),sp=smoothstep(.80,.86,dn(vO*23.))*smoothstep(.35,.7,dn(vO*5.));
 vec3 g=${green?'mix(vec3(.105,.165,.055),vec3(.165,.235,.088),c)':'mix(vec3(.004,.0042,.005),vec3(.012,.0115,.012),c)'};
 g=mix(g,${green?'vec3(.30,.20,.10)':'vec3(.075,.040,.022)'},r*.8);${green?'g=mix(g,vec3(.06,.045,.03),sp*.7);':'g+=sp*.05*vec3(1.,.8,.6);'}diffuseColor.rgb=g;}`,'roughnessFactor=.34+.2*df(vO*3.);','.010*df(vO*2.2)')}})}
