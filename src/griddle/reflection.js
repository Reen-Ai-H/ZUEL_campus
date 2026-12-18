import * as T from 'three'
import {closeShadows} from './contact.js'

// Camera below the working surface looking back up. Crop the frustum at
// the four physical corners of the 732 x 504 mm plate. Shared light layers
// avoid both another full street pass and different lighting for the food.
const mounted=new WeakMap()
const layer=27
export function reflectCounter(renderer,scene,eye){
 mounted.get(scene)?.draw(renderer,eye)
}
export function mountReflection(root,mat,kit,dish,extras=[]){
 const contact=closeShadows(root,mat,kit,dish,extras)
 let scene=root
 while(scene.parent)scene=scene.parent
 const rt=new T.WebGLRenderTarget(576,396,{
  type:T.HalfFloatType,minFilter:T.LinearMipmapLinearFilter,generateMipmaps:true,depthBuffer:true
 })
 rt.texture.name='冷面铁板 · 灯条、锅铲与食物的近场倒影'
 const camera=new T.PerspectiveCamera()
 camera.name='工作台油膜'
 camera.layers.set(layer)
 const centre=new T.Vector3(),target=new T.Vector3(),clear=new T.Color()
 const previous=new T.Vector3(Infinity,0,0),present=new T.Vector3()
 const linked=[],lightLayers=[]
 let last=-1e5,wasMoving=false,wasServing=false,prepared=false
 const link=mat.liveMirror
 link.benchMap.value=rt.texture
 root.traverse(o=>{
  // Exclude the mirror surface, vapor cards and point-sized oil beads.
  if(o.isMesh&&o.material!==mat&&!o.material.isShaderMaterial&&!o.isInstancedMesh){
   o.layers.enable(layer)
   linked.push(o)
  }
 })
 // Point lights kept on 31 are markers, not extra renderable emitters.
 scene.traverse(o=>{
  if(o.isLight&&o.layers.isEnabled(0)){
   o.layers.enable(layer);lightLayers.push(o)
  }
 })
 const sheet=dish.group
 const mitts=[]
 root.traverse(o=>{if(o.name==='厨师 · 薄手套')mitts.push(o.parent)})
 function draw(renderer,eye){
  if(!root.visible)return
  const now=performance.now()
  const moving=mitts.some(o=>o.visible)||kit.boxLid.rotation.x<-.025
  const action=moving||wasMoving||wasServing!==sheet.visible
  wasMoving=moving;wasServing=sheet.visible
  if(!action&&now-last<(sheet.visible?73:184)&&previous.distanceToSquared(eye.position)<.0000012&&renderer.domElement.dataset.capture!=='movie')return
  previous.copy(eye.position)
  last=now
  root.updateWorldMatrix(true,true)
  centre.set(0,1.041,-.355).applyMatrix4(root.matrixWorld)
  const gap=eye.position.y-centre.y
  if(gap<.04||gap>3.6){link.benchOn.value=0;return}
  camera.position.copy(eye.position);camera.position.y=centre.y-gap
  // Minus Z of the actual cart is at the top of the mirror, including
  // when the player repositions or rotates the cart in the street.
  camera.up.set(0,0,-1).transformDirection(root.matrixWorld)
  target.copy(camera.position);target.y+=1
  camera.lookAt(target)
  camera.updateMatrixWorld()
  present.copy(centre).applyMatrix4(camera.matrixWorldInverse)
  const near=gap+.00021,ratio=near/gap
  camera.near=near
  camera.far=gap+2.138
  camera.projectionMatrix.makePerspective((present.x-.372)*ratio,(present.x+.372)*ratio,
    (present.y+.258)*ratio,(present.y-.258)*ratio,near,camera.far)
  camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
  link.benchClip.value.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
  const old=renderer.getRenderTarget(),update=renderer.shadowMap.needsUpdate,auto=renderer.shadowMap.autoUpdate
  const sky=scene.background,alpha=renderer.getClearAlpha()
  renderer.getClearColor(clear)
  try{
   renderer.shadowMap.autoUpdate=renderer.shadowMap.needsUpdate=false
   if(!prepared){
    // Use the actual linear HDR target and the active scene light count.
    // The first egg cannot block on compilation between two hand poses.
    renderer.setRenderTarget(rt)
    renderer.compileAsync(root,camera,scene)
    contact.prepare(renderer)
    prepared=true
   }
   contact.draw(renderer)
   scene.background=null
   renderer.setClearColor(0x000000,0)
   renderer.setRenderTarget(rt)
   renderer.render(scene,camera)
   link.benchOn.value=1
  }finally{
   renderer.setRenderTarget(old)
   renderer.setClearColor(clear,alpha)
   scene.background=sky
   renderer.shadowMap.needsUpdate=update
   renderer.shadowMap.autoUpdate=auto
  }
 }
 const item={draw}
 mounted.set(scene,item)
 return ()=>{
  if(mounted.get(scene)===item)mounted.delete(scene)
  for(const o of [...linked,...lightLayers])o.layers.disable(layer)
  link.benchOn.value=0;link.benchMap.value=null
  rt.dispose();contact.dispose()
 }
}
