import * as T from 'three'
import {preciseGloss} from '../localReflections.js'
import { detailMap } from '../surfaces.js'

// The complete market shares this field, including moving characters, steel
// counters, tyres and street paving. City lights must not change with the six
// nearest point-light IDs. Only their specular highlights use those slots.
const uniforms = new WeakMap()
const header=`
uniform sampler2D shopFlux;
uniform sampler2D shopDirection;
uniform float stallLight;
vec2 fluxUV(vec2 p,float layer){
  vec2 id=vec2(mod(layer,8.),floor(layer*.125));
  return (id+p)/vec2(8.,4.);
}
vec3 marketIrradiance(vec3 p,vec3 n){
  vec3 local=(p-vec3(-63.8,-.134,-55.98))/vec3(.4,.334,.36);
  vec3 d=min(local,vec3(319.,31.,239.)-local);
  if(min(d.x,min(d.y,d.z))<0.)return vec3(0.);
  // Height interpolation between bilinearly filtered horizontal slices.
  float h=floor(local.y);
  vec2 q=(local.xz+.5)/vec2(320.,240.);
  vec2 uv0=fluxUV(q,h),uv1=fluxUV(q,min(31.,h+1.));
  vec3 f=mix(texture2D(shopFlux,uv0).rgb,texture2D(shopFlux,uv1).rgb,fract(local.y));
  vec3 l=mix(texture2D(shopDirection,uv0).rgb,texture2D(shopDirection,uv1).rgb,fract(local.y))*2.-1.;
  float end=smoothstep(.12,8.,d.x)*smoothstep(.02,4.,d.z)*(1.-smoothstep(27.,31.,local.y));
  float scatter=.387+.718*max(0.,dot(n,l));
  return f*f*(12.*end*scatter*(.426+stallLight*1.124));
}
`
const response=`
 #if defined( RE_IndirectDiffuse )
   vec3 lampP=cameraPosition-vViewPosition*mat3(viewMatrix);
   vec3 lampN=normalize(geometryNormal*mat3(viewMatrix));
   irradiance+=marketIrradiance(lampP+lampN*.076,lampN);
 #endif
 #include <lights_fragment_end>
`
export function spill(){
 const dim={value:0}
 const map=name=>{
  const t=detailMap(name)
  t.flipY=false;t.minFilter=t.magFilter=T.LinearFilter
  t.generateMipmaps=false;t.anisotropy=1
  t.wrapS=t.wrapT=T.ClampToEdgeWrapping
  return {value:t}
 }
 const field={shopFlux:map('xy_spill.webp'),shopDirection:map('xy_lobe.webp'),stallLight:dim}
 function install(m){
  if(!m||uniforms.has(m)||!(m.isMeshStandardMaterial||m.isMeshLambertMaterial||m.isMeshPhongMaterial))return
  const old=m.onBeforeCompile,cache=m.customProgramCacheKey()
  const layer=m.userData.localGloss||(
    /^(南湖 · 烤漆|油膜 · |手作冷面 · |烤冷面原料 · |摊车 · 玻璃)/.test(m.name)?'cart':
    /^(西苑 · 店用品|XY(?:Steel|Iron|Tin|Copper)$)/.test(m.name)?'avenue':
    /^(Tai(?:Inox|Rail|Gilt|Frame|Brass|Guard|Glint|Zinc|BackPan)|Rim(?:Pole|Rivet|Drain|Frost)|PCSheet|PCLite|Canopy|PitIron|CoverCast)/.test(m.name)?'court':null)
  uniforms.set(m,field)
  m.onBeforeCompile=function(s,r){
   old.call(this,s,r)
   if(layer&&m.isMeshStandardMaterial)preciseGloss(s,layer)
   if(!s.fragmentShader.includes('#include <lights_fragment_end>'))return
   Object.assign(s.uniforms,field)
   s.fragmentShader=header+s.fragmentShader.replace('#include <lights_fragment_end>',response)
  }
  m.customProgramCacheKey=()=>cache+'-xiyuan-diffuse-2'+(layer||'')
  m.needsUpdate=true
 }
 function receive(node){
  node.traverse(o=>{
   if(Array.isArray(o.material))o.material.forEach(install)
   else if(o.material)install(o.material)
  })
 }
 return {dim,receive,install}
}
