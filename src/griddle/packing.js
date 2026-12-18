import * as T from 'three'

const ease=T.MathUtils.smoothstep,pi=Math.PI
const lerp=T.MathUtils.lerp
const q=new T.Quaternion(),v=new T.Vector3(),one=new T.Vector3(1,1,1),euler=new T.Euler()
export const offsets=[[-.048,-.023,.113],[.0005,-.024,-.064],[.049,-.023,.054],[-.032,.024,-.137],[.021,.024,.126]]
export const closeTime=3.427
export const watchBox=2.739
export const stoveZ=-.351
export const cookedBase=1.04512,rolledBase=1.04286
function enamelStamp(){
 const c=document.createElement('canvas')
 c.width=384;c.height=202
 const g=c.getContext('2d')
 g.fillStyle='#ede0bc';g.fillRect(0,0,c.width,c.height)
 g.strokeStyle=g.fillStyle='#8e3023';g.lineWidth=4
 g.strokeRect(5,5,374,192)
 g.textAlign='center';g.textBaseline='middle'
 g.font='bold 48px "STKaiti","KaiTi",serif'
 g.fillText('西 苑',192,50)
 g.fillRect(30,83,324,2)
 g.font='78px "STXingkai","KaiTi",serif'
 g.fillText('烤冷面',192,137)
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=6
 const mat=new T.MeshStandardMaterial({map,color:0xdcc9a3,roughness:.734})
 mat.userData.ownsCartMap=true
 const stamp=new T.Mesh(new T.PlaneGeometry(.091,.048),mat)
 stamp.name='外带贴签 · 西苑烤冷面'
 stamp.rotation.x=-pi/2;stamp.rotation.z=-.034
 stamp.position.set(.013,.00265,.06)
 return stamp
}
export function packer(stock,meal,hands){
 const lid=stock.boxLid,box=stock.boxBottom
 lid.add(enamelStamp())
 let ready=false
 const blade=stock.blade
 const sliceShapes=meal.uniforms.slices.value
 function reset(){
   ready=false
   box.visible=true
   box.position.set(.812,.939,-.185);box.rotation.set(0,0,0)
   lid.rotation.x=0
   for(const q of sliceShapes)q.identity()
 }
 const target=new T.Vector3()
 // The 134 mm blade supports three pieces widthwise. Bring the other two
 // across on a second pass, then withdraw before closing the box.
 const loads=[
  {from:.0496,first:2,count:3,dz:-.023,start:1.141},
  {from:-.0744,first:0,count:2,dz:.023,start:1.864}
 ]
 function pack(age){
   const roll=ease(age,.111,.459),lift=ease(age,.551,.963)
   meal.group.position.y=lerp(cookedBase,rolledBase,roll)
   const shut=ease(age,2.64,2.933),pass=ease(age,2.934,3.314)
   const side=lerp(.812,.208,lift)
   const h=lerp(.939,1.113,lift)+.094*Math.sin(lift*pi)
   target.set(side*(1-pass),lerp(h,.9316,Math.pow(pass,3.61))+.116*Math.sin(pass*pi),lerp(-.193,-1.084,pass))
   box.position.copy(target)
   lid.rotation.x=-2.081*(ease(age,.578,1.033)-shut)
   if(age>.551)hands.support(box,shut,ease(age,3.263,closeTime))
   const enter=ease(age,0,.167),cutting=ease(age,.419,.547)
   const c=T.MathUtils.clamp((age-.527)/.108,0,3.999)
   const beat=c-Math.floor(c)
   const cutX=(Math.min(3,Math.floor(c)+ease(beat,.669,.997))-1.5)*.046
   const knifeY=1.0412+.082*(1-Math.pow(Math.sin(beat*pi),1.58))
   const approach=ease(age,.956,1.071)
   let bx=lerp(lerp(-.65,.001,enter),cutX,cutting)
   let by=lerp(lerp(.935,1.0414,enter)+.147*Math.sin(enter*pi),knifeY,cutting)
   let bz=lerp(lerp(-.135,stoveZ+.087-roll*.066,enter),stoveZ-.004,cutting)
   let yaw=lerp(lerp(-1.456,-.169,enter),-pi*.5,cutting)
   let pitch=-.096*enter-.938*cutting
   for(const [index,load] of loads.entries()){
    const {from,first,count,dz,start}=load
    const dt=age-start
    const lift=ease(dt,.0,.315),tip=ease(dt,.249,.401)
    const arc=Math.sin(lift*pi)
    const x=lerp(from,target.x,lift)
    const y=lerp(1.042,target.y+.067,lift)+.064*arc
    const z=lerp(stoveZ-.039,target.z+dz+.003,lift)
    const tilt=-.026-.441*tip
    const take=index?ease(dt,-.252,-.133):approach
    const slide=ease(dt,-.109,.0)
    bx=lerp(bx,x,take)
    by=lerp(by,y,take)+.047*Math.sin(take*pi)
    bz=lerp(bz,z+.106*(1-slide),take)
    pitch=lerp(pitch,tilt,take)
    yaw=lerp(yaw,0,take)
    for(let i=0;i<count;i++){
     const j=first+i,origin=(j-2)*.046
     const cut=ease(age,.561+Math.max(0,j-1)*.108,.593+Math.max(0,j-1)*.108)
     const [dx,dzFinal,angle]=offsets[index===0?i:i+3]
     const exit=ease(dt,.312+i*.012,.409+i*.012)
     const down=ease(dt,.373+i*.012,.471+i*.012)
     const dx0=origin+.0036*cut*(j-2)-from
     const atX=lerp(x+dx0,target.x+dx,exit)
     const atY=lerp(y-1.042+.00317*slide-.027*Math.sin(tilt)*lift,target.y-rolledBase+.00379,down)
     const atZ=lerp(z+.039+.0011*Math.sin(j*2.7)*cut,target.z+dzFinal,exit)-stoveZ
     q.setFromEuler(euler.set(tilt*lift*(1-down),angle*exit,.028*arc*(i-1),'YXZ'))
     v.set(origin,0,0).applyQuaternion(q).multiplyScalar(-1)
     v.x+=atX;v.y+=atY;v.z+=atZ
     one.set(1,1-.096*down,1-.144*down)
     sliceShapes[j].compose(v,q,one)
    }
   }
   const away=ease(age,2.298,2.609)
   blade.position.set(lerp(bx,-.65,away),lerp(by,.935,away)+.096*Math.sin(pi*away),lerp(bz,-.135,away))
   blade.rotation.set(lerp(pitch,0,away),lerp(yaw,-1.456,away),0,'YXZ')
   if(age<2.524)hands.onTool(blade,.213,.003,.047,hands.left)
   if(age>=2.524&&age<3.008){
    const reach=ease(age,2.524,2.683),grip=ease(age,2.88,3.008)
    const hinge=lid.rotation.x
    v.set(lerp(-.554,target.x-.061-.065*grip,reach),
          lerp(1.047,target.y+.081-.086*Math.sin(hinge)-.077*grip,reach)+.114*Math.sin(reach*pi),
          lerp(-.095,target.z-.06+.086*Math.cos(hinge)+.012*grip,reach))
    hands.place(hands.left,v,.289*(1-grip),-.432+.174*grip,.137+.192*grip)
   }
   ready=age>=closeTime
   meal.group.visible=shut<.986
   return roll
 }
 function parcel(){
   const g=box.clone()
   g.position.set(0,0,0);g.rotation.set(0,0,0);g.visible=true
   return g
 }
 return {pack,parcel,reset,get ready(){return ready}}
}
