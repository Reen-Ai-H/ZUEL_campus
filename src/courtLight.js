import * as T from 'three'
import {detailMap} from './surfaces.js'

// Both shaders sample the same irradiance field, but building charts use
// UV1 while the paving is indexed in surveyed east / north metres.
export const courtNight={value:0}
const geometryLight=`
 vec3 localIrradiance=texture2D(aoMap,vAoMapUv).rgb;
 // Thin bevels can extrapolate the vertex occlusion at an MSAA edge.
 // It is a fraction of a hemisphere. Negative values are also outside pow().
 vec2 factor=clamp(courtPins,.0,1.);
 localIrradiance.b=max(localIrradiance.b,factor.x);
 localIrradiance.g*=.281+.719*factor.y;
 vec2 vestibuleOffset=courtPosition.xz-vec2(-113.46,-62.325);
 float letterWash=step(8.82,courtPosition.y)*step(8.,-vestibuleOffset.x)*step(.12,vestibuleOffset.y);
 float entryZone=1.-smoothstep(4.01,5.291,courtPosition.y);
 float porch=1.-smoothstep(9.1,14.,vestibuleOffset.y);
 float shelter=step(36.,vestibuleOffset.y);
 float circuit=mix(.033+.967*courtDimming,.711+.289*courtDimming,entryZone*porch);
 circuit=mix(circuit,courtDimming*courtDimming,max(letterWash,shelter));
 vec3 lampRGB=mix(vec3(1.,.882,.704),vec3(1.,.705,.337),letterWash);
`
const commonLight=`
 // Local interreflections and sky access are different lengths. A slab
 // in daylight still sees full direct sun if neither the tree nor
 // another surface lies between it and the sun.
 float contactVisibility=.112+.888*localIrradiance.r;
 float skyVisibility=.202+.798*pow(saturate(localIrradiance.g),1.41);
 float airVisibility=contactVisibility*skyVisibility;
 reflectedLight.indirectDiffuse*=airVisibility;
 reflectedLight.directDiffuse*=.792+.208*contactVisibility;
 #if defined(USE_ENVMAP) && defined(STANDARD)
   float opening=saturate(dot(geometryNormal,geometryViewDir));
   reflectedLight.indirectSpecular*=computeSpecularOcclusion(opening,airVisibility,material.roughness);
 #endif
 float ledEnergy=2.1*localIrradiance.b*localIrradiance.b;
 reflectedLight.directDiffuse+=lampRGB*(.568*circuit*ledEnergy)*material.diffuseColor;
`
function visibility(ground){
 const map=detailMap(ground?'court_ground_light.webp':'court_static_light.webp')
 map.flipY=false
 map.anisotropy=ground?4:1
 map.wrapS=map.wrapT=T.ClampToEdgeWrapping
 map.channel=ground?0:1
 return map
}
export function courtLighting(m){
 const compile=m.onBeforeCompile,base=m.customProgramCacheKey()
 m.aoMap=visibility(false)
 m.vertexColors=true
 m.onBeforeCompile=function(s,r){
  compile.call(this,s,r)
  s.uniforms.courtDimming=courtNight
  const link='varying vec3 courtPosition; varying vec2 courtPins;\n'
  s.vertexShader=link+s.vertexShader.replace('#include <color_vertex>',`
    #include <color_vertex>
    vColor.rgb=vec3(.231+.769*color.r);
    courtPins=color.gb;
  `).replace('#include <project_vertex>',
    'courtPosition=(modelMatrix*vec4(transformed,1.)).xyz;\n#include <project_vertex>')
  const polished=m.name==='TaiGilt'?`
     vec3 plane=inverseTransformDirection(geometryNormal,viewMatrix);
     vec3 V=inverseTransformDirection(geometryViewDir,viewMatrix);
     vec3 toLamp=normalize(vec3(-126.577,23.955,-59.866)-courtPosition);
     vec3 H=normalize(V+toLamp);
     float spec=pow(saturate(dot(H,plane)),14.);
     reflectedLight.directSpecular+=circuit*lampRGB*ledEnergy*material.specularColor*metalnessFactor*(.379+.531*spec);
   `:''
  s.fragmentShader=link+'uniform float courtDimming;\n'+s.fragmentShader.replace(
    '#include <aomap_fragment>',geometryLight+commonLight+polished)
 }
 m.customProgramCacheKey=()=>base+'-court-static-r3'+(m.name==='TaiGilt'?'gilt':'')
}
export function squareLighting(s){
 s.uniforms.courtDimming=courtNight
 s.uniforms.squareMap={value:visibility(true)}
 s.fragmentShader='uniform sampler2D squareMap; uniform float courtDimming;\n'+s.fragmentShader
  .replace('#include <aomap_fragment>',`
    vec3 localIrradiance=texture2D(squareMap,siteUV).rgb;
    float entryLight=(1.-smoothstep(-63.,-57.5,en.x))*(1.-smoothstep(3.7,6.9,abs(en.y+44.46)));
    float circuit=mix(courtDimming*courtDimming,.711+.289*courtDimming,entryLight);
    vec3 lampRGB=vec3(1.,.856,.686);
    `+commonLight)
}

