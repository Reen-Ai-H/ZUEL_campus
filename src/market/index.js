import * as T from 'three'
import {loadModel} from '../landmarkAssets.js'
import return_west from './block_return_west.json' with {type:'json'}
import return_east from './block_return_east.json' with {type:'json'}
import west from './block_west.json' with {type:'json'}
import east from './block_east.json' with {type:'json'}
import south from './block_south.json' with {type:'json'}
import north from './block_north.json' with {type:'json'}
import {finishMaterial,glassType} from './patina.js'
import {equipment,imprints} from './fixtures.js'
import {spill} from './spill.js'
import {simmer} from './steam.js'
import {cutaway} from './cutaway.js'
import {tenants} from './tenants.js'
import {shopGlass} from './shopGlass.js'
import {returnViews} from './sightlines.js'
import plan from '../marketPlan.json' with {type:'json'}

const locations={return_west:'/xiyuan_return_west.glb',return_east:'/xiyuan_return_east.glb',west:'/xiyuan_west.glb',east:'/xiyuan_east.glb',north:'/xiyuan_north.glb',south:'/xiyuan_south.glb'}
export function marketStreet(root){
 const roots={},particles=[],materials=new Map(),sections={}
 const blocks={west,east,south,north,return_west,return_east}
 const light=spill()
 const optics=shopGlass(light.dim)
 const jobs=[]
 for(const [zone,path]of Object.entries(locations)){
  const block=roots[zone]=new T.Group()
  block.name='西苑 · '+({return_west:'易乐源巷口院落',return_east:'政院东里',west:'西排',east:'东排',south:'街口',north:'北段'})[zone]
  const back=zone.startsWith('return_')
  function overhead(label,x,z,width,depth,height){
   const part=new T.Group()
   part.name='西苑 · '+label
   part.position.set(x,0,z)
   part.userData.headroom={width,depth,height}
   block.add(part)
  }
  if(blocks[zone].trees?.length)block.userData.saplings=blocks[zone].trees.map(([x,z,s,tall])=>({x,z,s,tall,courtyard:back}))
  if(zone==='return_west'){
   overhead('生活院落雨棚',-26.881,-26.113,8.4,2.9,2.075)
  }
  // Projecting fittings constrain the chase camera independently of feet.
  for(const q of plan){
   if(zone!==q.zone)continue
   if([0,1,7,12,13,15,16,17,20,21,25,26,28,29,31,32].includes(q.id))
    overhead('沿街布篷',q.x,q.z+q.orient*.828,q.w,1.85,1.735)
  }
  if(back)for(const [,model,x,y,z] of blocks[zone].props){
   if(model.startsWith('air')&&y<4.19)overhead('后厨外机支架',x,z,1.59,1.05,y-.687)
  }
  block.userData.solids=(blocks[zone].solids||[]).map(([x,z,r])=>({x,z,r}))
  if(zone==='west'||zone==='east'){
   const side=zone==='west'?1:-1
   for(const center of [-18.3,10.6]){
    const width=center<0?3:3.2
    overhead('巷口灯箱',center*side,-8.586*side,width,1.296,2.353)
    overhead('侧门挑檐',center*side,-12.626*side,width+.38,6.93,2.035)
    overhead('后巷墙面管线',center*side,-17.174*side,10.38,2.874,2.112)
   }
  }
  root.add(block)
  jobs.push(loadModel(path).then(asset=>{
    asset.scene.traverse(o=>{
     if(!o.isMesh)return
     const key=o.material.name
     const id=back?'back/'+key:key
     if(!materials.has(id)){
      const m=o.material
      if(!glassType(key))finishMaterial(m,particles,!!o.geometry.attributes.uv1,back)
      materials.set(id,m)
     }
     o.material=materials.get(id)
     if(glassType(key))optics.glaze(o)
     o.castShadow=false
     o.receiveShadow=true
     o.renderOrder=o.material.userData.xiyuanOrder||0
    })
    block.add(asset.scene)
  }))
 }
 const depth=[]
 jobs.push(loadModel('/xiyuan_sun.glb').then(asset=>{
   const mat=new T.MeshBasicMaterial({side:T.DoubleSide})
   asset.scene.traverse(mesh=>{
    if(!mesh.isMesh)return
    const zone=mesh.material.name.split('@')[0]
    if(!blocks[zone])throw Error('无对应街段的日照几何 '+zone)
    mesh.layers.set(28)
    mesh.name='西苑 · 太阳投影 / '+zone
    mesh.castShadow=true
    mesh.material=mat
    depth.push({mesh,zone})
   })
   asset.scene.name='西苑 · 独立投影网格'
   root.add(asset.scene)
 }))
 let stock
 const vapor=simmer(blocks,roots)
 const sellers=tenants(root)
 jobs.push(Promise.all([loadModel('/xiyuan_fittings.glb'),loadModel('/xiyuan_fittings_far.glb')])
   .then(([g,lod])=>{stock=equipment(g,lod,blocks,roots,root)}))
 imprints(roots,particles)
 const rear={west:true,east:true}
 let level=-1
 function update(camera,westShown,eastShown,dark,seconds){
  const eye=camera.position
  const close=eye.y>33||eye.x**2+eye.z**2<170**2
  roots.west.visible=roots.east.visible=close
  if(close)returnViews(camera,rear)
  roots.return_west.visible=close&&westShown&&rear.west
  roots.return_east.visible=close&&eastShown&&rear.east
  roots.west.userData.cut=!westShown
  roots.east.userData.cut=!eastShown
  sections.west?.(!westShown)
  sections.east?.(!eastShown)
  roots.north.visible=close||Math.abs(eye.x-45)<139&&Math.abs(eye.z)<121
  roots.south.visible=close||Math.abs(eye.x+45)<139&&Math.abs(eye.z)<121
  for(const {mesh,zone}of depth)mesh.visible=zone==='return_west'?close&&westShown:
    zone==='return_east'?close&&eastShown:roots[zone].visible&&!roots[zone].userData.cut
  stock?.(camera)
  sellers(camera,seconds,roots)
  vapor(seconds,dark,eye)
  if(level!==dark){
   level=dark;light.dim.value=dark
   for(const v of particles){
    if(v.uniform)v.uniform.value=dark
    else v.m.emissiveIntensity=v.day+v.night*dark
   }
  }
 }
 return {roots,ready:Promise.all(jobs).then(()=>{
   level=-1
   for(const side of ['west','east'])sections[side]=cutaway(roots[side])
 }),receive:light.receive,mirror:optics.mirror,update}
}
