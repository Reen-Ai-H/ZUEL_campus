import * as T from 'three'

// The forward path uses a constant number of finite point sources. Their
// mathematically zero contribution outside the cutoff needs no GGX evaluation.
// The guard is confined to the point-light loop of this project's Three build.
function trimLights(){
 const source=T.ShaderChunk.lights_fragment_begin
 const p=source.indexOf('getPointLightInfo( pointLight, geometryPosition, directLight );')
 const q=source.indexOf('RE_Direct( directLight,',p)
 const end=source.indexOf(';',q)
 if(p<0||q<p||end<=q||source.includes('nanhuRangeTest'))return
 const guard=`// nanhuRangeTest
   if(directLight.visible&&dot(geometryNormal,directLight.direction)>0.0){
   `
 T.ShaderChunk.lights_fragment_begin=source.slice(0,q)+guard+source.slice(q,end+1)+'}'+source.slice(end+1)
}
// Three's light count participates in its shader program cache key. Keep the
// forward pass constant while people cross districts, enter a room or take a cart.
export function lightPool(scene,count=6){
 trimLights()
 const slots=Array.from({length:count},()=>new T.PointLight(0,0,1,1.7))
 const markers=new Set()
 function track(source){
   source.layers.set(31)
   markers.add({source,point:new T.Vector3(),rank:0})
   return ()=>{for(const m of markers)if(m.source===source)markers.delete(m)}
 }
 scene.traverse(o=>{if(o.isPointLight)track(o)})
 scene.add(...slots)
 function update(pos){
    const choices=[]
    for(const m of markers){
      const s=m.source
      if(!s.intensity)continue
      let parent=s
      while(parent&&parent.visible)parent=parent.parent
      if(parent)continue
      s.getWorldPosition(m.point)
      const distance=m.point.distanceToSquared(pos)
      const reach=s.userData.sight||Math.max(22,(s.distance||0)+9)
      if(distance>=reach*reach)continue
      m.influence=1-T.MathUtils.smoothstep(distance,.539*reach*reach,reach*reach)
      // Keep the three entrance fittings live across the whole square.
      const d=s.userData.sight?distance*.021:distance
      m.rank=(d+1)/Math.pow(Math.max(1,s.intensity),.625)
      choices.push(m)
    }
    choices.sort((a,b)=>a.rank-b.rank)
    for(let i=0;i<slots.length;i++){
      const lamp=slots[i],m=choices[i]
      if(!m){lamp.intensity=0;continue}
      const s=m.source
      lamp.position.copy(m.point)
      lamp.intensity=s.intensity*m.influence
      lamp.color.copy(s.color)
      lamp.distance=s.distance
      lamp.decay=s.decay
    }
 }
 return {track,update}
}
