import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

// These are reductions of the playable bikes, with identical pivots, width,
// and ground contact. The parked stance and steering survive a change of LOD.
// The centre and rear axle share a single instance. A raised stand disappears
// on a moving bike and the complete front end turns about the headset.
export function cycleInstances(scene,material,twins){
 const world=new T.Matrix4(),pivot=new T.Matrix4(),angle=new T.Matrix4()
 const all=[]
 const shifted=(g,x,y,z)=>g.clone().translate(x,y,z)
 const sets=twins.map((mech,tag)=>{
   function group(g,label){
    const mesh=new T.InstancedMesh(g,material,384)
    mesh.name=(tag?'小红':'小青')+' · '+label
    mesh.frustumCulled=false
    mesh.castShadow=mesh.receiveShadow=true
    mesh.setColorAt(0,new T.Color(1,1,1))
    for(const attr of [mesh.instanceMatrix,mesh.instanceColor])attr.setUsage(T.DynamicDrawUsage)
    mesh.count=0
    scene.add(mesh)
    all.push(mesh)
    return mesh
   }
   const tail=shifted(mech.back,0,.33,-.565)
   const body=group(mergeGeometries([mech.body,tail]),'后架与车轮')
   const tyre=shifted(mech.front,0,-.49,.15)
   const fork=group(mergeGeometries([mech.bar,tyre]),'车把与前轮')
   const stand=group(shifted(mech.foot,.093,.306,-.337),'驻车脚架')
   const crank=group(mech.crank,'脚踏')
   for(const g of [tail,tyre,...Object.values(mech)])if(g!==mech.crank)g.dispose()
   return {body,fork,stand,crank}
 })
 function draw(mesh,matrix,tone){
  mesh.setMatrixAt(mesh.count,matrix)
  mesh.setColorAt(mesh.count++,tone)
 }
 return {
   begin(){for(const m of all)m.count=0},
   add(red,node,tone){
     const {body,fork,stand,crank}=sets[+red],pose=node.userData.motion
     draw(body,node.matrixWorld,tone)
     if(!pose.moving)draw(stand,node.matrixWorld,tone)
     world.multiplyMatrices(node.matrixWorld,pivot.makeTranslation(0,.82,.428)).multiply(angle.makeRotationY(-pose.steer))
     draw(fork,world,tone)
     world.multiplyMatrices(node.matrixWorld,pivot.makeTranslation(0,.33,-.051))
     if(red)world.multiply(angle.makeRotationX(pose.spin*.413))
     draw(crank,world,tone)
   },
   end(){for(const m of all){
    m.visible=m.count>0
    if(!m.visible)continue
    for(const attr of [m.instanceMatrix,m.instanceColor]){
     attr.clearUpdateRanges()
     attr.addUpdateRange(0,m.count*attr.itemSize)
     attr.needsUpdate=true
    }
   }}
 }
}
