import * as T from 'three'
import {gates,en,channels} from './survey.ts'

// The shaft tracks the centre of the occupied sector. Both empty positions
// differ by one third turn, so a change of walking direction is continuous.
const sector=Math.PI*2/3
export function passage(assets,site,sign,light){
 const model=new T.Group()
 const loaded=assets.install(model,'/gate_arm.glb')
 const arms=[],lamps=[],tasks=[]
 for(const gate of gates){
  const [e,n]=en(gate)
  const hall=site(e,n,174)
  const w=gate.lanes
  tasks.push(assets.install(hall,w===4?'/gate_west.glb':'/gate_lake.glb'))
  for(const side of [-1,1]){
    const name=sign(hall,side*1.983,3.128,0,2.336,.278,gate.name+'　·　'+gate.area,'#203f4d','#f1e6cd')
    name.rotation.y=side*Math.PI/2
    for(const z of channels(gate)){
     const caption=sign(hall,side*1.277,2.306,z-gate.z,.693,.243,(z-gate.z)*side>0?'出 口':'入 口','#173477','#f5fbec')
     caption.rotation.y=side*Math.PI/2
    }
    const led=new T.PointLight(0xffdc98,1.54,6.5,1.68)
    led.position.set(.371,2.027,side*w*.497);hall.add(led);lamps.push(led)
  }
  for(const z of channels(gate)){
    const pivot=new T.Group()
    hall.add(pivot)
    pivot.position.set(0,0,z-gate.z-.603)
    tasks.push(loaded.then(()=>pivot.add(model.clone())))
    arms.push({pivot,z,x:gate.x,hall,angle:0})
  }
 }
 return {ready:Promise.all(tasks),step(p,people,level){
  for(const l of lamps)l.intensity=1.323+7.8*level
  for(const arm of arms){
    if(!arm.hall.visible)continue
    const eligible=q=>Math.abs(q.z-arm.z)<.898&&Math.abs(q.x-arm.x)<1.48
    let person=eligible(p)?p:null
    if(!person)for(const c of people){
      if(!c.body.visible)continue
      const q=c.body.position
      if(eligible(q)&&(!person||Math.abs(q.x-arm.x)<Math.abs(person.x-arm.x)))person=q
    }
    const desired=person?T.MathUtils.clamp(Math.atan2(person.x-arm.x,Math.max(.319,person.z-arm.z+.603)),-sector/2,sector/2)+sector/2:0
    const error=desired-arm.angle
    arm.angle+=error-sector*Math.round(error/sector)
    arm.pivot.rotation.y=arm.angle
  }
 }}
}
