import * as T from 'three'
import {loadModel} from './landmarkAssets.js'
import {stations,shuttleTracks,sidePoint} from './shuttleRoute.js'
import {en,deck,addGrade} from './survey.ts'
import {contact} from './surfaces.js'
import {person} from './people.ts'
import {length} from './layout.ts'

const {clamp,smoothstep,lerp}=T.MathUtils
const tau=Math.PI*2
function graphic(parent,x,y,z,w,h,rot,draw,contrast=.5) {
 const sheet=document.createElement('canvas')
 sheet.width=w>=5?3072:w>=2?1280:768
 sheet.height=Math.round(sheet.width*h/w)
 const ctx=sheet.getContext('2d'),W=sheet.width,H=sheet.height
 const ink=(str,x,y,size,color='#fff5d8',align='center',weight=700)=>{
   ctx.font=weight+' '+Math.round(size)+'px "Microsoft YaHei","Noto Sans CJK SC",sans-serif'
   ctx.textAlign=align;ctx.textBaseline='middle';ctx.fillStyle=color
   ctx.fillText(str,x,y)
 }
 const rect=(x,y,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(x,y,w,h)}
 draw(ink,rect,ctx,W,H)
 const paper=new T.CanvasTexture(sheet)
 paper.colorSpace=T.SRGBColorSpace;paper.anisotropy=8
 const material=new T.MeshStandardMaterial({map:paper,emissiveMap:paper,emissive:0xffffff,emissiveIntensity:contrast,roughness:.51})
 const mesh=new T.Mesh(new T.PlaneGeometry(w,h),material)
 mesh.position.set(x,y,z);mesh.rotation.y=rot
 parent.add(mesh)
 return mesh
}
function stopArt(b,a,guest,light){
 const to=stations[1-a.id].title
 b.name=a.title+' · 等候区'
 b.userData.headroom={width:9.7,depth:2.93,height:2.13}
 const curb=(x,z)=>[b.position.z-5.5+z*Math.cos(a.rotation)-x*Math.sin(a.rotation),
                       b.position.x+69+z*Math.sin(a.rotation)+x*Math.cos(a.rotation)]
 addGrade([curb(-5.7,-1.56),curb(-5.7,1.55),curb(5.7,1.55),curb(5.7,-1.56)],.009)
 const posts=[]
 for(const x of [-4.14,-1.434,1.434,4.14])posts.push({x,z:-.816,r:.153})
 for(let i=-5;i<=5;i++)posts.push({x:i*.252,z:-.822,r:.14})
 for(const k of [-1,1])for(let i=0;i<6;i++)posts.push({x:k*(1.773+i*.4),z:-.267,r:.307})
 b.userData.solids=posts
 graphic(b,0,2.825,1.376,9.301,.481,0,(text,rect,ctx,w,h)=>{
   rect(0,0,w,h,'#123d3b')
   rect(0,0,475,h,'#edc676')
   text('03',96,h*.53,h*.68,'#163834','center',900)
   text('校园巴士',315,h*.39,58,'#163834')
   text('CAMPUS BUS',316,h*.73,29,'#163834','center',600)
   text(a.title.split('').join('  '),w*.49,h*.5,h*.735)
   text(a.id?'NANHU GREENWAY':'XIYUAN',w-80,h*.5,72,'#e9d9b9','right')
   rect(w-711,29,3,h-58,'#e3d3b49b')
 },.62)
 graphic(b,0,1.416,-.654,2.52,1.71,0,(text,rect,g,w,h)=>{
   rect(0,0,w,h,'#f3eddc');rect(0,0,w,194,'#175451')
   text(a.title,70,91,91,'#fff6da','left')
   text('中南财经政法大学',w-65,85,42,'#fff3d6','right')
   text('南 湖 校 区    /    Z U E L',w-65,139,24,'#ecce8a','right')
   text('03',67,318,124,'#1c4d4a','left')
   text('开往  '+to,274,303,61,'#133d3d','left')
   text('校内接驳     /     免费乘车',277,372,32,'#537168','left')
   rect(80,502,w-160,17,'#c69138')
   const names=['西苑站','文泰楼','济世路口','环湖公寓','南湖绿道站']
   for(let j=0;j<5;j++){
     const x=120+j*257
     g.beginPath();g.arc(x,510,j===0||j===4?29:12,0,tau)
     g.fillStyle=j===0?'#da652a':'#194d49';g.fill()
     text(names[a.id?4-j:j],x,583,39,'#2c4944')
     if(j===0)text('本站',x,644,32,'#bf6029')
     if(j===4)text('终点',x,644,32,'#416e68')
   }
   rect(65,702,w-130,2,'#8a907e')
   text('请在黄线内侧等候　　请勿将单车停放在站台前',69,774,35,'#4a5a51','left')
 },.19)
 for(const j of [-1,1]){
   light(b,j*2.69,2.481,.377,0xffdc9c,3.32,4.6)
   contact(b,2.77*j,.022,-.344,3.118,1.124,.47,.51)
 }
 guest(b,2.244,.567,27,.682)
 guest(b,3.311,.155,2,-1.174)
 if(a.id)guest(b,-3.583,.38,6,.5)
}
function leds(parent) {
 const sign=graphic(parent,0,2.407,2.966,.946,.214,0,(text,rect,c,w,h)=>{
   rect(0,0,w,h,'#1d2023')
   c.shadowColor='#ff5137';c.shadowBlur=12
   text('线 路 3',w*.5,h*.54,140,'#ff6643')
   c.shadowBlur=0
   for(let i=0;i<w;i+=8)rect(i,0,1,h,'#180b0bba')
   for(let i=0;i<h;i+=8)rect(0,i,w,1,'#180b0baf')
 },1.12)
 for(const [z,r] of [[3.061,0],[-3.012,Math.PI]]){
   graphic(parent,0,.296,z,.528,.149,r,(text,rect,c,w,h)=>{
      rect(0,0,w,h,'#8dcfae');text('校  0003',w/2,h*.56,166,'#082721')
   },.09)
 }
 for(const a of [-1,1]){
  graphic(parent,a*1.069,.638,-.443,1.508,.24,a*Math.PI/2,(text,rect,c,w,h)=>{
    rect(0,0,w,h,'#9ed9eb');text('中 南 财 经 政 法 大 学',w/2,h*.52,h*.59,'#143d55')
  },.14)
 }
 return sign
}

