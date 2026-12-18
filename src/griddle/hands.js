import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {seed,Produce,egg} from './produce.js'
const ease=T.MathUtils.smoothstep
const initial=new Map()
function mitt(sign){
 if(initial.has(sign))return initial.get(sign).clone()
 const palm=new T.Group()
 const solid=(key,colour,dims)=>{
  const pieces=[]
  for(const [x,y,z,w,h,d,rad,rx=0,ry=0,rz=0] of dims){
   const g=new RoundedBoxGeometry(w,h,d,2,rad)
   g.rotateX(rx);g.rotateY(ry*sign);g.rotateZ(rz*sign);g.translate(sign*x,y,z)
   pieces.push(g)
  }
  const geo=mergeGeometries(pieces)
  const m=new T.MeshStandardMaterial({color:colour,roughness:key==='薄手套'?.574:.817})
  m.userData.sharedCart=true;geo.userData.sharedCart=true
  const part=new T.Mesh(geo,m)
  part.name='厨师 · '+key;part.receiveShadow=true;palm.add(part)
  for(const g of pieces)g.dispose()
 }
 // Keep the chef's rounded, square mitt silhouette and ivory cuff. Grip is
 // centred on a tool handle rather than on the middle of the wrist.
 solid('薄手套',0xeee5cf,[
  [.024,.009,.023,.068,.061,.086,.024,-.17,.111],
  [-.002,.025,-.013,.043,.026,.048,.012,.13,-.31,-.331],
  [.003,-.007,-.028,.038,.047,.026,.012,-.11,.086,.16],
  [.004,-.011,-.008,.039,.043,.027,.011,.04,.09,.16],
  [.007,-.012,.013,.037,.039,.024,.011,.061,.078,.121],
  [.024,.0,.071,.063,.056,.034,.012,-.083,.22],
 ])
 solid('袖口',0xefe2c3,[[.037,-.002,.117,.079,.069,.083,.014,.096,.253],[.031,.002,.089,.083,.074,.019,.007,.046,.212]])
 solid('围裙滚边',0xa96a2a,[[.034,.001,.098,.083,.071,.005,.002,.047,.218]])
 initial.set(sign,palm)
 return palm.clone()
}
function half(sign){
 const g=new Produce(),r=seed(629),tau=Math.PI*2
 const split=Array.from({length:31},(_,i)=>.0053*((i%2?1:0)-.5)+.0038*(r()-.5))
 g.patch(31,14,(u,v,i)=>{
  const a=u*tau
  const p=v*Math.PI/2
  const rho=.0217*Math.cos(p)*(1-sign*.153*Math.sin(p))
  const x=sign*.0294*Math.sin(p)+split[i%31]*Math.cos(p)
  g.push(x,Math.cos(a)*rho,Math.sin(a)*rho,0xe4b483,.91+.089*Math.cos(a)+v*.053)
 })
 g.patch(31,2,(u,v,i,j)=>{
  const a=u*tau
  const rho=.0217-v*.00097
  g.push(split[i%31]+sign*.0006*v,Math.cos(a)*rho,Math.sin(a)*rho,0xf7e2c3)
 })
 g.patch(31,11,(u,v,i)=>{
  const a=u*tau
  const p=v*Math.PI/2
  const rho=.02083*Math.cos(p)*(1-sign*.153*Math.sin(p))
  g.push(sign*.0284*Math.sin(p)+split[i%31]*Math.cos(p),Math.cos(a)*rho,Math.sin(a)*rho,0xe8cfb0,.881-.416*v)
 })
 return g.mesh('shell','破壳 · 内膜和断面')
}
export function pairOfHands(parent){
 const left=mitt(-1),right=mitt(1)
 const jacket=new T.MeshStandardMaterial({color:0xfff5df,roughness:.797})
 const sleeve=new RoundedBoxGeometry(.102,.093,.261,3,.032)
 const forearms=new Map()
 for(const hand of [left,right]){
  const forearm=new T.Mesh(sleeve,jacket)
  const elbow=new T.Mesh(sleeve,jacket)
  forearm.receiveShadow=elbow.receiveShadow=true
  forearm.name='厨师 · 前臂';elbow.name='厨师 · 上臂'
  forearms.set(hand,[forearm,elbow])
  parent.add(forearm,elbow)
 }
 const wrist=new T.Vector3(),bend=new T.Vector3(),shoulder=new T.Vector3(),direction=new T.Vector3(),axis=new T.Vector3(0,0,1)
 function span(o,a,b){
  direction.subVectors(b,a)
  o.scale.z=(direction.length()+.037)/.261
  o.quaternion.setFromUnitVectors(axis,direction.normalize())
  o.position.lerpVectors(a,b,.5)
  o.visible=true
 }
 const shells=[half(-1),half(1)]
 const whole=egg(4)
 whole.rotation.z=-Math.PI/2
 const core=new T.Mesh(new T.SphereGeometry(1,22,14),new T.MeshStandardMaterial({color:0xffae18,roughness:.154,envMapIntensity:1.762}))
 const albumen=new T.Mesh(new T.CylinderGeometry(1,1,1,12,16,true),new T.MeshStandardMaterial({
   color:0xffe8aa,roughness:.136,metalness:.013,transparent:true,depthWrite:false,opacity:.62,envMapIntensity:1.77}))
 core.name='落下的蛋黄';albumen.name='牵丝的蛋液'
 const shell=new T.Group();shell.add(whole,...shells,core,albumen)
 parent.add(left,right,shell)
 function place(hand,p,rx,ry,rz){
  hand.visible=true;hand.position.copy(p);hand.rotation.set(rx,ry,rz,'YXZ')
  const sign=hand===left?-1:1
  wrist.set(.042*sign,-.002,.144).applyQuaternion(hand.quaternion).add(p)
  bend.set(sign*.383+wrist.x*.275,Math.max(1.028,wrist.y-.086),Math.max(.128,wrist.z+.264))
  shoulder.set(.314*sign,.992,.852)
  const [arm,elbow]=forearms.get(hand)
  span(arm,wrist,bend);span(elbow,bend,shoulder)
 }
 const v=new T.Vector3()
 function onTool(tool,span,x=0,y=.004,hand=right){
   const pt=v.set(x,y,span).applyQuaternion(tool.quaternion).add(tool.position)
   place(hand,pt,tool.rotation.x*.641,tool.rotation.y*.757+(hand===right?.228:-.233),-.031)
 }
 function before(){
   left.visible=right.visible=shell.visible=false
   for(const [arm,elbow]of forearms.values())arm.visible=elbow.visible=false
 }
 function crack(p,t,taken=false){
   shell.visible=true
   const release=ease(t,.017,.179),breakApart=ease(t,.116,.392),done=ease(t,.296,.533)
   const launch=ease(t,.061,.119)-ease(t,.119,.186)
   const z=T.MathUtils.lerp(p.z,-.34,release)-.069*done
   const x=T.MathUtils.lerp(p.x,-.008,release)
   const h=T.MathUtils.lerp(p.y,1.171,release)-.044*launch+.092*done
   const gap=.025*breakApart+.209*done
   whole.visible=t<.123
   whole.position.set(x,h,z)
   for(const [i,o] of shells.entries()){
    const s=i*2-1
    o.visible=!whole.visible
    o.position.set(x+s*gap,h,z)
    o.rotation.set(.035*s,-.112*s,-s*(.001+.482*breakApart+.251*done))
    const hand=i===0?left:right
    if(!taken||i===0)place(hand,v.set(x+s*(gap+.043),h-.011,z-.012),-.037,s*1.139,-s*(.157+.394*done))
   }
   const fall=ease(t,.151,.304)
   const hit=1.048
   const tip=T.MathUtils.lerp(h-.014,hit,Math.min(1,(t-.113)**2*51))
   const end=T.MathUtils.lerp(h-.012,hit,ease(t,.266,.412))
   albumen.visible=t>.128&&t<.415
   const wide=.0021+.0065*Math.sin(Math.PI*fall)
   albumen.position.set(x,(tip+end)*.5,z)
   albumen.scale.set(wide,Math.max(.0004,end-tip),wide*.777)
   core.visible=t>.15&&t<.314
   core.position.set(x,h-.016-(h-hit-.016)*fall*fall,z)
   core.scale.set(.0169,.018+.0041*Math.sin(fall*Math.PI),.0164)
 }
 function support(box,weight,withdraw){
  const b=box.position
  const z=b.z+.028
  if(withdraw>=1)return
  const drop=withdraw*.321,dz=withdraw*.46,x=.126+withdraw*.198
  if(weight>.97)place(left,v.set(b.x-x,b.y+.004-drop,z+dz),-.089,-.258,.329)
  place(right,v.set(b.x+x,b.y+.004-drop,z+dz),-.089,.258,-.329)
 }
 return {left,right,place,onTool,before,crack,support}
}