// The paved square, side streets and forest floor are separate survey meshes.
// Use one continuous field across their different materials. In particular,
// the cool asphalt may be a few centimetres above the adjacent stone.
let forest
export function edgeIrradiance(s,kind='ground'){
 if(!forest){
  forest=detailMap('woodlot_light.webp')
  forest.flipY=false
  forest.anisotropy=3
  forest.wrapS=forest.wrapT=T.ClampToEdgeWrapping
 }
 s.uniforms.courtDimming=courtNight
 s.uniforms.understorey={value:forest}
 const coords='varying vec3 edgeField;\n'
 s.vertexShader=coords+s.vertexShader.replace('#include <project_vertex>',`
   edgeField=(modelMatrix*vec4(transformed,1.)).xyz;
   #include <project_vertex>`)
 const lift=kind==='ground'?'0.':kind==='vegetation'?'smoothstep(-.15,.562,edgeField.y)':'smoothstep(-.091,.21,edgeField.y)'
 const bias=kind==='ground'?'1.':kind==='vegetation'?'.686':'.472'
 const leaf=kind==='vegetation'?'(.631+.242*heightFactor)':'(1.-heightFactor)'
 s.fragmentShader=coords+'uniform sampler2D understorey; uniform float courtDimming;\n'+s.fragmentShader.replace('#include <aomap_fragment>',`
   #include <aomap_fragment>
   vec2 edgeMetres=edgeField.zx+vec2(76.5,175.);
   vec2 strip=vec2(80.,92.);
   vec2 inset=min(edgeMetres,strip-edgeMetres);
   if(min(inset.x,inset.y)>.0){
    float fade=smoothstep(0.,5.973,min(inset.x,inset.y));
    vec3 field=texture2D(understorey,edgeMetres/strip).rgb;
    float heightFactor=${lift};
    float occlusion=mix(1.,(.198+.802*field.r)*(.229+.771*pow(field.g,1.435)),${bias}*fade*(1.-.838*heightFactor));
    reflectedLight.indirectDiffuse*=occlusion;
    reflectedLight.directDiffuse*=.843+.157*occlusion;
    #if defined(USE_ENVMAP) && defined(STANDARD)
     reflectedLight.indirectSpecular*=computeSpecularOcclusion(saturate(dot(geometryNormal,geometryViewDir)),occlusion,material.roughness);
    #endif
    float footprint=1.201*field.b*field.b*courtDimming*courtDimming*fade;
    reflectedLight.directDiffuse+=material.diffuseColor*vec3(1.,.855,.671)*footprint*${leaf};
   }
 `)
}
export function approachLighting(m){
 const fn=m.onBeforeCompile,base=m.customProgramCacheKey()
 m.onBeforeCompile=function(s,r){
  fn.call(this,s,r)
  edgeIrradiance(s)
 }
 m.customProgramCacheKey=()=>base+'-ground-field-r1'
 return m
}
