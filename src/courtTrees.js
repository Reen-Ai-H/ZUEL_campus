import * as T from 'three'
import {loadModel} from './landmarkAssets.js'
import {surface,detailMap} from './surfaces.js'
import plan from './wentaiGround.json' with {type:'json'}

// Every connected sprig gets a persistent random priority. Keeping an index
// prefix drops whole sprigs over metres instead of popping an entire crown.
// Clones share index/attribute buffers but have independent draw ranges.
const ordered=new WeakMap()
function progressive(old){
 let g=ordered.get(old)
 if(!g){
  const raw=old.index.array,n=old.attributes.position.count
  const root=new Int32Array(n)
  for(let i=0;i<n;i++)root[i]=i
  const find=i=>{while(root[i]!==i){root[i]=root[root[i]];i=root[i]}return i}
  for(let i=0;i<raw.length;i+=3){
   const p=find(raw[i]);root[find(raw[i+1])]=p;root[find(raw[i+2])]=p
  }
  const groups=Array.from({length:251},()=>[])
  for(let i=0;i<raw.length;i+=3){
   const id=(Math.imul(find(raw[i])+7,1597334677)>>>0)%groups.length
   groups[id].push(raw[i],raw[i+1],raw[i+2])
  }
  const reduced=raw.slice()
  let idx=0
  for(const group of groups){reduced.set(group,idx);idx+=group.length}
  g=new T.BufferAttribute(reduced,1);ordered.set(old,g)
 }
 const copy=new T.BufferGeometry()
 for(const [key,attr]of Object.entries(old.attributes))copy.setAttribute(key,attr)
 copy.setIndex(g)
 return copy
}
// The two eastern camphors and the fan palms are authored at their mature
// height. Nursery instances are used elsewhere on campus.
export function garden(wt,structures){
 const clock={value:0},groups=[]
 const floor=plan.calibration.grade
 const solid=wt.userData.solids??=[]
 for(const [e,n] of plan.bollards)solid.push({x:n+45,z:e+26,r:.287})
 for(const [e,n,scale,angle,kind] of plan.trees)
  solid.push({x:n+45,z:e+26,r:kind==='fan'?.267:.31*scale+.083})
 const atlas=detailMap('camphor_spray.webp',true),fold=detailMap('camphor_fold.webp')
 // Field geometry uses glTF's upper-left texture origin.
 atlas.flipY=fold.flipY=false
 const air=new WeakMap()
 function crownAxis(geometry){
  let stream=air.get(geometry)
  if(!stream){
   geometry.computeBoundingBox()
   const box=geometry.boundingBox
   const size=box.getSize(new T.Vector3()),mid=box.getCenter(new T.Vector3())
   const p=new T.Vector3(),src=geometry.attributes.position
   stream=new T.BufferAttribute(new Int8Array(src.count*3),3,true)
   for(let i=0;i<src.count;i++){
    p.fromBufferAttribute(src,i).sub(mid).divide(size)
    p.y=p.y*.727+.27
    p.normalize()
    stream.setXYZ(i,p.x,p.y,p.z)
   }
   air.set(geometry,stream)
  }
  geometry.setAttribute('growth',stream)
 }
 const bark=new T.MeshStandardMaterial({vertexColors:true,...surface('bark_platanus',.821),roughness:1.11})
 bark.color.setRGB(1.421,1.494,1.358)
 const tips=new T.MeshLambertMaterial({vertexColors:true})
 const fiber=new T.MeshStandardMaterial({vertexColors:true,roughness:.947})
 const boughs=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,map:atlas,normalMap:fold,normalScale:new T.Vector2(.95,.95),alphaTest:.228})
 const planeMap=detailMap('plane_spray.webp',true),planeNormals=detailMap('plane_fold.webp')
 planeMap.flipY=planeNormals.flipY=false
 const canopy=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,map:planeMap,normalMap:planeNormals,
  normalScale:new T.Vector2(.86,.86),alphaTest:.257})
 const timber=new T.MeshStandardMaterial({vertexColors:true,...surface('bark_platanus',.841),roughness:1})
 timber.onBeforeCompile=s=>{
  s.vertexShader='varying vec3 barkPlace;\n'+s.vertexShader.replace('#include <project_vertex>',
    'barkPlace=(modelMatrix*vec4(transformed,1.)).xyz;\n#include <project_vertex>')
  s.fragmentShader='varying vec3 barkPlace;\n'+s.fragmentShader.replace('#include <map_fragment>',`
    #include <map_fragment>
    vec3 patina=diffuseColor.rgb;
    float brush=barkPlace.y+patina.r*.083+.027*sin(barkPlace.z*11.1)+.012*sin(1.68*barkPlace.x);
    float lime=(1.-smoothstep(.967,1.033,brush))*smoothstep(-.021,.373,brush+patina.b);
    diffuseColor.rgb=mix(patina*1.526,vec3(.411,.403,.341)+patina*.715,lime);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.268,.089,.043)+patina*.211,.731*(1.-smoothstep(.014,.023,abs(brush-.901))));
  `)
 }
 timber.customProgramCacheKey=()=> 'court-plane-lime-1'
 const leaves=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
 const palm=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
 const motion=`
   vec3 p=(modelMatrix*vec4(transformed,1.)).xyz;
   float phase=dot(p.xz,vec2(.775,.391))+p.y*.63;
   float gust=.034*sin(phase+branchClock*1.076)+.017*cos(phase*1.613+branchClock*1.856);
   gust+=.008*sin(dot(p,vec3(1.3,2.1,.513))*3.241+branchClock*4.481);
   vec3 delta=vec3(gust,-.205*gust,gust*.486)*smoothstep(2.1,8.927,p.y);
   vec3 scaleSq=vec3(dot(modelMatrix[0].xyz,modelMatrix[0].xyz),
                     dot(modelMatrix[1].xyz,modelMatrix[1].xyz),
                     dot(modelMatrix[2].xyz,modelMatrix[2].xyz));
   transformed+=(delta*mat3(modelMatrix))/max(scaleSq,vec3(.00000000001));
 `
 const foliage=[boughs,leaves,palm,canopy]
 canopy.color.setRGB(1.093,1.184,1.124)
 boughs.color.setRGB(1.337,1.327,1.219)
 leaves.color.setRGB(1.021,1.055,.989)
 function animate(s){
   s.uniforms.branchClock=clock
   s.vertexShader='uniform float branchClock;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n'+motion)
 }
 // Optical transmission belongs to incident light after directional
 // shadowing. The wax on a leaf catches a narrow, low-energy sky glint.
 const lambert=T.ShaderChunk.lights_lambert_pars_fragment.replace(
   'vec3 irradiance = dotNL * directLight.color;',`
    float cosI=dot(geometryNormal,directLight.direction);
    float through=pow(saturate(-dot(geometryViewDir,directLight.direction)),3.);
    vec3 wrap=.829*vec3(saturate((cosI+.271)/1.271));
    vec3 trans=vec3(.932,1.,.603)*(.078+.374*max(-cosI,0.)+.376*through);
    vec3 H=normalize(geometryViewDir+directLight.direction);
    float glint=pow(saturate(dot(geometryNormal,H)),25.)*dotNL;
    reflectedLight.directSpecular+=directLight.color*(glint*.046);
    vec3 irradiance=(wrap+trans)*directLight.color;`)
 const depths=new Map()
 for(const m of foliage){
  m.shadowSide=T.DoubleSide
  m.onBeforeCompile=s=>{
   animate(s)
   s.vertexShader='attribute vec3 growth; varying vec3 vGrowth;\n'+s.vertexShader.replace(
    '#include <normal_vertex>','#include <normal_vertex>\nvGrowth=normalize(normalMatrix*growth);')
   s.fragmentShader='varying vec3 vGrowth;\n'+s.fragmentShader
    .replace('#include <lights_lambert_pars_fragment>',lambert)
    .replace('#include <emissivemap_fragment>',`
     normal=normalize(normal+vGrowth*.54);
     #include <emissivemap_fragment>
    `)
    .replace('#include <opaque_fragment>',`
      outgoingLight+=reflectedLight.directSpecular;
      #include <opaque_fragment>`)
  }
  m.customProgramCacheKey=()=> 'camphor-transmission-3'
  if(m===leaves)continue
  const ink=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,side:T.DoubleSide,map:m.map,alphaTest:m.alphaTest})
  ink.onBeforeCompile=animate
  ink.customProgramCacheKey=()=> 'garden-shade-1'
  depths.set(m,ink)
 }
 const library={PlaneBole:timber,PlaneSprig:canopy,PlanePrune:tips,PlaneTwigs:tips,CamphorBark:bark,CamphorLimbs:tips,CamphorSprig:boughs,CamphorLeaf:leaves,PalmFrond:palm,PalmFiber:fiber}
 const ready=Promise.all([loadModel('/camphor_0.glb'),loadModel('/camphor_1.glb'),loadModel('/fan_palm.glb'),
  loadModel('/court_plane_0.glb'),loadModel('/court_plane_1.glb'),
  structures.install(wt,'/wentai_ground.glb')]).then(([p,q,h,a,b])=>{
   const plantings=[...plan.trees,...plan.verges]
   plantings.forEach(([e,n,scale,rot,kind],i)=>{
    const avenue=i>=plan.trees.length
    const source=avenue?((Math.floor(i/2)+i)%2?b:a):kind==='fan'?h:i%2?q:p
    const tree=source.scene.clone(true)
    tree.position.set(n+45,floor,e+26);tree.rotation.y=rot;tree.scale.setScalar(scale)
    tree.name=avenue?'文泰行道树 '+i:kind==='fan'?'广场棕榈':'文泰香樟 '+(i+1)
    wt.add(tree)
    const fine=[]
    tree.traverse(o=>{
      if(!o.isMesh)return
      const key=o.material.name,m=library[key]
      if(!m||!o.geometry.attributes.color)throw Error('树木模型的顶点色或材质丢失 '+key)
      o.name=key;o.material=m
      o.castShadow=![leaves,tips].includes(m);o.receiveShadow=true
      if(foliage.includes(m)){
       crownAxis(o.geometry)
       o.renderOrder=[boughs,canopy].includes(m)?644:633
       if(depths.has(m))o.customDepthMaterial=depths.get(m)
      }
      if(!avenue&&[tips,leaves].includes(m)){o.geometry=progressive(o.geometry);fine.push(o)}
    })
    groups.push({tree,fine,point:tree.getWorldPosition(new T.Vector3())})
   })
  })
 function draw(cam,t){
  clock.value=t
  for(const {tree,fine,point} of groups){
   const d=point.distanceToSquared(cam)
   tree.visible=d<190**2
   const metres=Math.sqrt(d)
   for(const n of fine){
    const leaf=n.material===leaves
    const factor=1-T.MathUtils.smoothstep(metres,leaf?8:13,leaf?32:38)
    n.visible=factor>.001
    n.geometry.setDrawRange(0,Math.floor(factor*n.geometry.index.count/3)*3)
   }
  }
 }
 return {ready,draw}
}
