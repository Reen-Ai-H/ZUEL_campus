import * as T from 'three'
import {position,stops} from './course.js'

// Inflatable pylons, stitched arch covers, ribbed stripes and sandbag feet.
export function routeDecor(events,{group,box,pole,mesh,sign}){
 const arches=[]
 const aqua=0x127e73, navy=0x133b48,sky=0x2bc8a0,apricot=0xffb946,ivory=0xfff9dc
 for(const [i,[d,label]] of stops.entries()){
  const p=position(d),g=group(events,p.x,p.y,p.z,p.angle+Math.PI)
  arches.push(g)
  for(const sign of [-1,1]){
   const x=sign*3.41
   box(g,x,.082,0,.745,.15,.946,0x1a2635)
   pole(g,[x,.14,0],[x,3.2,0],.295,aqua)
   for(const [y,h,tone]of [[.16,.4,navy],[.56,.25,apricot],[.807,.072,ivory],[.96,.037,sky],[1.4,.31,ivory],[1.722,.09,ivory],[2.97,.231,navy]]){
    pole(g,[x,y,0],[x,y+h,0],.308,tone)
   }
   for(const y of [1.92,2.46,2.86])for(const k of [-1,1])
    box(g,x+.056*k,y,.304,.16,.056,.017,ivory,true).rotation.z=-k*.67
   const bend=mesh(g,new T.TorusGeometry(.992,.294,10,20,Math.PI*.5),sign*2.418,3.18,0,aqua)
   if(sign<0)bend.rotation.y=Math.PI
   for(const z of [-.36,.36])pole(g,[x-.23,.16,z],[x+.23,.16,z],.102,navy)
  }
  pole(g,[-2.49,4.172,0],[2.49,4.172,0],.296,navy)
  box(g,0,4.18,.112,5.25,1,.47,navy)
  for(const s of [-1,1])box(g,0,4.18+s*.481,.376,5.27,.024,.023,sky,true)
  sign(g,-.42,4.186,.36,4.13,.94,label,'#103543','#f7f5dd','南 湖 校 园 骑 行    /    NANHU  RIDE')
  sign(g,2.03,4.182,.36,.96,.94,String(i+1).padStart(2,'0'),'#eab04b','#172e3a','CHECK')
  sign(g,0,4.18,-.145,5.21,.94,'逆向  ·  请绕回正面','#143841','#ffe5aa').rotation.y=Math.PI
  for(let z=0;z<2;z++)for(let x=0;x<22;x++)box(g,(x-10.5)*.28,.022,z*.28,.281,.017,.28,(x+z)%2?navy:ivory)
  for(let l=0;l<3;l++)for(const s of [-1,1]){
   const q=position(d-5.1-2.03*l)
   const arrow=group(events,q.x,q.y+.024,q.z,q.angle)
   box(arrow,s*.29,0,0,.744,.009,.135,sky,true).rotation.y=s*.62
  }
 }
 const n=112
 const pieces=new T.InstancedMesh(new T.PlaneGeometry(.073,.157),new T.MeshBasicMaterial({side:T.DoubleSide,toneMapped:false}),n)
 const paper=new T.Object3D()
 const v=Array.from({length:n},(_,i)=>{
   pieces.setColorAt(i,new T.Color([sky,ivory,apricot,0xf78193][i%4]))
   const hash=k=>Math.abs(Math.sin(i*1.316+k*15.7)*2395.211)%1
   return {side:i%2?1:-1,vx:1.6+hash(1)*3.27,vy:3.6+hash(2)*3.9,vz:-.3-hash(4)*6,delay:hash(3)*.24,spin:hash(5)*17}
 })
 pieces.visible=false;pieces.frustumCulled=false
 pieces.instanceMatrix.setUsage(T.DynamicDrawUsage)
 let age=0
 return {
  reset(){pieces.visible=false;pieces.removeFromParent()},
  cheer(index){age=0;arches[index].add(pieces);pieces.visible=true},
  update(dt){
   if(!pieces.visible)return
   age+=dt
   if(age>=1.93){pieces.visible=false;return}
   for(let i=0;i<n;i++){
     const {side,vx,vy,vz,delay,spin}=v[i]
     const u=Math.max(0,age-delay),f=1-Math.exp(-u)
     paper.position.set(side*(3.01-f*vx)+Math.sin(spin+u*9)*u*.083,1.05+vy*u-4.56*u*u,vz*f*1.43-.7)
     paper.rotation.set(u*spin+2*i,5*u,u*5.8+i)
     paper.scale.setScalar(u>0&&paper.position.y>.1?Math.max(0,Math.min(1,(1.89-age)*4)):0)
     paper.updateMatrix();pieces.setMatrixAt(i,paper.matrix)
   }
   pieces.instanceMatrix.needsUpdate=true
  }
 }
}
