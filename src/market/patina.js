import * as T from 'three'
import {detailMap,surface} from '../surfaces.js'
import palette from './pigments.json' with {type:'json'}
const finishes={
 XYPaver:['concrete_tiles',.611,2.041],XYLane:['xy_asphalt',.677,1.24],XYStucco:['xy_plaster',.657,1.264],
 XYWash:['xy_plaster',.669,1.258],XYCorridor:['xy_plaster',.485,1.194],XYRafter:['drawn_steel',.32,1.21],
 XYGlazeTile:['ceramic_20x10',.52,1.37],XYPath:['bush_granite',.756,1.18],
 XYBrine:['xy_plaster',.747,1.12],XYCoat:['xy_plaster',.566,1.237],XYSillGrey:['xy_plaster',.554,1.16],
 XYFibre:['xy_twill',.73,1.19],XYMend:['xy_plaster',.622,1.16],XYDust:['bush_granite',.715,1.19],
 XYCrock:['xy_paint',.136,1.626],XYLid:['xy_paint',.151,1.451],XYSoup:['xy_paint',.103,1.46],
 XYCeladon:['xy_paint',.092,1.24],XYSeat:['xy_twill',.373,1.047],
 XYChalk:['xy_strip',.749,1.13],XYBrick:['xy_strip',.827,1.17],XYPebble:['xy_strip',.76,1.083],
 XYLinen:['xy_mosaic',.713,1.17],XYScreen:['xy_mosaic',.744,1.195],
 XYKitchen:['ceramic_20x10',.59,1.11],XYSplash:['xy_mosaic',.74,1.16],
 XYGround:['xy_floor',.64,1.24],XYMat:['xy_twill',.621,1.27],
 XYWalnut:['oak_veneer_01',.39,2.73],XYOak:['oak_veneer_01',.49,2.18],
 XYStep:['bush_granite',.714,1.42],XYSkirting:['bush_granite',.52,1.24],
 XYBasalt:['bush_granite',.751,1.42],XYBed:['xy_plaster',1.51,1.17],
 XYChert:['bush_granite',.811,1.48],XYDrain:['drawn_steel',.621,1.137],
 XYCement:['bush_granite',.57,1.18],XYLap:['honed_lime',.44,1.18],
}
const plain=/^XY(?:Room|Neutral|Warm|Dim|Grout|Mortar|Lime|Spall|Putty)$/
const metal=/^XY(?:Rail|Eave|WhiteTin|Cast|Iron|Alu|Oxide|Steel|Silver|Copper|Gold|Frame|Tin|Veranda|Grille|RailBlue|DrainGrey|Teal|Wine)$/
const soft=/^XY(?:Vermilion|Indigo|Canvas|Sage|Blind|Curtain|Rose|Paper)$/
const tile=/^XY(?:Chalk|Brick|Pebble|Linen|Screen)$/
const glass=/^XY(?:Tint|Show|Window)$/
const glow={
 XYBulb:[0xffcb84,.014,3.591],XYStreet:[0xffebcf,.091,3.124],
 XYCool:[0xfff8e3,1.8,1.431],XYFlame:[0xffd08d,1.158,2.046],
 XYLitIvory:[0xfff4d2,.198,1.718],XYLitHoney:[0xffc367,.122,1.362]
}
const age=`
 uniform sampler2D xyWeather;
 uniform float xyKind;
 varying vec3 wallSpace;
`
const wear=`
 vec3 localPt=wallSpace;
 vec2 wall=vec2(localPt.x+.719*localPt.z,localPt.y);
 vec3 film=texture2D(xyWeather,wall*vec2(.153,.126)).rgb;
 vec3 grain=texture2D(xyWeather,(wall+vec2(.71,1.3))*vec2(.313,.271)).rgb;
 vec3 wipe=texture2D(xyWeather,localPt.xz*.167+wall*.233).rgb;
 float soot=smoothstep(.453,.833,film.g)*(.38+.63*smoothstep(.254,.732,grain.r));
 float vertical=mod(localPt.y-3.938,3.113);
 // Tide marks follow porous vertical faces. On a walk the film is a
 // two-dimensional pattern, otherwise the wall grime stretches into stripes.
 vec3 xySlope=cross(dFdx(localPt),dFdy(localPt));
 float deck=smoothstep(.65,.958,abs(xySlope.y)/max(1.e-13,length(xySlope)))*(1.-smoothstep(.125,.327,localPt.y));
 float low=(1.-smoothstep(.01,.19+.361*film.r,localPt.y))*(1.-deck);
 float runoff=soot*smoothstep(.181,.671,vertical)*(1.-smoothstep(.82,.996,vertical));
 float grime=low*(.179+.132*grain.b+.181*film.r)+.041*soot;
 float pitting=smoothstep(.552,.803,grain.b)*smoothstep(.42,.753,wipe.g);
 if(xyKind<.5){
   // Tile and render darken at the sill underside. Mineral accumulation
   // follows the surface, unlike screen-space grain.
   float top=1.-smoothstep(.0,.393,3.113-vertical);
   float erosion=.195*runoff+.159*soot*top+.04*top;
   float under=smoothstep(3.472,3.732,localPt.y)*(1.-smoothstep(3.748,4.138,localPt.y));
   grime+=erosion+under*.149+.046*pitting;
   diffuseColor.rgb*=.925+.093*film.r+.049*grain.r;
 }else if(xyKind<1.5){
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.199,.097,.047),.31*pitting+.091*soot);
   grime+=.018*film.b;
 }else if(xyKind<2.5){
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.39,.36,.276),.066*(.29+film.b)+.114*pitting);
   grime+=.064*grain.g;
 }else{
   grime+=.066*wipe.b+.083*soot;
   diffuseColor.rgb*=.913+.127*grain.r;
 }
 grime=mix(grime,.049+.099*wipe.r+.091*smoothstep(.533,.838,wipe.g),deck);
 diffuseColor.rgb*=1.-min(vec3(.691),grime*vec3(.834,.971,1.09));
`
// The volume in spill.js supplies the colour of the incoming light. This
// second UV set stores *visibility*, not illumination or a baked time of day.
// Red = local contact, green = opening to the sky and courtyard, blue =
// fraction of the four overhead fluorescent panels visible at this point.
const occlusion=`
 #ifdef USE_AOMAP
   vec3 xyOpen=texture2D(aoMap,vAoMapUv).rgb;
   float proximity=mix(.147,1.,xyOpen.r);
   float skylight=mix(.543,1.,xyOpen.g);
   float interior=mix(.387,1.,xyOpen.b);
   float ambientOcclusion=proximity*skylight*interior;
   reflectedLight.indirectDiffuse*=ambientOcclusion;
   reflectedLight.directDiffuse*=mix(.81,1.,proximity);
   #if defined(USE_ENVMAP) && defined(STANDARD)
     float angle=saturate(dot(geometryNormal,geometryViewDir));
     reflectedLight.indirectSpecular*=computeSpecularOcclusion(angle,ambientOcclusion,material.roughness);
   #endif
 #endif
`
// Also used by tools/market_palette.mjs, so the packer cannot accidentally
// join different wall treatments when an artist changes the recipe.
export function treatment(name){
 let recipe=finishes[name]
 if(!recipe){
  recipe=tile.test(name)||plain.test(name)?['xy_plaster',.534,1.263]:metal.test(name)?['drawn_steel',.364,1.18]:soft.test(name)?['xy_twill',.526,1.17]:['xy_paint',.399,1.12]
 }
 const kind=plain.test(name)||tile.test(name)?0:metal.test(name)?1:soft.test(name)?2:3
 return {recipe,kind,order:/^XY(Chalk|Brick|Screen|Linen|Pebble|Mortar|Lap|Kitchen|Lime)$/.test(name)?-116:0}
}
export function finishMaterial(m,emitters,baked=true,back=false){
 const ink=palette[m.name],name=ink?.entries[0].name||m.name
 if(glow[name]){
  const [hue,day,night]=glow[name]
  m.emissive.setHex(hue)
  emitters.push({m,day,night})
  return
 }
 if(soft.test(name)||/^XY(Leaf|Seed|Litter)/.test(name)){m.side=T.DoubleSide;m.forceSinglePass=true}
 const {recipe,kind,order}=treatment(name)
 if(kind===1)m.userData.localGloss='avenue'
 m.userData.xiyuanOrder=order
 Object.assign(m,surface(recipe[0],recipe[1]))
 m.color.multiplyScalar(recipe[2]);m.roughness=Math.min(1.21,m.roughness*1.364)
 m.envMapIntensity=metal.test(name)?1.64:.967
 let tones
 if(ink){
  // Green carries the palette index. Red holds the original scalar AO.
  // Keep colour separate until after dust/oxide, matching the individual
  // physical materials including near-black paint and polished steel.
  m.color.setRGB(1,1,1);m.roughness=1;m.metalness=1
  tones=new Float32Array(64*4)
  ink.entries.forEach(({rgb,rough,metal},i)=>{
   tones.set([...rgb,rough],i*8)
   tones[i*8+4]=metal
  })
 }
 if(baked){
  const ao=detailMap(back?'xy_ambient_return.webp':'xy_ambient.webp')
  ao.flipY=false;ao.channel=1;ao.anisotropy=1
  ao.wrapS=ao.wrapT=T.ClampToEdgeWrapping
  m.aoMap=ao
  m.vertexColors=true
 }
 const weather=detailMap('runoff_mask.webp')
 m.onBeforeCompile=s=>{
  Object.assign(s.uniforms,{xyWeather:{value:weather},xyKind:{value:kind}})
  s.vertexShader='varying vec3 wallSpace;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nwallSpace=(modelMatrix*vec4(position,1.)).xyz;')
  if(baked)s.fragmentShader=s.fragmentShader.replace('#include <aomap_fragment>',occlusion)
  if(ink){
   s.uniforms.xyPigments={value:tones}
   const link='varying vec4 xyInk; varying float xyMetal;\n'
   s.vertexShader=link+'uniform vec4 xyPigments[64];\n'+s.vertexShader.replace('#include <color_vertex>',`
     int paintSlot=int(floor(color.g*255.+.5))*2;
     xyInk=xyPigments[paintSlot];
     xyMetal=xyPigments[paintSlot+1].x;
     #ifdef USE_COLOR_ALPHA
       vColor=vec4(vec3(color.r),1.);
     #else
       vColor=vec3(color.r);
     #endif
   `)
   s.fragmentShader=link+s.fragmentShader
     .replace('#include <map_fragment>','diffuseColor.rgb*=xyInk.rgb;\n#include <map_fragment>')
     .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor*=xyInk.w;')
     .replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\nmetalnessFactor*=xyMetal;')
  }
  s.fragmentShader=age+s.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\n'+wear)
 }
 m.customProgramCacheKey=()=> ink?'xiyuan-inks-1':'xiyuan-age-5'
}
export const glassType=k=>glass.test(k)
