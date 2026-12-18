import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {loadModel} from './landmarkAssets.js'
import {crust} from './flavour.js'

// Only the player's close-up uses the individual rice grains. Group by finish
// once on load, preserving all colours but avoiding separate draws per spice.
export function supper(){
 const dish=new T.Group(),rice=new T.Group(),spoon=new T.Group()
 const bright=new T.MeshStandardMaterial({color:0xdee0df,metalness:.72,roughness:.187})
 const porcelain=new T.MeshStandardMaterial({vertexColors:true,roughness:.243,metalness:.079})
 const glaze=new T.MeshStandardMaterial({vertexColors:true,roughness:.406})
 const roast=new T.MeshStandardMaterial({vertexColors:true,roughness:.311,bumpMap:crust(),bumpScale:.00068})
 const ready=loadModel('/pilaf.glb').then(({scene})=>{
   const batches=new Map([[porcelain,[]],[glaze,[]],[roast,[]]])
   scene.updateMatrixWorld()
   scene.traverse(o=>{
    if(!o.isMesh)return
    const source=o.geometry,indices=source.index
    const u=source.attributes.uv,p=source.attributes.position,n=source.attributes.normal
    const mesh=new T.BufferGeometry()
    const count=indices?.count||p.count
    const xyz=new T.Vector3(),normal=new T.Matrix3().getNormalMatrix(o.matrixWorld)
    const P=new Float32Array(count*3),N=new Float32Array(count*3),C=new Float32Array(count*3),UV=new Float32Array(count*2)
    for(let j=0;j<count;j++){
       const i=indices?indices.getX(j):j
       xyz.fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld).toArray(P,j*3)
       xyz.fromBufferAttribute(n,i).applyNormalMatrix(normal).toArray(N,j*3)
       o.material.color.toArray(C,j*3)
       UV[j*2]=u.getX(i);UV[j*2+1]=u.getY(i)
    }
    for(const [key,data,k]of [['position',P,3],['normal',N,3],['color',C,3],['uv',UV,2]])mesh.setAttribute(key,new T.BufferAttribute(data,k))
    const id=o.material.name
    const material=/Glaze|Cobalt|Viridian/.test(id)?porcelain:/Shank|Fat|Braise|Char/.test(id)?roast:glaze
    batches.get(material).push(mesh)
    source.dispose();o.material.dispose()
   })
   for(const [m,items]of batches){
     if(!items.length)throw Error('缺少抓饭材质')
     const o=new T.Mesh(mergeGeometries(items),m)
     o.receiveShadow=true
     ;(m===porcelain?dish:rice).add(o)
     items.forEach(o=>o.dispose())
   }
 })
 dish.name='羊肉手抓饭'
 dish.add(rice,spoon)
 const scoop=new T.Mesh(new T.SphereGeometry(1,25,10,0,Math.PI*2,Math.PI/2,Math.PI/2),bright)
 bright.side=T.DoubleSide
 scoop.scale.set(.027,.012,.039)
 scoop.rotation.y=Math.PI/2
 spoon.add(scoop)
 const stem=new T.Mesh(new T.BoxGeometry(.152,.0038,.012),bright)
 stem.rotation.z=.316
 stem.position.set(.105,.017,0);spoon.add(stem)
 const bite=new T.Group()
 const lamb=new T.Mesh(new T.IcosahedronGeometry(.017,1),new T.MeshStandardMaterial({color:0x9e4b21,roughness:.361}))
 bite.add(lamb)
 const grain=new T.IcosahedronGeometry(.003,0),mat=new T.MeshStandardMaterial({color:0xffcf7b,roughness:.382})
 for(let i=0;i<28;i++){
   const m=new T.Mesh(grain,mat),q=Math.sqrt(i*.033)
   m.position.set(Math.cos(i*2.4)*.031*q,.012*(1-q),Math.sin(i*2.4)*.021*q)
   m.scale.x=1.68;m.rotation.y=i*.82
   bite.add(m)
 }
 spoon.add(bite)
 function hold(time,b,aspect){
   const f=T.MathUtils.clamp((2.2-time)/2.2,0,1)
   rice.position.y=time>0?-.029*f:0
   dish.scale.setScalar(.981)
   dish.rotation.set(.196+.118*b,-.092,.012-.022*b)
   const tight=1-T.MathUtils.smoothstep(aspect,.43,1.3)
   dish.position.set((.172-.084*b)*(1-tight)-.012*tight,-.217+.064*b-.08*tight,-.471+.045*b-.162*tight)
   const a=f*2.62%1
   const lift=Math.sin(Math.PI*T.MathUtils.smoothstep(a,.092,.99))
   const h=time>0?lift:0
   spoon.position.set(.036-.129*h,.131+rice.position.y+.089*h,.028+.271*h)
   spoon.rotation.set(.05+.08*h,-.678+.831*h-.489*tight*(1-h),.237-.354*h)
   bite.visible=time>0&&a>.148&&a<.604
 }
 return {dish,ready,hold}
}
