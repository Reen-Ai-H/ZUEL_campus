import * as T from 'three'
import { deck, at, gates } from './survey.ts'
import { length } from './layout.ts'
import { canopyClearance, Furniture, clearRay, fleetBarrier, fitsBike, freeExit, nearFrame, offset, rideStep, still, angleDiff } from './mobility.ts'
import { riding } from './festival.js'

export function createFleet(scene,extra,plots){
 const props=new Furniture(),bikes=[],cats=[],sources=[],roofs=[]
 const storage='nanhu.parking.v2'
 scene.updateMatrixWorld()
 scene.traverse(o=>{
   if(o.userData.headroom){
     const {width,depth,height}=o.userData.headroom,e=o.matrixWorld.elements
     roofs.push({x:e[12],z:e[14],c:e[0],s:e[2],w:width/2,h:depth/2,limit:height+e[13]})
   }
   if(o.userData.cat)cats.push({node:o,...o.getWorldPosition(new T.Vector3())})
   for(const pt of o.userData.solids||[])props.add(o.localToWorld(new T.Vector3(pt.x,0,pt.z)),pt.r)
   for(const pt of o.userData.parking||[]){
     const {x,z}=o.localToWorld(new T.Vector3(pt.x,0,pt.z))
     sources.push({x,z,yaw:o.rotation.y+pt.yaw,id:pt.id,red:pt.red})
   }
 })
 cats.sort((a,b)=>length(a,at(-24,-54))-length(b,at(-24,-54)))

 const fixed=fleetBarrier(plots,props,bikes)
 const solid=(p,r,b)=>extra.shuttle.intersects(p,r)||fixed(p,r,b)
 const barrier=(p,r,b)=>solid(p,r,b)||cats.some(c=>Math.abs(c.x-p.x)<1&&length(c,p)<.174+r)
 const near=(p,max)=>bikes.filter(b=>length(b,p)<max).sort((a,b)=>length(a,p)-length(b,p))
 const disk=new T.Mesh(new T.RingGeometry(.7,.755,56),new T.MeshBasicMaterial({color:0xffc95a,transparent:true,opacity:.88,side:T.DoubleSide,depthWrite:false,toneMapped:false}))
 disk.rotation.x=-Math.PI/2;disk.visible=false;scene.add(disk)
 let saved=null
 try{saved=JSON.parse(localStorage.getItem(storage))}catch{}
 const reserved = new Map(sources.map((s,i)=>[s,s.id||String(101+i)]))
 sources.sort((a,b)=>Number(!!b.id)-Number(!!a.id))
 // Restore a user's parked vehicle before filling neighbouring system bays.
 sources.sort((a,b)=>+!!saved?.spots?.[reserved.get(b)]- +!!saved?.spots?.[reserved.get(a)])
 for(const s of sources){
   const id=reserved.get(s)
   const b={...s,id,owner:'',moved:false}
   const old=saved?.spots?.[id]
   if(old&&[old.x,old.z,old.yaw].every(Number.isFinite)&&fitsBike(old,old.yaw,barrier,b))Object.assign(b,{x:old.x,z:old.z,yaw:old.yaw,moved:true})
   const bayOK=p=>b.moved||id[0]==='T'||Math.abs(p.x+123)>5.21||p.z<-20.9||p.z> -14.57
   // Some survey points are underneath projecting storefronts. Find a legal bay in the same row.
   if(!bayOK(b)||!fitsBike(b,b.yaw,barrier,b)||!freeExit(b,barrier)){
    let found=false
    outer:for(let d=0;d<=10;d+=.32)for(let j=0;j<(d?16:1);j++) {
      const p=offset(s,j*Math.PI/8,d)
      for(const yaw of [s.yaw,s.yaw+Math.PI/2]){
       if(bayOK(p)&&fitsBike(p,yaw,barrier,b)&&freeExit({...p,yaw},barrier)){Object.assign(b,p,{yaw});found=true;break outer}
      }
    }
    if(!found){console.warn('无法安全放车',id,s);continue}
   }
   b.node=extra.machines.create(b.red,id)
   b.node.name='单车 '+id
   scene.add(b.node);bikes.push(b)
 }
 // Use a compact spatial index on the half-metre pedestrian grid. The bikes
 // and students keep moving, so refresh just the parked footprints on loan/return.
 const obstacles=new Furniture(),localBays=new Map()
 function indexBays(){
    obstacles.cells.clear()
    localBays.clear()
    for(const b of bikes)if(!b.owner){
     const base=Math.floor(b.x/4)*4096+Math.floor(b.z/4)
     for(let k=-4096;k<=4096;k+=4096)for(let i=base+k-1;i<=base+k+1;i++){
      if(!localBays.has(i))localBays.set(i,[])
      localBays.get(i).push(b)
     }
    }
    for(const cat of cats)obstacles.add(cat,.18)
 }
 indexBays()
 const walkObstacle=p=>{
  if(props.hits(p,.299)||obstacles.hits(p,.305)||extra.shuttle.intersects(p,.3))return true
  const few=localBays.get(Math.floor(p.x/4)*4096+Math.floor(p.z/4))
  if(few)for(const b of few)if(nearFrame(p,b,.315))return true
  return false
 }
 let parked=bikes.find(b=>b.id===saved?.last&&b.moved)
 function store(){
  const spots={}
  for(const {id,x,z,yaw,moved} of bikes)if(moved)spots[id]={x,z,yaw}
  try{localStorage.setItem(storage,JSON.stringify({last:parked?.id,spots}))}catch{return false}
  return true
 }
 function parkScene(cam,which){
  disk.visible=!!which
  if(which)disk.position.set(which.x,deck(which)+.083,which.z)
  for(const b of bikes){
   if(b.owner==='player')continue
   b.node.visible=Math.abs(b.x-cam.x)<105&&Math.abs(b.z-cam.z)<105&&cam.y<120
   if(!b.node.visible)continue
   b.node.position.set(b.x,deck(b)+.0017,b.z)
   const hill=deck(offset(b,b.yaw,.5))-deck(offset(b,b.yaw,-.5))
   b.node.rotation.set(-Math.atan(hill),b.yaw+Math.PI,-.056,'YXZ')
   b.node.userData.motion.moving=false
   b.node.userData.motion.steer=(b.id.startsWith('T')?.147:.342)*Math.sin(b.x*37.3+b.z*9.136)
  }
 }
 // Test the entire arm, including the lateral offset used when looking at cats.
 // Limit eye height when the segment to the rider would cross a canopy.
 function ceiling(p,eye,y){
   for(const roof of roofs){
     if(Math.abs(eye.x-roof.x)+Math.abs(eye.z-roof.z)>roof.w+roof.h+15)continue
     for(let i=8;i>1;i--){
       const f=i/8,x=p.x+(eye.x-p.x)*f-roof.x,z=p.z+(eye.z-p.z)*f-roof.z
       const clearance=Math.max(Math.abs(x*roof.c+z*roof.s)-roof.w,Math.abs(z*roof.c-x*roof.s)-roof.h)
       if(clearance>2.64)continue
       const under=1.51+(roof.limit-1.51)/f
       y=Math.min(y,under+1.97*T.MathUtils.smoothstep(clearance,0,2.64))
     }
   }
   return y
 }
 function accessible(p,b){
  if(b.owner)return '这辆车已有同学在骑'
  if(length(p,b)>3.1)return '再走近一些就可以借车'
  if(!clearRay(p,b,solid,.085,b))return '中间有遮挡，绕到车身旁再试'
  return ''
 }
 return {props,bikes,cats,barrier,near,ceiling,parkScene,accessible,walkObstacle,
   get ridden(){return bikes.find(b=>b.owner==='player')},
   get parked(){return parked},
   mount(b){b.owner='player';indexBays();b.node.visible=true;disk.visible=false;if(parked===b)parked=null},
   park(b){b.owner='';indexBays();b.moved=true;parked=b;return store()},
   exit(b,occupied){return freeExit(b,barrier,occupied)},
   guide(b,who){return clearRay(b,who,(p,r)=>barrier(p,r,b),.08)}
 }
}

