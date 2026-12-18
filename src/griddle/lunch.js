import * as T from 'three'
import {noodles} from './sheet.js'
import {piece} from './catalogue.js'
import {offsets} from './packing.js'

// The food inside the player's box is the same cut ribbon as on the iron.
// Use the five actual section transforms, at rest between the two rows.
// Only one high resolution tray, one set of uniforms and one pick per stage.
export function openLunch(){
 const root=new T.Group(),serving=noodles(),bottom=piece('boxBottom'),lid=piece('boxLid')
 root.name='外带 · 烤冷面'
 root.userData.grip='plate'
 const pick=new T.Mesh(new T.CylinderGeometry(.00162,.00089,.161,9),new T.MeshStandardMaterial({color:0xd3a56a,roughness:.573}))
 pick.name='餐签';pick.receiveShadow=true
 const top=new T.Mesh(new T.CylinderGeometry(.0021,.00152,.013,9),pick.material)
 top.position.y=.073;pick.add(top)
 root.add(bottom,lid,serving.group,pick)
 lid.position.set(0,.052,-.0585)
 lid.rotation.x=-2.727
 serving.show(.984,.927,0,1,1,1,1,1,0,false)
 const scale=new T.Vector3(1,.904,.856),pos=new T.Vector3(),q=new T.Quaternion(),angles=new T.Euler()
 const base=new T.Vector3(),arm=new T.Vector3(),zero=new T.Vector3()
 const slices=serving.uniforms.slices.value
 const ease=T.MathUtils.smoothstep
 function place(i,x,y,z,pitch,yaw,roll,hide=false){
  q.setFromEuler(angles.set(pitch,yaw,roll,'YXZ'))
  pos.set(-.046*(i-2),0,0).applyQuaternion(q)
  pos.x+=x;pos.y+=y;pos.z+=z
  slices[i].compose(pos,q,hide?zero:scale)
 }
 const anchor=new T.Vector3(),mouth=new T.Vector3(),inv=new T.Quaternion()
 const axis=new T.Vector3(0,1,0),boom=new T.Vector3()
 let hand
 function useHand(obj){
   hand?.removeFromParent()
   hand=obj
   hand.visible=false
   root.add(hand)
 }
 const order=[1,1,2,0,0],centres=[[-.0055,.024],[-.02375,-.0235],[.049,-.023]]
 function hold(time){
   const progress=time>0?T.MathUtils.clamp((2.2-time)/2.2,0,.999999):0
   const beat=progress*3,which=Math.floor(beat),u=beat-which
   const lift=ease(u,.159,.645),away=ease(u,.667,.966)
   const [cx,cz]=centres[which]
   const next=centres[Math.min(which+1,2)]
   // The pick moves in the box frame. The eye is outside this frame, so
   // transform the mouth back to it instead of pushing through the front wall.
   inv.copy(root.quaternion).invert()
   mouth.set(-.011,-.224,-.223).sub(root.position).applyQuaternion(inv)
   anchor.set(cx,.00379,cz).lerp(mouth,lift)
   anchor.y+=.158*Math.sin(lift*Math.PI)
   const narrow=1-ease(root.position.x,.047,.184)
   anchor.x-=(.044-.051*narrow)*Math.sin(lift*Math.PI)
   for(const [j,[dx,dz,bias]] of offsets.entries()){
    const i=j<3?j+2:j-3,active=order[j]===which
    const f=active?lift:0
    const x=dx+(active?anchor.x-cx:0),y=active?anchor.y+(dx-cx)*.253*f:.00379,z=dz+(active?anchor.z-cz+(dx-cx)*.266*f:0)
    const eaten=order[j]<which||active&&u>.653
    place(i,x,y,z,.151*f-.043*Math.sin(j*6.87),bias-.311*f,.091*Math.cos(j*4.81)+.264*f,eaten)
   }
   base.copy(anchor)
   if(away>0){
     base.lerp(arm.set(next[0],.00379,next[1]),away)
     base.y+=.147*Math.sin(away*Math.PI)
     base.x-=.039*Math.sin(away*Math.PI)
   }
   base.y+=.014
   const reach=time>0?ease(progress,.0,.044)*(1-ease(progress,.907,1)):0
   // A diagonal through the two pieces, with the grip and tip on the same axis.
   const arc=Math.sin(Math.PI*(lift-away))
   boom.set(-.876,.279-.461*arc,.248-.266*arc).normalize().applyQuaternion(inv)
   pick.quaternion.setFromUnitVectors(axis,boom)
   pick.position.copy(base).addScaledVector(boom,.036)
   pick.visible=progress<.908
   if(hand){
    hand.visible=reach>0
    hand.position.copy(base).addScaledVector(boom,.105)
    hand.position.x-=(1-reach)*.198
    hand.position.y-=(1-reach)*.304
    hand.position.z+=(1-reach)*.047
    hand.quaternion.copy(inv)
    hand.rotateZ(-.167+.156*arc)
   }
 }
 hold(0)
 return {root,hold,useHand}
}
