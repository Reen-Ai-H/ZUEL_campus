import * as T from 'three'

// The detached camera may clip one side of Xiyuan. Keep the actual counter,
// fittings, drain covers and furniture in place. Both index buffers share the
// same vertex attributes, materials and transforms as the street-level model.
export function cutaway(block) {
 const list=[]
 block.updateMatrixWorld(true)
 const point=new T.Vector3()
 block.traverse(mesh=>{
   if(!mesh.isMesh||mesh.material?.isShaderMaterial||mesh.isInstancedMesh)return
   const original=mesh.geometry,g=original.attributes.position,idx=original.index
   if(!idx||!g)return
   if(mesh.material.transparent){list.push({mesh,original,low:null});return}
   const keep=new Uint8Array(g.count)
   const chosen=[]
   for(let i=0;i<g.count;i++){
     point.fromBufferAttribute(g,i).applyMatrix4(mesh.matrixWorld)
     if(point.y<1.536)keep[i]=1
   }
   for(let i=0;i<idx.count;i+=3){
     const a=idx.getX(i),b=idx.getX(i+1),c=idx.getX(i+2)
     if(keep[a]&&keep[b]&&keep[c])chosen.push(a,b,c)
   }
   if(chosen.length===idx.count)return
   const low=chosen.length?new T.BufferGeometry():null
   if(low){
     for(const [key,attr]of Object.entries(original.attributes))low.setAttribute(key,attr)
     low.setIndex(chosen);low.boundingSphere=original.boundingSphere
   }
   list.push({mesh,original,low})
 })
 let previous=false
 return enabled=>{
  if(previous===enabled)return
  previous=enabled
  for(const {mesh,original,low}of list){
    mesh.visible=!enabled||!!low
    mesh.geometry=enabled&&low?low:original
  }
 }
}
