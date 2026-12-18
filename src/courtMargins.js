import * as T from 'three'
import {detailMap,surface} from './surfaces.js'
import {loadModel} from './landmarkAssets.js'
import {edgeIrradiance} from './courtLight.js'
import plan from './wentaiGround.json' with {type:'json'}

// Edge lighting has a precomputed diffuse footprint, plus a live, much
// dimmer component to rake across pedestrians, spokes and passing foliage.
export function courtMargins(parent,light){
 const time={value:0},glow=[],roadside=[]
 const fixtures=plan.lamps.map(([e,n,sign])=>{
   parent.userData.solids.push({x:n+45,z:e+26,r:.291})
   const p=light(parent,n+45+1.697*sign,6.588,e+26,0xffe4af,0,12.52)
   p.userData.sight=33
   return p
 })
 const wind=`
   vec3 point=(modelMatrix*vec4(transformed,1.)).xyz;
   float wave=sin(.974*rimClock+dot(point.xz,vec2(1.034,.725)));
   float blades=.4*sin(2.381*rimClock+dot(point.xz,vec2(4.72,1.717)));
   vec3 d=vec3(.026*(wave+blades),.005*blades,.012*wave)*smoothstep(-.147,.638,point.y);
   vec3 scaleSq=vec3(dot(modelMatrix[0].xyz,modelMatrix[0].xyz),
     dot(modelMatrix[1].xyz,modelMatrix[1].xyz),dot(modelMatrix[2].xyz,modelMatrix[2].xyz));
   transformed+=d*mat3(modelMatrix)/max(scaleSq,vec3(.00000000002));`
 function windShader(s){
  s.uniforms.rimClock=time
  s.vertexShader='uniform float rimClock;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n'+wind)
 }
 const canopy=detailMap('camphor_spray.webp',true),fold=detailMap('camphor_fold.webp')
 canopy.flipY=fold.flipY=false
 const depth=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,map:canopy,side:T.DoubleSide,alphaTest:.238})
 depth.onBeforeCompile=windShader
 depth.customProgramCacheKey=()=> 'verge-branches-depth-1'
 const runoff=detailMap('runoff_mask.webp')
 const coated=new Map()
 function material(m,key,vertex){
  if(coated.has(key))return coated.get(key)
  if(vertex){
   const shrub=key==='RimShrub'
   m=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,
       ...shrub?{map:canopy,alphaTest:.238,normalMap:fold,normalScale:new T.Vector2(.788,.788)}:{}})
   m.name=key
   if(shrub||key==='RimRush'||key==='RimFern'){
    if(shrub)m.color.setRGB(1.212,1.198,1.093)
    m.shadowSide=T.DoubleSide
    m.onBeforeCompile=s=>{
     windShader(s)
     s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_maps>',`
      #include <normal_fragment_maps>
      vec3 upDirection=mat3(viewMatrix)*vec3(0.,1.,0.);
      normal=normalize(normal+.879*upDirection);`)
     edgeIrradiance(s,'vegetation')
    }
    m.customProgramCacheKey=()=> 'verge-branches-2'
   }else{
    m.onBeforeCompile=s=>{
     if(key==='RimDry'){
      s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_maps>',`
       #include <normal_fragment_maps>
       normal=normalize(normal+mat3(viewMatrix)*vec3(0.,1.44,0.));`)
     }
     edgeIrradiance(s,'vegetation')
    }
    m.customProgramCacheKey=()=> 'verge-wood-'+key
   }
  }else if(key==='RimLamp'){
   m.emissive.setHex(0xffe6c4)
   glow.push(m)
  }else{
   const stripe=key==='RimWhite'
   const metal=/^Rim(Pole|Cap|Rivet|Frost|Drain|Screen)/.test(key)
   const grit=key==='RimGrit'||key==='RimRoots'
   const maps=surface(metal?'drawn_steel':key==='RimRoots'?'sparse_grass':grit?'worn_asphalt':'bush_granite',metal?.366:.592)
   if(stripe)delete maps.map
   Object.assign(m,maps)
   m.color.multiplyScalar(metal?1.122:grit?5.77:stripe?.712:1.13)
   if(key==='RimRoots')m.color.setRGB(.528,.847,2.732)
   if(key==='RimGrit')m.color.setRGB(1.466,2.221,2.743)
   if(key==='RimCoarse')m.color.setRGB(.301,.317,.276)
   m.onBeforeCompile=s=>{
    s.uniforms.rimRunoff={value:runoff}
    s.uniforms.isLine={value:stripe?1:0}
    s.vertexShader='varying vec3 rimPlace;\n'+s.vertexShader.replace('#include <project_vertex>',
     'rimPlace=(modelMatrix*vec4(transformed,1.)).xyz;\n#include <project_vertex>')
    s.fragmentShader='uniform sampler2D rimRunoff; uniform float isLine; varying vec3 rimPlace;\n'+s.fragmentShader.replace('#include <map_fragment>',`
      #include <map_fragment>
      vec2 base=rimPlace.zx+rimPlace.y*vec2(.491,.0627);
      vec3 fleck=texture2D(rimRunoff,base*.516).rgb;
      vec3 grain=texture2D(rimRunoff,base*3.219).rgb;
      float dirt=(1.-smoothstep(-.091,.224,rimPlace.y))*(fleck.g*.191+grain.b*.161);
      if(isLine>.5){
       float crossed=texture2D(rimRunoff,mat2(6.2,-2.53,2.53,6.2)*base).r;
       float wear=smoothstep(.578,.726,grain.b*.551+fleck.r*.277+crossed*.292);
       if(wear>.74)discard;
       diffuseColor.rgb*=.863-.591*wear;
      }
      diffuseColor.rgb*=1.-vec3(.911,.979,1.138)*dirt;`)
    edgeIrradiance(s,'kerb')
   }
   m.customProgramCacheKey=()=> 'court-rim-1'
  }
  coated.set(key,m)
  return m
 }
 const ready=loadModel('/court_edges.glb').then(({scene})=>{
  scene.name='文泰广场 · 行道树带与校道灯'
  parent.add(scene)
  scene.traverse(o=>{
   if(!o.isMesh)return
   const key=o.material.name
   const vegetation=!!o.geometry.attributes.color
   o.material=material(o.material,key+(vegetation&&key==='RimRoots'?'Bark':''),vegetation)
   o.name=key
   if(key==='RimShrub'){
    o.renderOrder=646
    o.customDepthMaterial=depth
   }
   o.castShadow=key==='RimShrub'||!vegetation&&!['RimWhite','RimSlot','RimLamp','RimGrit','RimRoots'].includes(key)
   o.receiveShadow=true
   if(vegetation)roadside.push(o)
  })
 })
 function update(cam,t,dark){
  time.value=t
  const active=dark*dark
  for(const f of fixtures)f.intensity=active*10.38
  for(const m of glow)m.emissiveIntensity=active*5.646
  const sq=(cam.x+113.46)**2+(cam.z+36.4)**2+cam.y**2
  for(const mesh of roadside)mesh.visible=sq<132**2
 }
 return {update,ready}
}
