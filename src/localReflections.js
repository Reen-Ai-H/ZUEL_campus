import * as T from 'three'
import {detailMap} from './surfaces.js'

// Three sun states in a single linear-light, octahedral, GGX convolution
// atlas. The large diffuse field remains independent of these short-range
// glossy rays. Regenerate with gather_light.mjs and probe_filter.py.
const minute={value:1086}
let map
const kernel=`
 uniform sampler2D localGloss;
 uniform float sunMinute;
 vec2 octFold(vec3 d){
   vec2 uv=d.xy/max(1.e-7,dot(vec3(1.),abs(d)));
   if(d.z<0.)uv=(1.-abs(uv.yx))*mix(vec2(-1.),vec2(1.),greaterThanEqual(uv,vec2(.0)));
   return (uv*.5+.5)*(.984375)+.0078125;
 }
 vec3 readProbe(vec2 uv){
   vec3 code=textureLod(localGloss,uv,0.).rgb;
   return max(vec3(0.),exp2(code*6.83)-1.)*.11111111;
 }
 vec3 localLobe(float index,vec3 r,float gloss){
   float stage=sunMinute<1086.?0.:1.;
   float change=stage<.5?smoothstep(988.,1086.,sunMinute):smoothstep(1086.,1149.,sunMinute);
   float a=gloss<.148?(gloss-.067)/.081:gloss<.256?1.+(gloss-.148)/.108:
    gloss<.394?2.+(gloss-.256)/.138:3.+(gloss-.394)/.228;
   a=clamp(a,0.,3.999999);
   vec2 uv=(vec2(floor(a)*3.+stage,index)+octFold(r))/vec2(15.,7.);
   vec2 dt=vec2(1./15.,0.),dl=vec2(.2,0.);
   return mix(mix(readProbe(uv),readProbe(uv+dt),change),
     mix(readProbe(uv+dl),readProbe(uv+dl+dt),change),fract(a));
 }
 // Parallax correction intersects the reflected ray with the room,
 // canopy or facade envelope. Offset is in surveyed world metres.
 vec3 parallaxRay(vec3 p,vec3 d,vec3 at,vec3 floorPt,vec3 ceilingPt){
   vec3 o=clamp(p,floorPt+.024,ceilingPt-.024);
   vec3 v=mix(floorPt,ceilingPt,greaterThan(d,vec3(.0)))-o;
   vec3 dist=abs(v)/max(abs(d),vec3(.0001));
   float k=min(min(dist.x,dist.y),dist.z);
   return o+k*d-at;
 }
 vec3 squareProbe(vec3 p,vec3 r,float gloss){
   vec3 lo=vec3(-135.,-.02,-60.07),hi=vec3(-92.,27.,-5.);
   vec3 nearHall=parallaxRay(p,r,vec3(-113.39,1.74,-39.13),lo,hi);
   vec3 plaza=parallaxRay(p,r,vec3(-113.66,2.18,-24.04),lo,hi);
   float a=smoothstep(25.,43.,-p.z);
   vec3 colour=vec3(0.);
   if(a>.997)colour=localLobe(2.,nearHall,gloss);
   else if(a<.003)colour=localLobe(0.,plaza,gloss);
   else colour=mix(localLobe(0.,plaza,gloss),localLobe(2.,nearHall,gloss),a);
   float canopy=1.-smoothstep(3.5,6.6,length((p.xz-vec2(-122.66,-16.48))*vec2(.789,1.22)));
   if(canopy>.002){
    vec3 q=parallaxRay(p,r,vec3(-122.66,1.19,-16.48),vec3(-131.,-.01,-19.81),vec3(-116.,3.06,-13.51));
    colour=mix(colour,localLobe(1.,q,gloss),canopy);
   }
   return colour;
 }
 vec3 avenueProbe(vec3 p,vec3 r,float gloss){
   vec3 lo=vec3(-43.,-.028,-8.08),hi=vec3(44.,23.,8.08);
   vec3 mid=parallaxRay(p,r,vec3(-.112,2.01,.211),lo,hi);
   bool south=p.x<0.;
   vec3 origin=south?vec3(-17.93,1.87,-.14):vec3(16.61,1.826,.105);
   vec3 end=parallaxRay(p,r,origin,lo,hi);
   float a=smoothstep(4.,15.41,abs(p.x));
   vec3 colour=vec3(0.);
   if(a>.997)colour=localLobe(south?3.:5.,end,gloss);
   else if(a<.003)colour=localLobe(4.,mid,gloss);
   else colour=mix(localLobe(4.,mid,gloss),localLobe(south?3.:5.,end,gloss),a);
   return colour;
 }
 vec3 underAwning(vec3 p,vec3 r,float gloss){
   vec3 centre=vec3(-17.85,1.284,-3.336);
   vec3 q=parallaxRay(p,r,centre,vec3(-19.185,.891,-3.844),vec3(-16.516,2.128,-2.621));
   // The long sides of the counter are open. Past the steel frame the
   // incoming light belongs to the storefront across the street.
   float openAir=smoothstep(.24,.846,abs(r.z))*(1.-smoothstep(.089,.769,r.y));
   return localLobe(6.,mix(normalize(q),r,openAir*.548),gloss);
 }
`
export function probeTime(t){minute.value=t}
export function glossField(s){
 if(s.uniforms.localGloss)return
 if(!map){
   const t=detailMap('nanhu_indirect.webp')
   t.flipY=false;t.generateMipmaps=false;t.anisotropy=1
   t.minFilter=t.magFilter=T.LinearFilter
   t.wrapS=t.wrapT=T.ClampToEdgeWrapping
   map={value:t}
 }
 s.uniforms.localGloss=map
 s.uniforms.sunMinute=minute
 s.fragmentShader=kernel+s.fragmentShader
}
const fallback='return envMapColor.rgb * envMapIntensity;'
const full=T.ShaderChunk.envmap_physical_pars_fragment
if(!full.includes(fallback))throw Error('Three.js 的环境反射代码有变化，请核对局部反射计算')
export function preciseGloss(s,kind){
 glossField(s)
 const block=kind==='cart'?`
   float kitchen=1.-smoothstep(.884,1.33,length((p.xz-vec2(-17.85,-3.336))*vec2(.712,1.291)));
   if(kitchen>.996)radiant=underAwning(p,reflectVec,roughness);
   else{
    radiant=avenueProbe(p,reflectVec,roughness);
    if(kitchen>.004)radiant=mix(radiant,underAwning(p,reflectVec,roughness),kitchen);
   }
   amount*=1.-smoothstep(27.,43.,abs(p.x));
   amount*=1.-smoothstep(6.,9.,abs(p.z));
 `:kind==='avenue'?`
   if(abs(p.z)>10.44||abs(p.x)>46.)return neutral;
   radiant=avenueProbe(p,reflectVec,roughness);
   amount*=1.-smoothstep(7.37,10.44,abs(p.z));
 `:`
   if(abs(p.x+113.)>27.||abs(p.z+34.)>35.)return neutral;
   radiant=squareProbe(p,reflectVec,roughness);
   amount*=1.-smoothstep(21.,27.,abs(p.x+113.));
   amount*=1.-smoothstep(29.,35.,abs(p.z+34.));
 `
 const patch=`
   vec3 neutral=envMapColor.rgb*envMapIntensity;
   if(roughness>.756)return neutral;
   vec3 p=cameraPosition-vViewPosition*mat3(viewMatrix);
   float amount=1.-smoothstep(.436,.756,roughness);
   vec3 radiant=neutral;
   ${block}
   return mix(neutral,radiant*${kind==='cart'?'.877':'.928'},amount*.893);
 `
 s.fragmentShader=s.fragmentShader.replace('#include <envmap_physical_pars_fragment>',full.replace(fallback,patch))
}