function passenger(parent,id,x,z,operator=false){
 const {body,pose}=person(id)
 body.scale.setScalar(.78)
 body.position.set(x,.722,z)
 const pivot=body.children[0]
 body.userData.footprint=''
 parent.add(body)
 return {
   body,draw(t,turn){
    pose(t)
    pivot.children[1].rotation.y*=operator?.18:1
    for(let j=0;j<2;j++){
      const arm=pivot.children[2+2*j],leg=pivot.children[3+2*j]
      arm.rotation.x=operator?-1.519+(1-2*j)*turn*.37:-.75
      arm.scale.y=operator?1.188:1
      leg.rotation.x=-1.24
    }
   }
 }
}
function runningGear(node) {
 const components=new Map(),lamps=[],steering=[],wheels=[]
 function hinge(id,x,y,z){
   const pivot=new T.Group(),axle=new T.Group()
   pivot.position.set(x,y,z);pivot.add(axle);node.add(pivot)
   if(y){
     wheels.push(axle)
     if(z>0)steering.push(pivot)
   }
   components.set(id,axle)
 }
 for(const [tag,x] of [['R',-.92],['L',.92]]){
   hinge(tag+'F',x,.391,1.037);hinge(tag+'R',x,.391,-1.94)
 }
 hinge('DoorA',0,0,0);hinge('DoorB',0,0,0)
 const ready=loadModel('/campus_shuttle.glb').then(({scene})=>{
   node.add(scene)
   const pieces=[],master=new Map()
   scene.traverse(o=>{
     if(!o.isMesh)return
     const [part,material]=o.material.name.split('__'),key=material||part
     if(material)pieces.push([o,components.get(part)])
     o.receiveShadow=true;o.castShadow=key!=='CoachGlass'
     if(master.has(key)){o.material=master.get(key);return}
     const m=o.material
     master.set(key,m)
     if(key==='CoachGlass'){
       m.transparent=true;m.opacity=.29;m.metalness=.336;m.depthWrite=false
       m.envMapIntensity=1.44;m.side=T.DoubleSide
     }
     if(['Bluebody','Bluecap','Screen'].includes(key))m.side=T.DoubleSide
     if(['FogLamp','AmberLens','BrakeLens','TealLED'].includes(key)){
       m.emissive.copy(m.color)
       lamps.push([m,key])
     }
   })
   node.updateWorldMatrix(true,true)
   for(const [piece,to]of pieces)to.attach(piece)
 })
 return {ready,pose(doors,rot,angle,level,brake,signal){
   for(const axle of wheels)axle.rotation.x=rot
   for(const k of steering)k.rotation.y=angle
   for(const [mat,key]of lamps){
     mat.emissiveIntensity=key==='BrakeLens'?brake?2.1:.55:key==='AmberLens'?signal?1.45:.15:key==='TealLED'?1.285:.37+level*1.263
   }
   for(const [j,k]of ['DoorA','DoorB'].entries()){
     components.get(k).position.set(-.149*smoothstep(doors,0,.33),0,(j*2-1)*.538*smoothstep(doors,.17,1))
   }
 }}
}
export function shuttles(scene,structures,site,guest,light) {
 const platforms=stations.map(a=>{
    const b=site(...en(a.platform),134,a.rotation)
    stopArt(b,a,guest,light)
    return b
 })
 const shell=new T.Group()
 shell.name='线路 3 · 校园巴士'
 shell.userData.footprint='shuttle'
 scene.add(shell)
 const gear=runningGear(shell)
 const ready=Promise.all([...platforms.map(b=>structures.install(b,'/campus_stop.glb')),gear.ready])
 leds(shell)
 const cab=new T.PointLight(0xffe7c8,0,3.631,1.85);cab.position.set(0,2.276,-.088);shell.add(cab)
 const travellers=[passenger(shell,9,.515,1.857,true)]
 for(const [seed,x,z]of [[4,.64,-1.728],[8,-.643,-1.73],[21,-.643,-.113],[12,.64,-.928]])travellers.push(passenger(shell,seed,x,z))
 let stop=0,location=stations[0].bay,driver=null,empty=null,prev=0
 const waiting=()=>stations[stop]
 function move(p){
   location=p
   shell.position.set(p.x,deck(p),p.z);shell.rotation.y=p.heading
 }
 move(location)
 function intersects(p,r){
   if(driver||Math.abs(location.x-p.x)>5||Math.abs(location.z-p.z)>5)return false
   const c=Math.cos(location.heading),s=Math.sin(location.heading),x=p.x-location.x,z=p.z-location.z
   return Math.abs(x*c-z*s)<1.06+r&&Math.abs(x*s+z*c)<3.04+r
 }
 function update(t,eye,level,walker) {
   // Only dispatch an empty bus at an out-of-view terminal. An arriving bus
   // remains in the bay and is available for the return journey on foot.
   const dt=Math.min(.11,Math.max(0,t-prev))
   prev=t
   if(empty){
     empty.doors=clamp(empty.doors-dt,0,1)
     const to=sidePoint(location,0,3.472)
     if(!empty.doors&&(!walker||length(walker,to)>1.342)){
       const {track}=empty
       const target=Math.max(.55,track.caps[Math.floor(empty.m)]||0)
       empty.speed+=clamp(target-empty.speed,-2.41*dt,1.76*dt)
       empty.m=Math.min(track.metres,empty.m+empty.speed*dt)
       empty.roll+=empty.speed*dt/.391
       move(track.pose(empty.m))
       if(empty.m>=track.metres){stop=1-stop;empty=null;move(waiting().bay)}
     }
   }
   if(!driver&&!empty&&walker&&length(walker,waiting().bay)>260&&length(walker,stations[1-stop].bay)<224){
     stop=1-stop;move(waiting().bay)
   }
   const d=length(location,eye)
   shell.visible=!!driver||d<113&&eye.y<62
   if(!shell.visible)return
   const theta=driver?.turn||0
   gear.pose(driver?.doors??empty?.doors??1,driver?.roll||empty?.roll||0,theta,level,!driver||driver.brake,!!driver&&Math.abs(theta)>.294&&Math.sin(t*8)>0)
   cab.intensity=1.162+level*3
   for(const passenger of travellers){
     passenger.body.visible=d<41
     if(d<41)passenger.draw(t,theta)
   }
 }
 function begin(options){
   driver=rideShuttle({...options,shell,move,from:stop,to:1-stop,
     end(place,next,m,speed){
       if(next===null)empty={m,speed,roll:driver.roll,doors:1.66,track:schedules[stop]}
       driver=null
       if(next!==null){stop=next;move(waiting().bay)}
       options.end(place,next)
     }
   })
   return driver
 }
 return {ready,begin,update,platforms,waiting,intersects,get location(){return location},get docked(){return !empty&&!driver?waiting():null}}
}

