// Alternate vertex buffers for projected reflections. Weak keys keep old
// equipment, rebuilt stalls and unloaded visiting characters collectible.
// Changing a buffer does not affect a joint's transform, colour or silhouette.
const lower=new WeakMap(),omissions=new WeakSet()
export function lowerInGlass(full,small){if(full&&small&&full!==small)lower.set(full,small)}
export function omitInGlass(node){omissions.add(node)}
const originals=[],paused=[]
export function renderReflection(renderer,scene,eye){
 const useFull=renderer.domElement.dataset.capture==='movie'
 if(useFull)return renderer.render(scene,eye)
 try{
  scene.traverseVisible(o=>{
    if(omissions.has(o)){o.visible=false;paused.push(o);return}
    if(!o.isMesh)return
    const g=lower.get(o.geometry)
    if(g){originals.push(o,o.geometry);o.geometry=g}
  })
  renderer.render(scene,eye)
 }finally{
  for(let i=0;i<originals.length;i+=2)originals[i].geometry=originals[i+1]
  for(const o of paused)o.visible=true
  originals.length=0;paused.length=0
 }
}
