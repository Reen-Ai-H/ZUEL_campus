import * as T from 'three'
import {deck} from './survey.ts'
import { surface,detailMap } from './surfaces.js'
import {loadModel} from './landmarkAssets.js'
import { Stream,vector as v,generator,tau,sprays } from './botany.js'

const palette=[
 [0x3d553b,0x4a6b42,0x6f864a,0x8c9b54,0xb9b96c],
 [0x2f574b,0x426c49,0x548149,0x73964e,0xa8b965],
 [0x844657,0xac5866,0xd87889,0xe6a0a6,0xfacbbc],
 [0x3c5942,0x546d35,0x668046,0x839657,0xa4ae57]
]
const point=(a,r,y)=>v(Math.sin(a)*r,y,Math.cos(a)*r)
function nursery(species,lod){
 const seed=4231+species*207
 const rnd=generator(seed),tint=generator(seed+75)
 const cherry=species===2,willow=species===3
 const bark=new Stream(),leaves=new Stream()
 const border=willow?1.19:cherry?1.12:1
 const crownHeight=willow?1.11:species===1?1.16:1
 const foot=v(0,-.26,0),knee=v(willow?.089:.018,.61,.01),trunk=v(willow?.357:-.021,1.86,.027),fork=v(willow?.38:.046,2.57,willow?-.196:.034)
 if(lod===2)bark.tube(foot,fork,.193,.096,5)
 else{
  const q=lod===0?10:6
  bark.tube(foot,knee,.229,.168,q)
  bark.tube(knee,trunk.clone().lerp(fork,.107),.168,.149,q)
  bark.tube(trunk,fork,.151,.115,q)
  if(lod===0)for(let j=0;j<7;j++)bark.tube(v(.021,.462,.017),point(j*.897,.276,-.02),.092,.066,5)
 }
 const twigs=willow?11:9
 for(let j=0;j<twigs;j++){
   const a=j*2.399+rnd()*.4
   const high=j>=twigs-3
   const r=(high?.446+rnd()*.511:1.4+rnd()*.51)*border
   const h=(high?4.826+rnd()*.42:3.527+rnd()*.679)*crownHeight
   const start=j%3===0?trunk:fork
   const bend=point(a-.19,r*.45,(start.y+h)*.5+.12)
   const twist=point(a+.144,r*.792,h-.47)
   const tip=point(a,r,h)
   if(lod===0){
    bark.tube(start,bend,high?.063:.085,.056,7)
    bark.tube(bend,twist,.057,.042,6)
    bark.tube(twist,tip,.042,.017,5)
   }else if(lod===1)bark.tube(start,tip,.065,.034,5)
   else if(!high)bark.tube(start,tip,.058,.022,3)
   if(lod===2){
    for(let k=0;k<3;k++){
     const u=a+k*2.19
     const color=palette[species][high?3:k+1]
     leaves.spray(tip.x*.84,h-.045,tip.z*.84,2.87,willow?3.41:2.49,u,k===1?1.147:.2,.144,color,willow?8:6+(j%2),1.52)
    }
    continue
   }
   for(let k=0;k<4;k++){
     const az=a+k*1.73+rnd()*.61
     const l=.51+rnd()*.327
     const end=point(az,l,-.62+rnd()*1.14).add(tip)
     const joint=tip.clone().lerp(end,.53)
     joint.y-=.144
     if(lod===0){
      bark.tube(twist,joint,.024,.018,4)
      bark.tube(joint,end,.019,.008,4)
     }
     const n=lod===0?7:3
     for(let u=0;u<n;u++){
       const yaw=az+u*2.13+tint()*.42
       const p=point(yaw,tint()*.482,.56*tint()-.288).add(end)
       const cap=high&&u%3===1
       const light=(p.y/crownHeight-3.13)*1.04+Math.hypot(p.x,p.z)*.65+tint()*1.46-.54
       const rgb=palette[species][Math.max(0,Math.min(4,Math.floor(light)))]
       const scale=(lod===1?1.76:1.123)*(.93+tint()*.4)
       const tile=willow?(u%2?2:5):cherry?3+k%2:k%2
       let tilt=u%3===0?1.29:1.451*tint()-.64
       leaves.spray(p.x,p.y,p.z,scale,scale*.97,yaw,tilt,tint()*.75-.375,rgb,tile,cap?2.03:1.49)
       if(willow&&(!high||u===0)&&u<(lod===0?3:1)){
        const length=1.66+tint()*1.629
        const end=point(yaw,.128,-length*.82).add(p)
        if(lod===0)bark.tube(p,end,.009,.004,3)
        leaves.spray(p.x,p.y-.431*length,p.z,.675*scale,length,yaw,.116*tint(),.096,rgb,8,1.55)
       }
     }
   }
 }
 return [bark.finish(),leaves.finish()]
}
function branchMaterial(willow=false){
 const m=new T.MeshStandardMaterial({vertexColors:true,...surface('bark_platanus',.638),roughness:1})
 if(willow){m.color.setHex(0xb5a599);return m}
 m.onBeforeCompile=s=>{
   const header='varying float localY; varying vec2 woods;\n'
   s.vertexShader=header+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
     localY=position.y; vec3 initial=(modelMatrix*instanceMatrix[3]).xyz;
     vec2 en=initial.zx+vec2(-5.5,69.);
     float site=(1.-smoothstep(35.,50.,abs(en.x+42.)))*(1.-smoothstep(27.,39.,abs(en.y+48.)));
     float thicket=(1.-smoothstep(-83.,-69.2,en.y))*(1.-smoothstep(42.,60.,abs(en.x+41.)))*smoothstep(-137.,-110.,en.y);
     float natural=fract(sin(dot(initial.xz,vec2(.711,.223)))*471.52);
     localY=mix(localY,position.y*length(instanceMatrix[1].xyz),site);
     woods=vec2(site,thicket*(.81+.19*natural));
   `)
   s.fragmentShader=header+s.fragmentShader.replace('#include <map_fragment>',`
     #include <map_fragment>
     vec3 textureGrain=diffuseColor.rgb;
     float ragged=localY+.131*(textureGrain.g-.146);
     float lime=(1.-smoothstep(1.08,1.092,ragged))*smoothstep(.0,.76,localY+.137);
     diffuseColor.rgb=mix(textureGrain*1.23,vec3(.535,.506,.429)+textureGrain*.66,lime);
     diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.29,.077,.038),1.-smoothstep(.018,.025,abs(ragged-1.043)));
     diffuseColor.rgb=mix(diffuseColor.rgb,textureGrain*vec3(1.093,1.183,1.11),woods.y);
     diffuseColor.rgb*=1.-woods.x*.17;
   `)
 }
 return m
}
function leavesMaterial(wind){
 const m=new T.MeshLambertMaterial({vertexColors:true,map:sprays(),side:T.DoubleSide,alphaTest:.285})
 m.shadowSide=T.DoubleSide
 m.onBeforeCompile=s=>{
   s.uniforms.breeze=wind
   s.vertexShader='uniform float breeze;\n'+s.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    vec3 worldLimb=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz;
    float phase=dot(worldLimb.xz,vec2(.35,.29))+worldLimb.y*.24;
    float gust=sin(phase+breeze*1.38)+.32*sin(phase*6.5+breeze*2.56);
    transformed.x+=gust*.043;
    transformed.y+=.018*sin(phase*1.33+breeze*2.02);
    transformed.z+=.024*gust;
   `)
   s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_begin>',`#include <normal_fragment_begin>
     // Normals represent the volume containing the leaves, not the cutout.
     normal *= faceDirection;
   `).replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
     totalEmissiveRadiance+=diffuseColor.rgb*vec3(.068,.075,.06);
   `)
 }
 return m
}
// Two gallery trees share the original placement matrices. The nearer
// foliage and the shadow pass must move by the same world-space distance.
function woodlot(wind){
 const bark=new T.MeshStandardMaterial({vertexColors:true,...surface('bark_platanus',.83),roughness:1.029})
 bark.color.setRGB(1.19,1.271,1.135)
 const map=detailMap('camphor_spray.webp',true),fold=detailMap('camphor_fold.webp')
 map.flipY=fold.flipY=false
 const props={map,side:T.DoubleSide,alphaTest:.219}
 const crown=new T.MeshLambertMaterial({...props,vertexColors:true,normalMap:fold,normalScale:new T.Vector2(.73,.73)})
 const depth=new T.MeshDepthMaterial({...props,depthPacking:T.RGBADepthPacking})
 crown.shadowSide=T.DoubleSide
 crown.color.setRGB(1.191,1.294,1.129)
 function gust(s){
  s.uniforms.standTime=wind
  s.vertexShader='uniform float standTime;\n'+s.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   vec3 q=(instanceMatrix*vec4(transformed,1.)).xyz;
   vec3 w=vec3(sin(standTime*1.13+dot(q,vec3(.517,.743,.295)))+.36*cos(2.865*standTime+dot(q.xz,vec2(2.114,1.763))));
   vec3 seg=vec3(dot(instanceMatrix[0].xyz,instanceMatrix[0].xyz),dot(instanceMatrix[1].xyz,instanceMatrix[1].xyz),dot(instanceMatrix[2].xyz,instanceMatrix[2].xyz));
   transformed+=(w*vec3(.044,.008,.019)*mat3(instanceMatrix))*smoothstep(2.2,9.8,q.y)/max(seg,vec3(.001));`)
 }
 crown.onBeforeCompile=s=>{
  gust(s)
  s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_maps>',`
   #include <normal_fragment_maps>
   normal=normalize(normal+mat3(viewMatrix)*vec3(0.,.63,0.));`)
 }
 depth.onBeforeCompile=gust
 depth.customProgramCacheKey=()=> 'wentai-wood-shade-1'
 crown.customProgramCacheKey=()=> 'wentai-wood-volume-1'
 return {bark,crown,depth}
}
function soil(){
 const c=document.createElement('canvas');c.width=c.height=128
 const g=c.getContext('2d'),grad=g.createRadialGradient(64,64,0,64,64,64)
 for(const [r,a]of [[0,.89],[.088,.74],[.184,.369],[.59,.191],[.91,.021],[1,0]])grad.addColorStop(r,'rgba(24,14,9,'+a+')')
 g.fillStyle=grad;g.fillRect(0,0,128,128)
 const geo=new T.PlaneGeometry(4.94,4.94)
 geo.rotateX(-Math.PI/2);geo.translate(0,.018,0)
 return {geo,mat:new T.MeshBasicMaterial({map:new T.CanvasTexture(c),transparent:true,depthWrite:false})}
}
export function flora(scene){
 const wind={value:0},mats=[branchMaterial(),leavesMaterial(wind)],shade=soil()
 const original=generator(421248),court=generator(284137),plants=[],counts=[0,0,0,0,0,0]
 scene.updateMatrixWorld()
 scene.traverse(o=>{
   for(const u of o.userData.saplings||[]){
    // A new tree in the service court must not rotate every tree downstream.
    const seed=u.courtyard?court:original
    let sp=u.species??(seed()>.52?1:0)
    const model=new T.Matrix4().makeRotationY(seed()*tau)
    model.scale(v(u.s,u.tall??u.s*(.939+.151*seed()),u.s))
    if(u.courtModel)continue // Keep the original layout stream for other sites.
    model.setPosition(u.x,0,u.z).premultiply(o.matrixWorld)
    model.elements[13]=deck({x:model.elements[12],z:model.elements[14]})
    // The ornamental cherries at Wentai are in leaf after the spring bloom.
    const north=model.elements[12]+69,east=model.elements[14]-5.5
    if(sp===2&&east>-109&&east<18&&north>-124&&north<4)sp=north<-48?1:0
    if(sp<2&&east>-80&&east< -7&&north> -107&&north< -70.25)sp+=4
    counts[sp]++
    plants.push({sp,model,x:model.elements[12],z:model.elements[14],owner:o})
   }
 })
 const root=new T.Group()
 root.name='南湖树木 · 梧桐、香樟、海棠、垂柳'
 scene.add(root)
 function batch(geometry,material,count,cast,name){
   const mesh=new T.InstancedMesh(geometry,material,count)
   mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
   mesh.castShadow=cast;mesh.receiveShadow=!!(material.isMeshStandardMaterial||material.isMeshLambertMaterial)
   // Wait for opaque architectural surfaces to write depth before sampling
   // the overlapping leaf atlas and the foliage lighting.
   if(material.alphaTest)mesh.renderOrder=620
   mesh.frustumCulled=false
   mesh.count=0;mesh.name=name
   root.add(mesh)
   return mesh
 }
 const willowBark=branchMaterial(true)
 const batches=counts.map((count,sp)=>[0,1,2].map(lod=>sp>3&&lod!==2?[]:nursery(sp%4,lod).map((g,j)=>
   batch(g,sp===3&&j===0?willowBark:mats[j],count,lod===0,'树种 '+sp+' · '+lod+(j?' 冠':' 枝')))))
 const ground=batch(shade.geo,shade.mat,plants.length,false,'树荫')
 ground.renderOrder=2
 const last=v(Infinity,Infinity,Infinity),orientation=new T.Quaternion()
 const depth=v(),frustum=new T.Frustum(),pv=new T.Matrix4()
 const bound=new T.Sphere(v(),12.6)
 const stand=woodlot(wind)
 const ready=Promise.all([loadModel('/woodlot_0.glb'),loadModel('/woodlot_1.glb')]).then(models=>{
  models.forEach((model,j)=>model.scene.traverse(o=>{
   if(!o.isMesh)return
   const sp=j+4,leaf=o.material.name==='WoodSprig'
   // The packed GLB decodes unsigned positions on the parent node. Bake
   // that transform once so instanceMatrix can stay in true site metres.
   o.updateWorldMatrix(true,false)
   const geom=o.geometry,src=geom.attributes.position
   const decoded=new T.BufferAttribute(new Float32Array(src.count*3),3)
   const pos=new T.Vector3()
   for(let k=0;k<src.count;k++){
    pos.fromBufferAttribute(src,k).applyMatrix4(o.matrixWorld)
    decoded.setXYZ(k,pos.x,pos.y,pos.z)
   }
   geom.setAttribute('position',decoded)
   geom.computeBoundingBox()
   geom.computeBoundingSphere()
   for(const lod of [0,1]){
    const mesh=batch(geom,leaf?stand.crown:stand.bark,counts[sp],lod===0,'树种 '+sp+' · '+lod+(leaf?' 冠':' 枝'))
    if(leaf)mesh.customDepthMaterial=stand.depth
    batches[sp][lod].push(mesh)
   }
  }))
  last.setScalar(Infinity)
 })
 function update(camera,t){
  wind.value=t
  const eye=camera.position
  if(eye.distanceToSquared(last)<.4&&orientation.angleTo(camera.quaternion)<.042)return
  last.copy(eye);orientation.copy(camera.quaternion)
  camera.updateMatrixWorld()
  frustum.setFromProjectionMatrix(pv.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
  // Keep the nearest two rows even behind the camera so they can cast
  // shadows and appear in the glass. At lake level keep the other shore.
  const glass=eye.distanceToSquared(depth.set(-113.46,8,-62.325))<86**2
  const shore=eye.z>480||eye.z<-175||eye.x< -230
  const fringe=(shore?295:glass?106:58)**2
  const limit=eye.y>47?Math.min(2400,eye.y*3.4+215):377
  for(const mesh of root.children)mesh.count=0
  for(const tree of plants){
    const sq=(tree.x-eye.x)**2+(tree.z-eye.z)**2
    if(sq>limit*limit)continue
    if(sq>fringe){
     bound.center.set(tree.x,5,tree.z)
     if(!frustum.intersectsSphere(bound))continue
    }
    const d=sq+(eye.y-4)**2
    const lod=d<42**2?0:d<116**2?1:2
    const group=batches[tree.sp]
    for(const m of group[lod].length?group[lod]:group[2])m.setMatrixAt(m.count++,tree.model)
    if(lod!==2&&tree.sp<4)ground.setMatrixAt(ground.count++,tree.model)
  }
  for(const m of root.children){
   m.visible=m.count>0
   if(m.visible){
    m.instanceMatrix.clearUpdateRanges()
    m.instanceMatrix.addUpdateRange(0,m.count*16)
    m.instanceMatrix.needsUpdate=true
   }
  }
 }
 return {root,update,ready}
}