export function steering(g,b,race){
 const f=g.fleet,m=still(),cam=g.camera
 let view=b.yaw,look=0,pitch=.025,freeTime=0,dist=3,back=0,leeway=0,alert='',danger=0
 function change(dx,dy){
  look=Math.max(-2.9,Math.min(2.9,look-dx*.005))
  pitch=T.MathUtils.clamp(pitch+dy*.003,-.24,.55)
  freeTime=1.8
 }
 function tick(dt,throttle,brake,side,fall,now,gate){
   let limit=Infinity
   danger=Math.max(0,danger-dt)
   const stop=(msg)=>{alert=msg;danger=.7}
   for(const rider of g.extra.traffic) {
    if(!rider.o.visible)continue
    const p=rider.o.position,d=length(b,p)
    if(d>8)continue
    const dx=p.x-b.x,dz=p.z-b.z,along=-dx*Math.sin(b.yaw)-dz*Math.cos(b.yaw)
    if(along>.12&&Math.abs(dx*Math.cos(b.yaw)-dz*Math.sin(b.yaw))<.77){
     limit=Math.min(limit,Math.max(0,(along-1.12)*2.1))
     if(m.speed>limit+.1)stop('前方有车 · 向侧面绕行')
    }
   }
   for(const c of g.crowd){
    const p=c.body.position
    if(!c.body.visible||length(b,p)>5.5)continue
    const dx=p.x-b.x,dz=p.z-b.z,along=-dx*Math.sin(b.yaw)-dz*Math.cos(b.yaw)
    if(along>.1&&Math.abs(dx*Math.cos(b.yaw)-dz*Math.sin(b.yaw))<.66) {
     limit=Math.min(limit,Math.max(0,(along-1.18)*1.92))
     if(m.speed>limit+.1)stop('礼让行人')
    }
   }
   const narrow=gates.find(q=>Math.abs(q.x-b.x)<4&&Math.abs(q.z-b.z)<q.lanes+1)
   if(Math.abs(b.x+77)<6&&Math.abs(b.z-1)<2.9)limit=Math.min(limit,4)
   if(narrow) {
    limit=Math.min(limit,3.5)
    const dir=Math.sin(b.yaw)<0?-Math.PI/2:Math.PI/2
    const z=narrow.z-narrow.lanes+1+2*Math.round((b.z-narrow.z+narrow.lanes-1)/2)
    if(Math.abs(z-b.z)<.85&&Math.abs(angleDiff(dir,b.yaw))<.56&&!side){
     const aim=dir+Math.sign(-dir)*T.MathUtils.clamp((b.z-z)*.8,-.42,.42)
     const next=b.yaw+angleDiff(aim,b.yaw)*(1-Math.exp(-dt*8))
     if(fitsBike(b,next,f.barrier,b))b.yaw=next
    }
   }
   if(fall){m.speed=m.turn=0}
   else{
    if(gate)gate(m,b)
    rideStep(b,m,dt,throttle,brake,side,f.barrier,limit,race)
    if(m.impact>.15)stop('前面过不去 · 按住 S 退车')
    back=brake&&!throttle&&m.speed<.05?back+dt:0
    if(back>.56){
     const n=offset(b,b.yaw,-dt*1.57)
     if(fitsBike(n,b.yaw,f.barrier,b)){Object.assign(b,n);m.rot-=dt*4.4}
    }
   }
   const hero=g.hero.body, y=deck(b),a=b.yaw
   const tilt=fall?1.31*Math.sin(fall/1.22*Math.PI)**.5:m.turn*Math.min(.23,m.speed*.026)
   const slope=deck(offset(b,a,.5))-deck(offset(b,a,-.5))
   b.node.position.set(b.x,y+.009,b.z)
   Object.assign(b.node.userData.motion,{spin:m.rot,steer:m.turn/(1+m.speed*.28)*.42,moving:true})
   b.node.rotation.set(-Math.atan(slope),a+Math.PI,tilt,'YXZ')
   hero.rotation.copy(b.node.rotation)
   hero.position.set(b.x+.14*Math.sin(a),y,b.z+.14*Math.cos(a))
   riding(hero,m.rot*.413,b.red,m.turn)
   hero.children[0].position.y-=Math.abs(tilt)*.29
   freeTime-=dt
   if(freeTime<=0&&m.speed>1)look*=Math.exp(-dt*3)
   view+=angleDiff(a+look,view)*(1-Math.exp(-dt*9))
   const max=4.5+.081*m.speed
   let targetDist=max
   for(let u=.24;u<max;u+=.14){
    const p=offset(b,view,-u)
    if(f.props.hits(p,.16)||g.cameraWall(p,.15)||g.extra.shuttle.intersects(p,.14)){targetDist=Math.max(.04,u-.28);break}
   }
   // Ease under the cycle lane sign before the chase camera reaches it.
   const gateway=Math.abs(b.z-1)<3.87?1-T.MathUtils.smoothstep(Math.abs(b.x+77),5.3,9.2):0
   targetDist=Math.min(targetDist,.012+max*canopyClearance(b))
   dist=Math.min(targetDist,dist+(targetDist-dist)*(1-Math.exp(-dt*5)))
   const eye=offset(b,view,-dist),aim=offset(b,view,3.35)
   leeway+=(T.MathUtils.clamp(slope*2,-.28,.28)-leeway)*(1-Math.exp(-dt*6))
   const follow=T.MathUtils.smoothstep(dist,.14,2.3)
   const chaseY=f.ceiling(b,eye,1.83+dist*(.215-gateway*.123))
   cam.position.set(eye.x,y+T.MathUtils.lerp(1.625,chaseY,follow),eye.z)
   cam.lookAt(aim.x,y+T.MathUtils.lerp(1.43-pitch*3.35,1.26-pitch*6,follow)+leeway,aim.z)
   cam.fov=61+Math.min(6,m.speed*.48)
   hero.visible=dist>1.05
   return {speed:m.speed,warning:danger?alert:narrow?'闸口慢行 · 对准通道':'',view}
 }
 return {tick,change,m}
}