// Advance by true metres using a braking-distance envelope. Curves reduce
// the speed limit in advance, especially the low-speed turns at each end.
function itinerary(track) {
 const {metres,pose}=track
 const n=Math.ceil(metres),caps=new Float32Array(n+1)
 for(let i=n-1;i>=0;i--){
   const bend=Math.abs(pose(i).curvature)
   caps[i]=Math.min(10.6,Math.sqrt(1.91/Math.max(.0001,bend)),Math.sqrt(caps[i+1]**2+3.58))
 }
 return {metres,pose,caps}
}
const schedules=shuttleTracks.map(itinerary)
function rideShuttle({g,shell,move,from,to,end,audio,act,toast}){
 const {hero,player,camera:cam,fleet}=g,actor=hero.body
 const start=player.clone(),saveSize=actor.scale.clone()
 const origin=stations[from],destination=stations[to]
 const route=schedules[from]
 let elapsed=0,meters=0,speed=0,limit=route.metres,opening=0,stopPoint=destination.entry
 let p=origin.bay,interior=false,requested=false,finished=false,look=0,pitch=0,boarding=true
 const stat=act.querySelector('#stat'),gauge=act.querySelector('#gauge')
 const leave=act.querySelector('.leave')
 leave.textContent='下车 F'
 const camera=document.createElement('button')
 camera.className='rideCamera';camera.textContent='车内 V';act.append(camera)
 const music=audio.motor()
 const pose={roll:0,turn:0,doors:1,brake:true}
 function switchView(){
   interior=!interior
   look=pitch=0
   camera.textContent=interior?'车外 V':'车内 V'
 }
 camera.onclick=switchView
 const change=(dx,dy)=>{
   look+=dx*.0048
   if(interior)look=clamp(look,-1.97,1.97)
   pitch=clamp(pitch+dy*.003,-.46,.49)
 }
 function safe(q){
   return !fleet.barrier(q,.312)&&!g.crowd.some(c=>c.body.visible&&length(c.body.position,q)<.63)
 }
 function landing(at){
   for(const right of [2.22,2.69,1.84,3.01])for(const front of [2.086,1.738,1.212,2.461,.68]){
     const q=sidePoint(at,right,front)
     if(safe(q)&&Math.abs(deck(q)-deck(at))<.345&&safe(sidePoint(at,1.56,2.086)))return q
   }
 }
 function request(){
   if(opening||requested)return
   if(boarding&&elapsed<2.77){
     requested=true;stopPoint=origin.entry;limit=0;boarding=false;opening=1.09;interior=false
     return
   }
   const distance=speed*speed/4.4+4.7
   for(let s=meters+distance;s<route.metres-9;s+=1.446){
     const next=route.pose(s)
     if(Math.abs(next.curvature)>.052)continue
     const land=landing(next)
     if(land){requested=true;limit=s;stopPoint=land;break}
   }
   leave.textContent='正在靠站'
   toast(requested?'找到安全位置，靠边下车':'前面就是终点，请稍候')
 }
 function detach(){
   camera.remove();finished=true
   actor.scale.copy(saveSize)
   actor.visible=true;actor.rotation.set(0,0,0)
   hero.pose(0)
   music.stop()
   end(stopPoint,limit===0?from:requested?null:to,meters,speed)
 }
 const temp=new T.Vector3()
 function perspective(time) {
   const under=deck(p)
   const rise=smoothstep(time,1.552,2.078)
   if(time<2.11){
     actor.visible=true
     const exit=opening>0
     const gate=sidePoint(p,1.78,2.15)
     const inside=sidePoint(p,.356,2.126)
     const a=exit?stopPoint:start
     const u=smoothstep(time,0,1.12),v=smoothstep(time,.973,2.11)
     actor.position.set(lerp(lerp(a.x,gate.x,u),inside.x,v),lerp(deck(a),under+.523,rise),
       lerp(lerp(a.z,gate.z,u),inside.z,v))
     actor.rotation.y=(v>.148?p.heading+Math.PI/2:Math.atan2(gate.x-a.x,gate.z-a.z))+(exit?Math.PI:0)
     actor.scale.copy(saveSize).multiplyScalar(1-.163*rise)
     hero.pose(elapsed,1)
   }else{
     const seat=sidePoint(p,-.652,.618)
     actor.position.set(seat.x,under+.72,seat.z)
     actor.rotation.y=p.heading
     actor.scale.copy(saveSize).multiplyScalar(.777)
     hero.pose(elapsed)
     for(const j of [3,5])actor.children[0].children[j].rotation.x=-1.21
     for(const j of [2,4])actor.children[0].children[j].rotation.x=-.75
     actor.visible=!interior
   }
   if(interior){
     const eye=sidePoint(p,.024,.823),y=under+1.889+.006*Math.sin(meters*1.344)
     cam.position.set(eye.x,y,eye.z)
     cam.lookAt(eye.x+Math.sin(p.heading-look)*4.7,y-.415-pitch*5,eye.z+Math.cos(p.heading-look)*4.7)
     cam.fov=cam.aspect<1?86:73
   }else{
     const eased=1-smoothstep(time,2.215,3.65)
     const angle=p.heading+look+.133+eased*2.19
     const r=cam.aspect<1?10.2:7.96
     const view=sidePoint({...p,heading:angle},0,-r)
     const target=sidePoint(p,.164+eased,1.334+eased*.655)
     const high=3.426+speed*.072+pitch*4.62-eased*.72
     cam.position.set(view.x,under+clamp(high,1.88,6.12),view.z)
     cam.lookAt(temp.set(target.x,under+1.358-eased*.218,target.z))
     cam.fov=cam.aspect<1?62:55
   }
 }
 function tick(dt){
   if(finished)return
   elapsed+=dt
   if(boarding){
     pose.doors=1-smoothstep(elapsed,2.234,3.225)
     if(elapsed>=3.336){boarding=false;music.bell()}
   }else if(opening>0){
     opening+=dt
     pose.doors=smoothstep(opening,.174,1.086)
     if(opening>=3.262)return detach()
   }else{
     const left=limit-meters
     const u=Math.floor(meters),v=meters-u
     const cap=lerp(route.caps[u],route.caps[u+1]||0,v)
     const want=Math.min(Math.max(.42,cap),Math.sqrt(Math.max(0,4.34*left)))
     const acc=clamp((want-speed)*4.111,-2.62,1.844)
     speed=Math.max(0,speed+acc*dt)
     const step=Math.min(left,dt*speed)
     meters+=step
     p=route.pose(meters)
     pose.roll+=step/.391
     pose.turn=Math.atan(p.curvature*2.98)
     pose.brake=acc<-.43
     move(p)
     if(limit-meters<.035){
       speed=0;opening=.001;interior=false;look=pitch=0
       stopPoint=landing(p)||stopPoint
       camera.textContent='车内 V'
       music.bell()
     }
   }
   const status=Math.ceil(limit-meters)+' m　'+Math.round(speed*3.6)+' km/h'
   if(stat.textContent!==status)stat.textContent=status
   const note=boarding?'上车 · 请坐稳扶好':opening?(requested?'车辆停稳，请下车':destination.title+'到了 · 请从前门下车'):
     (requested?'前方停车':'开往 '+destination.title)+'　·　拖动画面看沿途风景'
   if(gauge.textContent!==note)gauge.textContent=note
   perspective(opening?clamp(3.234-opening,0,3.234):elapsed)
   music.speed(speed,dt===0)
 }
 return Object.assign(pose,{tick,change,switchView,request,getHeading:()=>p.heading-Math.PI})
}
