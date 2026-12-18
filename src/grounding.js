import * as T from 'three'
import {deck} from './survey.ts'

// Soft penumbra directly below shoes, stands, tyres and paws. This pass
// supplements direct sun shadows in the shade, including after sunset.
export function contactShadows(scene){
 const actors=new Set()
 const track=root=>root.traverse(o=>{if(o.userData.footprint)actors.add(o)})
 const drop=root=>root.traverse(o=>actors.delete(o))
 track(scene)
 const c=document.createElement('canvas')
 c.width=c.height=96
 const g=c.getContext('2d'),f=g.createRadialGradient(48,48,0,48,48,48)
 for(const [r,a]of [[0,.7],[.26,.58],[.53,.33],[.78,.109],[1,0]])f.addColorStop(r,'rgba(20,14,8,'+a+')')
 g.fillStyle=f;g.fillRect(0,0,96,96)
 const material=new T.MeshBasicMaterial({map:new T.CanvasTexture(c),transparent:true,opacity:.87,depthWrite:false})
 const geo=new T.PlaneGeometry(1,1)
 geo.rotateX(-Math.PI/2)
 const pool=new T.InstancedMesh(geo,material,3000)
 pool.instanceMatrix.setUsage(T.DynamicDrawUsage)
 pool.count=0
 pool.renderOrder=2;pool.frustumCulled=false
 pool.name='轮胎、脚步与猫爪下的接触阴影'
 scene.add(pool)
 const mat=new T.Matrix4(),spot=new T.Vector3(),scale=new T.Vector3(),rot=new T.Quaternion(),euler=new T.Euler()
 function draw(eye){
  pool.count=0
  for(const o of actors){
   let root=o
   while(root&&root.visible)root=root.parent
   if(root||!o.parent||o.userData.seated)continue
   o.updateWorldMatrix(true,false)
   spot.setFromMatrixPosition(o.matrixWorld)
   if(spot.distanceToSquared(eye)>41**2)continue
   const m=o.matrixWorld.elements
   const a=Math.atan2(m[8],m[10])
   const type=o.userData.footprint
   const height=deck(spot)
   if(spot.y-height>1.16)continue
   const floor=spot.y-height>.34?spot.y:height
   const x=spot.x,z=spot.z
   const sn=Math.sin(a),cs=Math.cos(a)
   const slope=type==='bike'?Math.asin(T.MathUtils.clamp(m[9],-.22,.22)):0
   rot.setFromEuler(euler.set(-slope,a,0,'YXZ'))
   function add(w,d,l=0,r=0){
     spot.set(x+l*sn+r*cs,floor+.012+l*Math.sin(slope),z+l*cs-r*sn)
     mat.compose(spot,rot,scale.set(w,1,d))
     pool.setMatrixAt(pool.count++,mat)
   }
   if(type==='bike'){
    add(.67,2.18,-.066)
    add(.196,.487,.578)
    add(.191,.518,-.564)
    if(!o.userData.motion?.moving)add(.181,.237,-.432,.246)
   }else if(type==='stall'){
    add(3.64,1.849,.448)
    add(2.96,1.449,.448)
    if(o.userData.spokes){
     for(const s of [-1,1]){add(.177,.374,.59,1.278*s);add(.138,.148,-.134,1.14*s)}
    }else for(const r of [-1.044,1.044])for(const l of [.84,-.015])add(.18,.22,l,r)
    if(o.userData.parcels){add(.611,.837,.408,-1.498);add(.599,.722,-.028,-1.491)}
   }else if(type==='shuttle'){
    add(2.7,7.1,-.07)
    add(1.96,5.76,-.07)
    for(const z of [-1.94,1.037])for(const k of [-1,1])add(.431,.798,z,k*.92)
   }else if(type==='cat'){
    const rest=o.userData.resting
    add(.48,rest?.812:.669,-.063)
    add(.311,rest?.585:.437,-.085)
    for(const s of [-1,1]){
     add(.089,.145,rest?.169:.149,.043*s)
     add(.144,.191,-.057,.091*s)
    }
   }else{
    add(.836,.659)
    if((x-eye.x)**2+(floor-eye.y)**2+(z-eye.z)**2<9**2)for(const s of [-1,1])add(.298,.48,.029,s*.121)
   }
  }
  pool.visible=pool.count>0
  pool.instanceMatrix.clearUpdateRanges()
  pool.instanceMatrix.addUpdateRange(0,pool.count*16)
  pool.instanceMatrix.needsUpdate=true
 }
 return {track,drop,draw}
}
