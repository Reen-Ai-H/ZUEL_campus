import * as T from 'three'
import {detailMap} from '../surfaces.js'
export const hour={value:0}
const vertexVaryings=`
 varying vec3 fixturePt;
 varying vec3 viewBack;
 varying vec3 viewUp;
 varying vec3 viewSide;
`
const metric=`
 fixturePt=position;
 viewSide=normalize(modelViewMatrix[0].xyz);
 viewUp=normalize(modelViewMatrix[1].xyz);
 viewBack=normalize(modelViewMatrix[2].xyz);
`
// Evaluate the visible fixture using the reflected direction in the vendor's
// coordinate system. A long, narrow lamp reads as an ellipse on rough metal.
// Its two gaps, dark end fittings and shadowed rear edge move with the cart.
const strip=`
  float tubeReflection(vec3 outgoing, float blur){
   vec3 dir=vec3(dot(outgoing,viewSide),dot(outgoing,viewUp),dot(outgoing,viewBack));
   if(dir.y<.029||fixturePt.y>2.12)return 0.;
   float k=(2.125-fixturePt.y)/dir.y;
   vec2 hit=fixturePt.xz+dir.xz*k;
   vec2 edge=vec2(abs(abs(hit.x)-.675)-.544,abs(hit.y+.479)-.036);
   float spread=.013+blur*blur*(k+.091);
   float s=length(max(vec2(0.),edge));
   return exp(-s*s/(spread*spread))*.076/(.072+spread);
  }
`
function integrate(s){
 s.vertexShader=vertexVaryings+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n'+metric)
 s.fragmentShader=vertexVaryings+strip+s.fragmentShader
}
export function alloy(theme,top,station=null){
 const m=new T.MeshStandardMaterial({vertexColors:true,roughness:.52,metalness:.2,side:T.DoubleSide,
   normalMap:detailMap('cook_grain.webp'),normalScale:new T.Vector2(.38,.36),envMapIntensity:2.31})
 m.name='南湖 · 烤漆、拉丝与直纹'
 m.forceSinglePass=true
 m.onBeforeCompile=s=>{
  integrate(s)
  Object.assign(s.uniforms,{
   steelWear:{value:detailMap('cook_satin.webp')},foodStains:{value:detailMap('runoff_mask.webp')},
   woodCarving:{value:detailMap('oak_veneer_01_albedo.webp',true)},
   hotContact:{value:detailMap(station?'cook_serving.webp':'cook_contact.webp')},primaryTint:{value:theme},
   lampHour:hour,deckMap:{value:top},trayArea:{value:new T.Vector4(...(station||[0,0,1,1]))}
  })
  s.vertexShader='attribute vec4 alloyInfo;attribute vec2 stock;varying vec4 prop;varying vec2 finishCode;\n'+s.vertexShader.replace('#include <begin_vertex>',
    '#include <begin_vertex>\nprop=alloyInfo;finishCode=stock;')
  s.fragmentShader=`
    varying vec4 prop;varying vec2 finishCode;
    uniform sampler2D steelWear,foodStains,woodCarving,hotContact;
    uniform vec3 primaryTint;
    uniform vec4 trayArea;
    uniform float lampHour,deckMap;
  `+s.fragmentShader.replace('#include <color_fragment>',`
    #include <color_fragment>
    vec2 plateUV=vNormalMapUv;
    vec3 micro=texture2D(steelWear,plateUV).rgb;
    vec3 trace=texture2D(foodStains,plateUV*.438+fixturePt.xy*.237).rgb;
    float metal=prop.y;
    float absorb=pow(max(.113,finishCode.y),.451);
    float touch=clamp(.031+.107*micro.y+.327*micro.z+.049*trace.b,.0,.61);
    float foot=deckMap<-.5?0.:1.-smoothstep(.04,.477,fixturePt.y);
    float spots=smoothstep(.61,.86,trace.g)*smoothstep(.32,.839,micro.g);
    float snag=smoothstep(.754,.936,micro.b)*(.186+.747*trace.b);
    if(prop.w>.51){
      vec3 stain=primaryTint;
      if(prop.w>1.5)stain=mix(stain,prop.w>2.5?vec3(.456,.337,.22):vec3(.481,.329,.183),prop.w>2.5?.71:.087);
      diffuseColor.rgb=stain*(.872+.263*trace.r+.069*micro.g);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.263,.207,.159),snag*.74);
    }
    if(finishCode.x>3.5){
      vec3 charPattern=texture2D(foodStains,plateUV*1.59).rgb;
      vec3 crumb=texture2D(steelWear,plateUV*2.31).rgb;
      float crisp=smoothstep(.38,.792,charPattern.r*.626+trace.g*.429+crumb.b*.092);
      float cooked=smoothstep(.03,.27,diffuseColor.r-diffuseColor.g);
      diffuseColor.rgb*=.737+.423*charPattern.g+.276*crumb.r;
      diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.51,.277,.139),crisp*cooked*.862);
      touch*=.537;
    }else if(finishCode.x>1.5&&finishCode.x<2.5){
      vec3 timber=texture2D(woodCarving,plateUV*vec2(.764,.821)).rgb;
      diffuseColor.rgb*=timber*2.15+.224;
    }else if(finishCode.x>.5&&finishCode.x<1.5){
      vec2 fibres=sin(plateUV*vec2(931.75,953.76));
      float fine=.066*(fibres.x*fibres.y)*(1.-smoothstep(.0006,.0041,fwidth(plateUV.x)));
      diffuseColor.rgb*=.862+trace.r*.221+fine;
    }else{
      diffuseColor.rgb*=.782+.082*trace.r+.31*micro.r+.071*snag;
    }
    float burnish=smoothstep(.42,.816,metal);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.148,.055,.016),burnish*spots*(.24+.417*foot));
    float mask=absorb*(1.-(.097*foot+.171*spots));
    if(deckMap>.5&&fixturePt.y>.9124&&fixturePt.y<.916){
      vec2 st=vec2(fixturePt.x/2.529+.5,.5-(fixturePt.z+.454)/1.082);
      vec2 occ=texture2D(hotContact,trayArea.xy+trayArea.zw*clamp(st,.002,.998)).rg;
      mask*=.147+.853*(deckMap>1.5?occ.g:occ.r);
    }
    diffuseColor.rgb*=mask;
  `).replace('#include <roughnessmap_fragment>',`
    #include <roughnessmap_fragment>
    roughnessFactor=clamp(prop.x+touch*.493-.084+.16*spots+.092*foot,.18,.97);
  `).replace('#include <metalnessmap_fragment>',`
    #include <metalnessmap_fragment>
    metalnessFactor=metal*(.905-.54*spots-.133*snag);
  `).replace('#include <emissivemap_fragment>',`
    #include <emissivemap_fragment>
    totalEmissiveRadiance=prop.z*diffuseColor.rgb*(1.04+lampHour*.492);
  `).replace('#include <opaque_fragment>',`
    outgoingLight*=.603+.397*mask;
    vec3 rr=reflect(-normalize(vViewPosition),normal);
    float band=deckMap<-.5?0.:tubeReflection(rr,roughnessFactor);
    outgoingLight+=vec3(1.,.868,.634)*band*(.061+1.171*metal)*mask*(1.-.74*roughnessFactor);
    #include <opaque_fragment>
  `)
 }
 m.customProgramCacheKey=()=> 'hawker-shop-metal-2'
 return m
}
export function iron(close=false){
 const m=new T.MeshStandardMaterial({normalMap:detailMap('hob_burr.webp'),roughness:.34,metalness:.51,
   normalScale:new T.Vector2(.822,.778),color:0x4f5152,envMapIntensity:1.491})
 const food=new T.Vector4(0,0,0,0)
 if(close)m.liveMirror={benchClip:{value:new T.Matrix4()},benchOn:{value:0},benchMap:{value:null}}
 m.name='油膜 · 平扒炉'
 m.userData.browning=food
 m.onBeforeCompile=s=>{
  integrate(s)
  Object.assign(s.uniforms,{patina:{value:detailMap('hob_finish.webp')},oilGrain:{value:detailMap('hob_oil.webp')},hotZone:{value:food},lampHour:hour},m.liveMirror)
  const mirror=close?'uniform sampler2D benchMap; uniform mat4 benchClip; uniform float benchOn;\n':''
  s.fragmentShader=mirror+'uniform sampler2D patina,oilGrain;uniform vec4 hotZone;uniform float lampHour;\n'+s.fragmentShader.replace('#include <color_fragment>',`
   #include <color_fragment>
   vec3 p=texture2D(patina,clamp(vNormalMapUv,.001,.999)).rgb;
   vec2 q=abs(fixturePt.xz-vec2(.0,-.351));
   vec2 edge=q-vec2(.348,.229);
   float gutter=smoothstep(-.022,.023,max(edge.x,edge.y));
   vec3 lubrication=texture2D(oilGrain,clamp(vNormalMapUv,.001,.999)).rgb;
   float oil=p.g;
   float varnish=smoothstep(.134,.991,p.b);
   vec3 steel=mix(vec3(.034,.035,.037),vec3(.179,.184,.181),p.r);
   steel=mix(steel,vec3(.046,.038,.031),.756*varnish);
   steel*=.838+.327*lubrication.g+.141*p.r;
   steel*=1.-.366*gutter;
   float wrap=hotZone.z;
   vec2 dim=vec2(.116,.083-wrap*.078);
   vec2 dist=q-dim+vec2(.005);
   float contact=length(max(dist,0.))+min(max(dist.x,dist.y),0.)-.005;
   float picked=max(-hotZone.y,0.)*smoothstep(-.038,-.013,fixturePt.x);
   float underneath=(1.-smoothstep(-.004,.0062+max(.0,hotZone.y)+.024*wrap,contact))*hotZone.x*(1.-.26*wrap)*(1.-picked);
   float bounce=exp(-max(.0,contact)*39.)*hotZone.w;
   float lip=exp(-abs(contact-.0035)*261.)*hotZone.x*(1.-wrap);
   oil=max(oil,.847*lip);
   diffuseColor.rgb=steel*(1.-.428*oil)*(1.-.626*underneath);
   diffuseColor.rgb+=vec3(.0127,.0067,.0011)*bounce;
  `).replace('#include <roughnessmap_fragment>',`
   #include <roughnessmap_fragment>
   roughnessFactor=clamp(.366-.183*oil+.096*varnish+.114*gutter-.044*lubrication.g-.091*lubrication.r,.119,.61);
  `).replace('#include <metalnessmap_fragment>',`
   #include <metalnessmap_fragment>
   metalnessFactor=.746-.284*oil-.133*varnish;
  `).replace('#include <opaque_fragment>',`
   vec3 rr=reflect(-normalize(vViewPosition),normal);
   float fres=pow(1.-max(.0,dot(normal,normalize(vViewPosition))),3.);
   float band=tubeReflection(rr,roughnessFactor);
   outgoingLight+=vec3(1.,.861,.656)*band*(.349+oil*.768)*(.26+.59*fres);
   float pin=smoothstep(.33,.943,abs(dot(normal,normalize(vViewPosition))));
   outgoingLight+=vec3(1.,.838,.561)*(.16+.36*pin)*lubrication.r*(.073+band*1.16+.099*oil);
   ${close?`
    vec3 wp=cameraPosition-vViewPosition*mat3(viewMatrix);
    vec4 mirrorPoint=benchClip*vec4(wp,1.);
    vec2 at=mirrorPoint.xy/mirrorPoint.w*.5+.5;
    vec3 specDir=normalize(rr*mat3(viewMatrix));
    vec3 vertical=normalize((viewUp*mat3(viewMatrix)));
    vec3 baseDir=reflect(normalize(wp-cameraPosition),vertical);
    vec2 bend=(benchClip*vec4(specDir-baseDir,0.)).xy;
    vec2 ind=clamp(at+bend*(.018+.076*roughnessFactor),.001,.999);
    float lod=clamp(1.81+roughnessFactor*8.4-1.51*lip-.325*oil,1.534,5.853);
    vec4 im=textureLod(benchMap,ind,lod);
    vec2 streak=vec2(.003+.011*roughnessFactor,.0);
    im=.55*im+.225*(textureLod(benchMap,ind+streak,lod)+textureLod(benchMap,ind-streak,lod));
    float amount=(.039+.078*oil+.093*fres+.033*lip)*benchOn*(1.-gutter);
    outgoingLight*=1.-clamp(im.a*amount*5.391,.0,.81);
    outgoingLight+=max(vec3(0.),min(vec3(5.),im.rgb))*amount*vec3(.924,.948,.956);
    `:''}
   outgoingLight*=1.-.37*underneath;
   #include <opaque_fragment>
  `)
 }
 m.customProgramCacheKey=()=> 'well-seasoned-iron-rake-2'+(close?'-reflection':'')
 return m
}
export function glass(){
 const m=new T.MeshStandardMaterial({color:0xd2e2de,roughness:.173,metalness:.14,transparent:true,opacity:.096,envMapIntensity:1.411,depthWrite:false})
 m.name='摊车 · 玻璃挡风'
 m.onBeforeCompile=s=>{
  s.uniforms.fogOil={value:detailMap('cook_satin.webp')}
  s.vertexShader='varying vec3 plateLocal;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nplateLocal=position;')
  s.fragmentShader='uniform sampler2D fogOil;varying vec3 plateLocal;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
   vec3 drops=texture2D(fogOil,plateLocal.xy*1.161).rgb;
   float rim=pow(1.-abs(dot(normal,normalize(vViewPosition))),4.);
   diffuseColor.a=.041+.311*rim+.044*drops.b+.125*(1.-smoothstep(.954,1.055,plateLocal.y))*drops.g;
   #include <opaque_fragment>
  `)
 }
 m.customProgramCacheKey=()=> 'splash-guard-1'
 return m
}
