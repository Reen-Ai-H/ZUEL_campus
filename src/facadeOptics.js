import {renderReflection} from './viewDetail.js'
import * as T from 'three'
import {glossField} from './localReflections.js'
import {surface,detailMap} from './surfaces.js'

// One cached reflection view for the closest visible architectural glass.
// The clip plane rejects everything behind the pane, including the hall.
// A world-to-texture projector keeps a cached image fixed to the world while
// turning. Non-coplanar opening windows use the environment probe instead.
const v=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
const vertex=`
 varying vec3 paneWorld;
 varying vec3 paneAxis;
`
const glassFragment=`
 uniform mat4 glassMatrix;
 uniform vec3 planeAxis;
 uniform sampler2D glassImage;
 uniform sampler2D dirt;
 uniform float afterDark,reflectionOn,absorption,tint;
 varying vec3 paneWorld;
 varying vec3 paneAxis;
`
const lightThroughGlass=`
 vec3 viewRay=normalize(cameraPosition-paneWorld);
 vec3 gn=normalize(paneAxis);
 vec3 refl=reflect(-viewRay,gn);
 float cosV=clamp(abs(dot(viewRay,gn)),0.,1.);
 float grazing=pow(1.-cosV,4.8);
 vec4 uv4=glassMatrix*vec4(paneWorld,1.);
 vec2 mirrorUV=uv4.xy/max(.00001,uv4.w)*.5+.5;
 vec2 planar=vec2(dot(paneWorld,normalize(cross(gn,vec3(.0001,1.,0.)))),paneWorld.y);
 vec3 grime=texture2D(dirt,planar*vec2(.27,.169)).rgb;
 float streak=.016*(grime.b-.5)+.038*max(0.,grime.g-.56);
 vec2 m=min(mirrorUV,1.-mirrorUV);
 float cover=smoothstep(.002,.052,min(m.x,m.y))*smoothstep(.987,.999,abs(dot(gn,planeAxis)))*reflectionOn*step(0.,uv4.w);
 vec3 backdrop=mix(vec3(.07,.102,.088),vec3(.455,.653,.82),smoothstep(-.04,.33,refl.y));
 backdrop*=1.-.91*afterDark;
 if(cover<.998){
  vec3 environment=squareProbe(paneWorld,refl,.071+grime.b*.103);
  backdrop=mix(backdrop,environment,.864);
 }
 vec3 image=texture2D(glassImage,clamp(mirrorUV+vec2(streak*.051,streak*.025),.001,.999),.66).rgb;
 vec3 reflection=mix(backdrop,min(image,vec3(4.81)),cover);
 float a=clamp(absorption+.54*grazing+streak,0.,.92);
 float faceR=(.087+.012*tint)+.607*grazing;
 // Alpha compositing in the linear HDR pass. Under the reflection the
 // independently lit hall, not an illustrative window texture, remains visible.
 outgoingLight=reflection*vec3(.849,.942,.896)*min(faceR/a,1.)+outgoingLight*.027
     +vec3(.006,.013,.011)*(1.-.76*afterDark)+max(streak,0.)*.21;
 diffuseColor.a=a;
`
const basic={
 TaiSnow:['ceramic_20x10',.69,1.08],TaiBand:['ceramic_20x10',.64,1.086],
 TaiStone:['honed_lime',.48,1.185],TaiStoneB:['honed_lime',.48,1.171],TaiReveal:['honed_lime',.37,1.08],
 TaiPly:['honed_lime',.28,1],TaiLime:['honed_lime',.39,.835],TaiLit:['honed_lime',.36,.907],
 TaiSkirt:['bush_granite',.52,1.194],TaiTread:['bush_granite',.63,1.37],
 TaiPlinth:['bush_granite',.5,1.218],TaiFloor:['bush_granite',.44,1],
 TaiRail:['drawn_steel',.42,1.11],TaiInox:['drawn_steel',.421,1.23],TaiFrame:['drawn_steel',.392,1.08],
 TaiBrass:['drawn_steel',.31,1.18],TaiZinc:['drawn_steel',.392,1.062],TaiGlint:['drawn_steel',.45,1.05],
 TaiTimber:['oak_veneer_01',.25,2.45],TaiCove:['honed_lime',.39,1],
 TaiGilt:['drawn_steel',.301,1.276],TaiGuard:['drawn_steel',.371,1.256],TaiBackPan:['drawn_steel',.138,1.134]
}
const plaster=`
 uniform sampler2D runoff;
 uniform float age,stone,darkness;
 varying vec3 facadePt;
`
const finishing=`
 vec2 foot=facadePt.xz-vec2(-113.46,-62.325);
 vec2 wing=vec2(dot(foot,vec2(.999446,-.033279)),dot(foot,vec2(.033279,.999446)));
 float wrapWall=step(17.56,abs(wing.x));
 float face=mix(wing.x,wing.y,wrapWall);
 float height=facadePt.y;
 vec3 rain=texture2D(runoff,vec2(face*.144,height*.125)).rgb;
 vec3 patina=texture2D(runoff,vec2(.095*face+.417,.136*height+.271)).rgb;
 float baseWet=1.-smoothstep(.035,.22+rain.r*.416,height);
 float brown=max(0.,rain.b-.33);
 float longWash=smoothstep(.425,.79,rain.g)*smoothstep(.279,.822,patina.b);
 float courses=mod(height-.285,4.84);
 float sillWash=smoothstep(.027,1.073,courses)*(1.-smoothstep(1.092,1.318,courses));
 float drips=(.086+.182*sillWash)*longWash*wrapWall+.109*longWash*smoothstep(19.,25.,height);
 float baseSoil=baseWet*(.186+.298*brown+.203*rain.r)+.023*patina.b;
 float underRoof=smoothstep(21.792,24.589,height)*(1.-smoothstep(24.6,24.91,height))*step(6.47,abs(wing.x));
 float reveal=(1.-smoothstep(6.465,7.392,abs(wing.x)))*step(6.44,abs(wing.x))*(1.-smoothstep(.59,1.02,wing.y));
 float untreated=age*(drips+baseSoil+underRoof*.064+reveal*.094);
 diffuseColor.rgb*=1.-vec3(.834,.958,1.184)*untreated;
 diffuseColor.rgb*=.957+rain.r*.057+patina.r*.029;
 float recess=(1.-smoothstep(2.94,4.175,abs(wing.x)))*(1.-smoothstep(-3.,2.421,wing.y));
 diffuseColor.rgb*=1.-.087*recess;
 // Downward cast from the lip and oxidised grime near equipment fixings.
 if(stone<.5)diffuseColor.rgb*=mix(vec3(1.),vec3(.583,.372,.236),age*.42*longWash);
`
// Model-facing texture coordinates are metric. A second, world-space field
// breaks repetition and localises mineral deposits, damp and rain wash.
export function buildingFinish(m,darkness){
 const spec=basic[m.name]
 if(!spec)return
 Object.assign(m,surface(spec[0],spec[1]))
 m.color.multiplyScalar(spec[2]);m.roughness=Math.min(.995,m.roughness*1.156)
 const metal=spec[0]==='drawn_steel'
 m.envMapIntensity=m.name==='TaiGilt'?2.61:metal?1.85:1
 const noise=detailMap('runoff_mask.webp')
 m.onBeforeCompile=s=>{
  Object.assign(s.uniforms,{runoff:{value:noise},stone:{value:metal?0:1},age:{value:metal?.653:1},darkness})
  s.vertexShader='varying vec3 facadePt;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n facadePt=(modelMatrix*vec4(position,1.)).xyz;')
  s.fragmentShader=plaster+s.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\n'+finishing)
  .replace('#include <emissivemap_fragment>',`
    #include <emissivemap_fragment>
    // The 10 corridor apertures are now integrated over physical samples by
    // tools/court_ambient.py. Keep any unlit diffuse areas free of emission.
  `)
 }
 m.customProgramCacheKey=()=> 'masonry-weather-3'
}
export function architecturalGlass(darkness){
 const sheets=[]
 const off={value:0},matrix={value:new T.Matrix4()},axis={value:v(0,0,1)}
 const tex={value:null}
 const sites=[
  {p:v(-113.377,12,-59.834),n:v(.033279,0,.999446),w:8.54,h:24.55},
  {p:v(-95.51,11,-84.73),n:v(.999975,0,-.007154),w:43,h:24},
  {p:v(-132.49,11,-85.04),n:v(-.99943,0,.03374),w:46,h:24}
 ]
 for(const s of sites){
  const extent=v(s.w*.5*Math.abs(s.n.z)+.14,s.h*.5+.25,s.w*.5*Math.abs(s.n.x)+.14)
  s.bounds=new T.Box3(s.p.clone().sub(extent),s.p.clone().add(extent))
 }
 let rt,previous=null,last=-1e6,lastHour=-1800
 const cam=new T.PerspectiveCamera(),eye=v(),head=v(),focus=v(),oldEye=v(),oldDir=v()
 const right=v(),offset=v(),worldUp=v(0,1,0)
 const visible=new T.Frustum(),pv=new T.Matrix4()
 function coat(node){
  const m=node.material,kind=m.name
  if(!['TaiDoor','TaiGlass','TaiSide'].includes(kind))return
  sheets.push(node)
  m.transparent=true;m.depthWrite=false;m.side=T.DoubleSide;m.forceSinglePass=true
  m.opacity=1;m.envMapIntensity=1.283
  const dirt={value:detailMap('runoff_mask.webp')}
  m.onBeforeCompile=s=>{
   glossField(s)
   Object.assign(s.uniforms,{glassMatrix:matrix,planeAxis:axis,reflectionOn:off,glassImage:tex,afterDark:darkness,dirt,
    absorption:{value:kind==='TaiGlass'?.538:kind==='TaiDoor'?.304:.486},tint:{value:kind==='TaiGlass'?1:kind==='TaiSide'?.62:0}})
   s.vertexShader=vertex+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
      paneWorld=(modelMatrix*vec4(position,1.)).xyz;
      paneAxis=normalize(mat3(modelMatrix)*normal);`)
   s.fragmentShader=glassFragment+s.fragmentShader.replace('#include <opaque_fragment>',lightThroughGlass+'\n#include <opaque_fragment>')
  }
  m.customProgramCacheKey=()=> 'campus-planar-4'
 }
 function mirror(renderer,scene,camera,time){
  off.value=0
  if(!sheets.length||camera.position.y>42||camera.position.distanceToSquared(sites[0].p)>91**2)return
  camera.updateMatrixWorld()
  camera.getWorldDirection(head)
  visible.setFromProjectionMatrix(pv.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
  let best=null,weight=0
  for(const s of sites){
   const d=eye.subVectors(camera.position,s.p).dot(s.n)
   if(d<.145||d>71||!visible.intersectsBox(s.bounds))continue
   const alignment=-head.dot(s.n)
   const value=(.1+Math.max(0,alignment))/(4+d)*Math.min(1,1.3+alignment)
   if(value>weight){weight=value;best=s}
  }
  if(!best)return
  const now=performance.now()
  const travel=camera.position.distanceToSquared(oldEye)
  const dt=now-last
  if(previous===best&&Math.abs(lastHour-time)<.67&&
     (dt<106&&travel<.64||dt<238&&travel<.0018)&&renderer.domElement.dataset.capture!=='movie'){
   off.value=1;return
  }
  if(!rt){
   rt=new T.WebGLRenderTarget(384,544,{type:T.HalfFloatType,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter})
   rt.texture.name='文泰楼 · 广场反射';tex.value=rt.texture
  }
  const n=best.n
  cam.position.subVectors(camera.position,best.p).reflect(n).add(best.p)
  // Looking perpendicular to a flat pane lets us use a cropped, asymmetric
  // frustum. Its near plane *is* the glass. The texture is independent of the
  // viewer's yaw and pitch and contains no pixels outside the window.
  cam.up.copy(worldUp);cam.lookAt(focus.copy(cam.position).add(n))
  cam.updateMatrixWorld()
  offset.subVectors(best.p,cam.position)
  const depth=offset.dot(n)
  const dx=right.crossVectors(n,worldUp).dot(offset),dy=offset.y
  const halfWidth=best.w*.5+.463,halfHeight=best.h*.5+.267
  const near=depth+.029,ratio=near/depth
  cam.near=near;cam.far=depth+139
  cam.projectionMatrix.makePerspective((dx-halfWidth)*ratio,(dx+halfWidth)*ratio,
     (dy+halfHeight)*ratio,(dy-halfHeight)*ratio,near,cam.far)
  cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert()
  const active=renderer.getRenderTarget(),need=renderer.shadowMap.needsUpdate
  const removed=sheets.filter(m=>m.visible)
  try{
   for(const n of removed)n.visible=false
   renderer.shadowMap.needsUpdate=false
   renderer.setRenderTarget(rt)
   renderReflection(renderer,scene,cam)
  }finally{
   for(const n of removed)n.visible=true
   renderer.setRenderTarget(active)
   renderer.shadowMap.needsUpdate=need
  }
  matrix.value.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse)
  axis.value.copy(n);off.value=1
  last=now;lastHour=time;previous=best;oldEye.copy(camera.position);oldDir.copy(head)
 }
 return {coat,mirror}
}
