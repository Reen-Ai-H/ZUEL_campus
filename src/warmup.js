import * as T from 'three'
import {worktop} from './worktop.js'
import {recipes} from './recipes.js'
import {waitForSurfaces} from './surfaces.js'
const nextPaint=()=>new Promise(resolve=>requestAnimationFrame(()=>resolve()))

// Compile the same program combinations with the actual lights and fog. Keep one
// reference to each material type so closing the last stand can't evict a shader.
export async function prepareGPU(world,step=(_message,_n)=>{}){
 const {scene,renderer,camera}=world
 const sample=new T.Group()
 worktop(recipes.lengmian,sample,'#872124')
 sample.visible=false
 sample.name='共享材质预编译'
 scene.add(sample)
 await waitForSurfaces()
 if(!world.film.enabled)await renderer.compileAsync(scene,camera)
 // The puddle pass renders in linear color with no output tone mapping. This is a
 // separate program variant in WebGL; a screen-only warmup misses those shaders.
 const preview=new T.WebGLRenderTarget(32,32)
 const original=renderer.getRenderTarget()
 try{
  renderer.setRenderTarget(preview)
  await renderer.compileAsync(scene,camera)
  // A few custom uniforms are bound lazily by onBeforeCompile.
  await waitForSurfaces()
  scene.remove(sample)
  step('铺好校道和店招',4)
  await nextPaint()
  const images=new Set()
  const take=tex=>{
    if(!tex?.isTexture||tex.isRenderTargetTexture||tex.isDepthTexture)return
    if(tex.image?.width&&tex.image?.height)images.add(tex)
  }
  scene.traverse(o=>{
    if(!o.material)return
    for(const m of Array.isArray(o.material)?o.material:[o.material]){
      for(const key of ['map','normalMap','roughnessMap','emissiveMap','metalnessMap','alphaMap'])take(m[key])
      if(m.uniforms)for(const u of Object.values(m.uniforms))take(u.value)
    }
  })
  let time=performance.now()
  for(const texture of images){
    renderer.initTexture(texture)
    if(performance.now()-time>45){
      await nextPaint()
      time=performance.now()
    }
  }
  step('摆好摊车和小青',5)
  await nextPaint()
  // compileAsync builds shader programs. It does not allocate geometry or
  // set up the first set of vertex arrays. Only expose each unique buffer
  // once to this small, offscreen pass. Leave private save state untouched.
  const restore=[],seen=new Set()
  const oldShadows=renderer.shadowMap.autoUpdate,dirty=renderer.shadowMap.needsUpdate
  try{
    renderer.shadowMap.autoUpdate=false
    renderer.shadowMap.needsUpdate=false
    scene.traverse(o=>{
      if(o.isLight||o.isCamera)return
      if(!o.visible||o.geometry||o.isSprite){
        restore.push([o,o.visible,o.frustumCulled,o.layers.mask])
        o.visible=true
        if(o.geometry||o.isSprite){
          // Layers skip just this mesh, preserving independently drawn children.
          if(seen.has(o.geometry)&&!o.isInstancedMesh)o.layers.disable(0)
          else {o.frustumCulled=false;seen.add(o.geometry)}
        }
      }
    })
    renderer.render(scene,camera)
  }finally{
    for(const [o,visible,frustum,mask]of restore){
      o.visible=visible
      o.frustumCulled=frustum
      o.layers.mask=mask
    }
    renderer.shadowMap.autoUpdate=oldShadows
    renderer.shadowMap.needsUpdate=dirty
  }
  step('准备下课',6)
  await nextPaint()
 }finally{
  renderer.setRenderTarget(original)
  preview.dispose()
 }
 scene.remove(sample)
 const keep=new Set()
 sample.traverse(n=>{
   if(n.material)keep.add(n.material)
   // Textures on the sample's placards are per-counter; they never need upload.
   if(n.geometry&&n.isMesh&&!n.isSprite&&!n.geometry.userData.sharedCart)n.geometry.dispose()
 })
 return keep
}
