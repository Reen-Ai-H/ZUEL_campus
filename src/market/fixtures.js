import {lowerInGlass,omitInGlass} from '../viewDetail.js'
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {detailMap} from '../surfaces.js'
import press from './press.json' with {type:'json'}
import plan from '../marketPlan.json' with {type:'json'}

const q=new T.Quaternion(),p=new T.Vector3(),size=new T.Vector3(),m4=new T.Matrix4()
function placement(rec,w=1,h=w,d=w){
 p.fromArray(rec,2);q.fromArray(rec,5).normalize()
 return m4.compose(p,q,size.set(w,h,d))
}
export function imprints(roots,emitters){
 const buckets=new Map()
 for(const entry of press.list){
  const [id,kind]=entry
  const w=entry[9],h=entry[10],slot=entry[11]
  const [a,x,y,s,t]=press.regions[slot]
  const zone=entry[12]||plan[id].zone
  const key=zone+':'+a
  if(!buckets.has(key))buckets.set(key,{a,zone,batch:[]})
  const group=buckets.get(key)
  const panel=new T.PlaneGeometry(1,1)
  const light=({sub:.63,cloth:.393,lacquer:.26,blade:.905,upper:.689,poster:.05,menu:.289,special:.176,band:.036,parcel:0,take:.289})[kind]||0
  const uv=panel.getAttribute('uv')
  for(let i=0;i<4;i++)uv.setXY(i,T.MathUtils.lerp(x,s,uv.getX(i)),T.MathUtils.lerp(y,t,uv.getY(i)))
  panel.applyMatrix4(placement(entry,w,h,1))
  panel.setAttribute('watt',new T.Float32BufferAttribute([light,light,light,light],1))
  group.batch.push(panel)
 }
 const dim={value:0}
 for(const {zone,a,batch} of buckets.values()){
  const map=detailMap('xy_print_'+a+'.webp',true)
  const m=new T.MeshStandardMaterial({map,alphaTest:.387,metalness:.043,roughness:.542})
  m.name='西苑 · 印刷灯片'
  m.onBeforeCompile=s=>{
   s.uniforms.glowTime=dim
   s.vertexShader='attribute float watt;varying float energy;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nenergy=watt;')
   s.fragmentShader='varying float energy;uniform float glowTime;\n'+s.fragmentShader.replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
    float luma=dot(vec3(.213,.71,.077),diffuseColor.rgb);
    totalEmissiveRadiance+=diffuseColor.rgb*energy*(.164+glowTime*1.667)*(.83+.274*luma);
    // Lightbox vinyl diffuses the incident light inside the frame. Prevent
    // a local lamp and the box's own field from bleaching out dark type.
    diffuseColor.rgb*=1.-.37*glowTime*smoothstep(.11,.31,energy);
   `)
  }
  m.customProgramCacheKey=()=> 'xiyuan-sign-letter-2'
  const mesh=new T.Mesh(mergeGeometries(batch),m)
  for(const p of batch)p.dispose()
  mesh.name='西苑 · 店招和门牌 / '+zone
  mesh.receiveShadow=true;mesh.castShadow=false
  roots[zone].add(mesh)
 }
 emitters.push({uniform:dim})
}
function geometrySet(asset){
 const origins=new Map()
 const v=new T.Vector3(),n=new T.Vector3(),matrix=new T.Matrix3()
 asset.scene.updateMatrixWorld(true)
 asset.scene.traverse(o=>{
  if(!o.isMesh)return
  const [key,kind]=o.material.name.split('__')
  if(!kind)throw Error('陈设没有名称 '+o.material.name)
  if(!origins.has(key))origins.set(key,{pos:[],norm:[],rgb:[],surface:[],indices:[]})
  const {pos,norm,rgb,surface,indices}=origins.get(key)
  const g=o.geometry,start=pos.length/3,attrs=g.attributes,mat=o.material
  matrix.getNormalMatrix(o.matrixWorld)
  for(let i=0;i<attrs.position.count;i++){
   v.fromBufferAttribute(attrs.position,i).applyMatrix4(o.matrixWorld)
   n.fromBufferAttribute(attrs.normal,i).applyNormalMatrix(matrix)
   pos.push(v.x,v.y,v.z);norm.push(n.x,n.y,n.z)
   const visible=attrs.color?.getX(i)??1
   rgb.push(mat.color.r*visible,mat.color.g*visible,mat.color.b*visible)
   surface.push(mat.roughness,mat.metalness,kind==='XYCool'?1:kind==='LED'?1.4:kind==='XYFlame'?.8:0)
  }
  for(let i=0;i<g.index.count;i++)indices.push(start+g.index.getX(i))
 })
 const base=new Map()
 for(const [key,s]of origins){
  const geo=new T.BufferGeometry()
  for(const [k,arr]of [['position',s.pos],['normal',s.norm],['color',s.rgb],['stats',s.surface]])
   geo.setAttribute(k,new T.Float32BufferAttribute(arr,3))
  geo.setIndex(s.indices);base.set(key,geo)
 }
 return base
}
export function equipment(asset,simple,blocks,roots,root){
 const base=geometrySet(asset),back=geometrySet(simple)
 const groups=new Map()
 for(const [zone,items]of Object.entries(blocks)){
  for(const placement of items.props){
   const prop=placement[1],key=prop
   if(!groups.has(key))groups.set(key,{zone,prop,items:[]})
   groups.get(key).items.push([placement,zone])
  }
 }
 const mat=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,envMapIntensity:1.248})
 mat.forceSinglePass=true;mat.name='西苑 · 店用品'
 const dust=detailMap('runoff_mask.webp')
 mat.onBeforeCompile=s=>{
  s.uniforms.flaws={value:dust}
  s.vertexShader='attribute vec3 stats; varying vec3 typeAt,stockPt;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n typeAt=stats;stockPt=position;')
  s.fragmentShader='varying vec3 typeAt,stockPt; uniform sampler2D flaws;\n'+s.fragmentShader.replace('#include <color_fragment>',`
   #include <color_fragment>
   vec2 planeUV=vec2(stockPt.x+stockPt.z*.593,stockPt.y+stockPt.z*.731);
   vec3 grit=texture2D(flaws,planeUV*vec2(2.53,1.7)).rgb;
   float dull=smoothstep(.45,.84,grit.g)*(.21+grit.r);
   float baseShade=.119*(1.-smoothstep(.0,.15,stockPt.y));
   diffuseColor.rgb*=.952+.099*grit.r-.173*dull-baseShade;
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.231,.131,.064),.213*dull*smoothstep(.4,.8,grit.b));
   `).replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\nmetalnessFactor=typeAt.y;')
   .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=clamp(typeAt.x+.151*dull,.19,.95);')
   .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance=typeAt.z*diffuseColor.rgb*1.291;')
 }
 mat.customProgramCacheKey=()=> 'street-fridge-bracket-3'
 // Use a single instanced draw per prop across all sectors. Reject fittings
 // behind an opaque party wall before moving matrices into the GPU buffer.
 const records=[]
 for(const {prop,items} of groups.values()){
  if(!base.has(prop))throw Error('未制作的西苑陈设 '+prop)
  const high=prop.startsWith('sillPlant')||prop.startsWith('air')
  const range=high?86:/fridge|supply|stool|table|fan/.test(prop)?52:35
  const full=base.get(prop),lite=back.get(prop)
  if(!lite)throw Error('陈设缺少远景 '+prop)
  lowerInGlass(full,lite)
  const make=(geo,isNear)=>{
   const inst=new T.InstancedMesh(geo,mat,items.length)
   inst.name='西苑 · '+prop+(isNear?' · 近':' · 远')
   inst.castShadow=high&&isNear&&!prop.startsWith('sillPlant')
   inst.receiveShadow=true;inst.frustumCulled=false;inst.instanceMatrix.setUsage(T.DynamicDrawUsage)
   if(!isNear&&!/^(air|fridge|supply|stool|table|sillPlant|dessertcase)/.test(prop))omitInGlass(inst)
   root.add(inst)
   return {inst,last:[],count:0,changed:false}
  }
  const near=make(full,true),far=make(lite,false)
  const parts=items.map(([row,zone])=>{
   const owner=plan[row[0]]
   const matrix=placement(row,row[9]).clone()
   return {owner,zone,matrix,x:row[2],y:row[3],z:row[4],depth:row[10]==='lane'?0:owner.orient*(owner.z-row[4])}
  })
  const transition=high?13.41:/fridge|supply|stool|table|fan|crate/.test(prop)?10.66:8.34
  records.push({near,far,parts,range:range*range,high,transition})
 }
 const facing=new T.Vector3(),clip=new T.Frustum(),pv=new T.Matrix4()
 const envelope=new T.Sphere(new T.Vector3(),1)
 return camera=>{
  const eye=camera.position
  camera.getWorldDirection(facing)
  clip.setFromProjectionMatrix(pv.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
  for(const rec of records){
   const {near,far,parts,range,high,transition}=rec
   near.count=far.count=0;near.changed=far.changed=false
   for(const item of parts){
    const {owner,zone,x,y,z,depth}=item
    if(!roots[zone].visible)continue
    const dx=x-eye.x,dz=z-eye.z,dy=y-eye.y
    const d2=dx*dx+dz*dz+dy*dy
    if(d2>range)continue
    if(facing.x*dx+facing.y*dy+facing.z*dz<-(high?7.5:3.7))continue
    // Nearby fittings can reflect in the opposite window. Keep a guard
    // band for their shadows and reflections, then reject distant interiors.
    if(d2>(high?21:12)**2){
     envelope.center.set(x,y+.582,z)
     envelope.radius=high?3.976:2.893
     if(!clip.intersectsSphere(envelope))continue
    }
    if(roots[zone].userData.cut&&high)continue
    if(!high&&depth>.26&&owner.id!==4&&!roots[zone].userData.cut){
     const outside=(eye.z-owner.z)*owner.orient
     if(outside<-.72)continue
     const t=depth/Math.max(.12,outside+depth)
     if(Math.abs(x-dx*t-owner.x)>owner.w*.5+1.01||y-dy*t>3.38)continue
    }
    const cutoff=transition+(item.close?1.08:0)
    item.close=d2<cutoff*cutoff
    const group=item.close?near:far
    const index=group.count++
    if(group.last[index]!==item){
     group.last[index]=item;group.inst.setMatrixAt(index,item.matrix);group.changed=true
    }
   }
   for(const {inst,last,count,changed}of [near,far]){
    inst.count=count;inst.visible=count>0
    if(changed&&count){
     inst.instanceMatrix.clearUpdateRanges()
     inst.instanceMatrix.addUpdateRange(0,count*16)
     inst.instanceMatrix.needsUpdate=true
    }
    last.length=count
   }
  }
 }
}
