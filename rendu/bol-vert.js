// The bowl the restaurant serves its salads in: sage-green glaze, darker outside, thin beige line where the clay shows on the rim.
//
//   import {greenBowl} from './rendu/bol-vert.js';
//   dressBowl(bowl);greenBowl(bowl);   // on the loaded models/bol.json scene; dressBowl still paints the wooden board
//
// The shape is unchanged, so every simulated food keeps landing in the right place.
import * as THREE from 'three';

const NOISE=`float wh(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float wn(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(wh(i),wh(i+vec3(1,0,0)),f.x),mix(wh(i+vec3(0,1,0)),wh(i+vec3(1,1,0)),f.x),f.y),mix(mix(wh(i+vec3(0,0,1)),wh(i+vec3(1,0,1)),f.x),mix(wh(i+vec3(0,1,1)),wh(i+vec3(1,1,1)),f.x),f.y),f.z);}
`;
export function greenBowl(root){
 const m=new THREE.MeshPhysicalMaterial({color:0xffffff,roughness:.4,clearcoat:.75,clearcoatRoughness:.07,envMapIntensity:.75,side:THREE.DoubleSide});
 m.onBeforeCompile=s=>{
  s.vertexShader='varying vec3 vB;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vB=position;');
  s.fragmentShader='varying vec3 vB;vec3 wGlow;\n'+NOISE+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
 {float r=length(vB.xz),y=vB.y,n=wn(vB*1.4)*.6+wn(vB*4.)*.4;
  float inside=smoothstep(3.5,3.3,r)*smoothstep(.42,.5,y);
  float rings=.5+.5*sin(y*26.+wn(vB*vec3(1.5,3.,1.5))*3.);                  // faint marks of the potter's wheel, outside only
  vec3 g=mix(mix(vec3(.082,.125,.072),vec3(.110,.160,.095),n)*(.93+.07*rings),mix(vec3(.150,.235,.115),vec3(.195,.290,.150),n),inside);
  float sp=smoothstep(.83,.88,wn(vB*24.))*smoothstep(.4,.7,wn(vB*5.));g=mix(g,vec3(.07,.06,.035),sp*.45);
  float edge=2.225+.02*wn(vB*vec3(5.,1.,5.)),line=smoothstep(edge-fwidth(y)-.012,edge+fwidth(y)+.012,y);
  diffuseColor.rgb=mix(g,mix(vec3(.40,.31,.17),vec3(.50,.41,.25),wn(vB*8.)),line*.9);wGlow=g*(1.-line)*mix(.22,.10,inside);}`)
   .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n totalEmissiveRadiance+=wGlow;')};   // light bouncing around: the shaded side never goes black
 m.customProgramCacheKey=()=>'bol-vert';
 root.traverse(o=>{if(o.isMesh&&!o.name.startsWith('Cylinder')){o.material=m;o.castShadow=o.receiveShadow=true}});
 return root}
