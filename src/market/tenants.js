import {person} from '../people.ts'
import plan from '../marketPlan.json' with {type:'json'}
import returns from './returns.json' with {type:'json'}
import * as T from 'three'

// Unobtrusive movement *inside* individual counters. They share the cast's
// existing joints, dimensions, stage time and lighting. The order-taking
// actors and owners of movable stalls are managed separately in kiosk.ts.
function workSpot(q){
 const i=q.id,kind=q.trade,w=q.w
 if(q.counter)return q.counter
 if(kind==='diner'||kind==='portal')return null
 if(kind==='inn')return [i%2?-.36:.63,-q.depth+1.315,.1,false]
 if(kind==='wok'){
  if(i===2)return [2.029,-2.485,.288,false]
  if(i===11)return [.797,-3.661,.423,true]
  if([0,16,26].includes(i))return [-.442,-1.434,.337,true]
  return [w<6?-.513:-.699,-q.depth+1.431,.231,true]
 }
 if(kind==='tea'||i===3)return [-.378,-2.979-(i%4)*.271,.327,true]
 const sign=[1,5,12,17,20,21,25,29,31].includes(i)?1:-1
 return [sign*(w*.102-.31),-1.347-.154*((i+2)%3),.432,true]
}
export function tenants(root){
 const actors=[]
 const lane=returns.stores.map(({idx,names,x,z})=>({
  id:90+idx,title:names[0],x,z,orient:1,w:4.76,zone:'return_west',
  counter:[null,[-.032,-1.984,.284,true],[-.956,-1.78,.219,true],
           [.451,-2.073,.264,true],[-.596,-2.216,.308,true]][idx]
 }))
 for(const q of [...plan,...lane]){
  const spot=workSpot(q)
  if(!spot)continue
  const [x,z,range,chef]=spot
  const a=person(422+q.id*7,chef)
  const o=a.body
  o.name=q.title+' · 店员'
  o.userData.isActor=true
  o.scale.setScalar((chef?.989:1.006)+.018*(q.id%4))
  const face=q.orient>0?0:Math.PI
  const px=q.x+q.orient*x,pz=q.z+q.orient*z
  o.position.set(px,q.counter?.061:.038,pz);o.rotation.y=face
  o.visible=false
  root.add(o);actors.push({a,q,px,pz,range,face})
 }
 const dir=new T.Vector3()
 return (camera,t,roots)=>{
   const eye=camera.position
   camera.getWorldDirection(dir)
   for(const {a,q,px,pz,range,face}of actors){
     const o=a.body,dx=eye.x-px,dz=eye.z-pz,c=roots[q.zone]
     const cut=c.userData.cut
     const depth=(q.z-pz)*q.orient
     const through=dz*q.orient
     o.visible=c.visible&&dx*dx+dz*dz+eye.y*eye.y<51**2&&
      (cut||through>.14&&Math.abs(px+dx*depth/through-q.x)<q.w*.5+.79&&
       (eye.y-1.1)*depth/through<2.21)&&dx*dir.x+dz*dir.z<3.67
     if(!o.visible)continue
     const phase=t*(.698+.033*(q.id%7))+q.id*5.476
     const easing=Math.sin(phase*.72)
     const idle=T.MathUtils.smoothstep(Math.abs(easing),.37,.77)
     const hand=phase*.771+.238*Math.sin(phase*.63)
     o.position.x=px+range*Math.tanh(easing*2.23)
     o.rotation.y=face+.429*Math.sin(phase*.951)+.069*Math.cos(phase*2.361)
     a.pose(t*.728+q.id*.57,(1.-idle)*.314,idle>.762&&Math.cos(hand)>.012,0,eye.distanceTo(o.position))
   }
 }
}
