import {at, deck} from './survey.ts'
import {blocked,counter,length,diner} from './layout.ts'
import {angleDiff} from './mobility.ts'
import {curbRoute} from './market/routes.js'

const clamp=(x,lo,hi)=>Math.max(lo,Math.min(hi,x))
const cell=(x,z)=>Math.floor(x/2)*4096+Math.floor(z/2)
const close=(p,q,r)=>Math.abs(p.x-q.x)<r&&Math.abs(p.z-q.z)<r
function look(body,angle,alpha){
 body.rotation.y+=angleDiff(angle,body.rotation.y)*alpha
}

// Each of the ordinary walkers can be the customer of an automatic stall.
// The same body arrives, waits, takes its own ticket's dish and leaves.
// An order outside the simulated neighbourhood runs without a visible guest.
export function pedestrians(crowd,walks,fleet,orders){
 let plots=[],turn=0
 const state=new WeakMap(),assignments=new Map(),bins=new Map()
 const stats={collected:0,turnedAway:0,dodges:0,retries:0}
 const actors=[],point=(p,r,id=-1,vx=0,vz=0)=>{
  const key=cell(p.x,p.z)
  if(!bins.has(key))bins.set(key,[])
  bins.get(key).push({p,r,id,vx,vz})
 }
 function layout(list){
  for(const c of assignments.values())release(c)
  plots=list.filter(p=>p.key!==diner.key).concat(diner)
 }
 function plan(c,id){
  if(!state.has(c))state.set(c,{
    id,vx:0,vz:0,wait:0,stuck:0,replan:0,snack:c.carrying?4+id%10:0,haste:1.02+id%7*.084,
    lastAvoid:-10,arrived:false,routeAge:0,heading:0,nextChoice:0
  })
  return state.get(c)
 }
 function release(c){
   const a=state.get(c)
   if(!a?.order)return
   a.order.arriving=false
   assignments.delete(a.stand.key)
   a.order=a.stand=a.goal=null
   c.path=[]
   a.replan=a.stuck=a.wait=a.routeAge=0
   a.arrived=false
 }
 function dispatch(camera,t){
   for(const [name,c] of assignments){
    const a=state.get(c),job=orders.jobs.get(name),home=a.stand
    if(a.order!==job||t-a.sent>15&&!a.arrived||camera.position.distanceToSquared(c.body.position)>132**2){
      release(c)
      continue
    }
    if(!job.complete)continue
    const ok=job.ticket?.outcome==='served'
    release(c)
    a.wait=.47
    a.nextChoice=t+6.8
    if(ok){
     c.dish=job.ticket.order.dish
     c.activity='正在吃'+c.dish
     a.snack=8.2+c.body.userData.visitor%5
     c.carrying=true
     c.hold(c.dish)
     stats.collected++
    }else{
     c.activity='换一家逛逛'
     stats.turnedAway++
    }
    a.heading=home.r+Math.PI
   }
   for(const s of plots){
    const job=orders.jobs.get(s.key)
    if(!job||job.complete||job.player||job.assigned||job.index>=0||assignments.has(s.key)||!close(s,camera.position,104))continue
    const q=counter(s,s===diner?1.57:2.067)
    let winner=null,dist=13
    for(const c of actors){
     const a=state.get(c),p=c.body.position
     if(a.order||a.nextChoice>t||c.carrying||!close(p,q,dist))continue
     const gap=length(p,q)
     if(gap<dist){dist=gap;winner=c}
    }
    if(!winner)continue
    const a=state.get(winner)
    Object.assign(a,{goal:q,order:job,stand:s,arrived:false,replan:0,wait:0,stuck:0,sent:t})
    assignments.set(s.key,winner)
    winner.activity='去'+(s.title||orders.info.stalls.find(o=>o.id===s.id)?.name||'街口')+'买晚饭'
    job.assigned=true
    job.arriving=true
    winner.path=[]
   }
 }
 function next(c,a){
   const i=a.id,to=c.direction>0,through=i>=27
   const route=curbRoute(i)
   if(route){
     if(!c.carrying)c.activity=to?'沿街看看菜单':'逛到街口'
     return route[+to]
   }
   if(i>=39){
     const goal=walks[(i-39)%walks.length][+to]
     if(!c.carrying)c.activity=goal.z< -455?'沿南湖散步':goal.x< -90?(to?'去上课':'课后回寝室'):'顺路逛一逛'
     return goal
   }
   if(!c.carrying)c.activity=through&&!to?'赶去上课':to?'来西苑吃晚饭':'回宿舍'
   if(through)return to?{x:-23+(i%5)*4,z:((i*17%7)-2)*.5}:at(i%4===1?-205:i%3===0?-27:1,i%4===1?-13:i%3===0?-48:-17)
   return {x:(to?28:-28)-(to?1:-1)*(i%4),z:((i*17%9)-4)*.422}
 }
 function arrive(c,a){
   c.path=[]
   if(a.order){
    a.arrived=true
    a.order.arriving=false
    a.heading=a.stand.r+Math.PI
    if(a.order.ticket)c.dish=a.order.ticket.order.dish
    c.activity='正在等'+c.dish
   }else{
    c.direction*=-1
    a.heading=c.body.rotation.y+Math.PI*.29
    a.wait=1.22+(a.id*13%7)*.54
    a.goal=null
   }
   a.routeAge=a.stuck=0
 }
 let budget=0
 function aim(c,a,map,dt){
  const p=c.body.position
  a.wait-=dt
  a.replan-=dt
  if(a.arrived||a.wait>0||a.replan>0)return
  if(!a.goal)a.goal=next(c,a)
  const gap=length(a.goal,p)
  if(gap<(a.order?.375:.71)){arrive(c,a);return}
  if(a.order&&gap<.92)return a.goal
  if(!c.path.length){
   if(budget<1)return
   budget--
   c.path=map.route(p,a.goal,a.order?1600:4600)
   if(!c.path.length){
    if(a.order)release(c)
    else {c.direction*=-1;a.goal=null}
    a.replan=.87+a.id%4*.29
    return
   }
   a.routeAge=0
  }
  // Trim passed half-metre cells, including after a shoulder check and sidestep.
  let best=0,dist=Infinity
  for(let j=0;j<Math.min(6,c.path.length);j++){
    const d=length(c.path[j],p)
    if(d<dist){best=j;dist=d}
  }
  if(best)c.path.splice(0,best)
  if(dist<.35)c.path.shift()
  if(!c.path.length){
    if(a.order&&gap<1.08)return a.goal
    arrive(c,a)
    return
  }
  if(c.path.length>1&&length(c.path[1],p)<1.07)return c.path[1]
  return c.path[0]
 }
 function free(p){
   return !fleet.walkObstacle(p)&&!blocked(p,plots,.249)
 }
 function move(c,a,dt,target,bike,t){
   const p=c.body.position,gap=target?length(p,target):0
   let vx=gap>.001?(target.x-p.x)/gap:0,vz=gap>.001?(target.z-p.z)/gap:0
   const i=cell(p.x,p.z),wantX=vx,wantZ=vz
   let yieldToBike=false
   if(bike&&close(p,bike,6.1)){
     const dx=p.x-bike.x,dz=p.z-bike.z,si=Math.sin(bike.yaw),co=Math.cos(bike.yaw)
     const ahead=-si*dx-co*dz,side=co*dx-si*dz
     if(ahead>-.95&&ahead<5.72&&Math.abs(side)<1.24&&!a.arrived){
      const swing=(side<-.01?-1:1)*clamp((1.33-Math.abs(side))*3.4,.42,2)
      vx=vx*.31+swing*co
      vz=vz*.31-swing*si
      yieldToBike=true
      if(t-a.lastAvoid>.94)stats.dodges++
      a.lastAvoid=t
     }
   }
   // Predicted local separation, with a consistent right-hand passing bias.
   for(let x=-4096;x<=4096;x+=4096)for(let k=i+x-1;k<=i+x+1;k++){
     const row=bins.get(k)
     if(!row)continue
     for(const b of row){
      if(a.id===b.id)continue
      const dx=p.x-b.p.x,dz=p.z-b.p.z
      const d2=dx*dx+dz*dz
      if(d2>2.41)continue
      const d=Math.sqrt(d2)||.0001,g=.365+b.r,head=-(dx*wantX+dz*wantZ)
      const push=Math.max(0,g+.088-d)*(b.id<0?7.8:4.75)
      const resistance=a.arrived?.08:yieldToBike?.48:1
      vx+=push*(d<.003?(a.id%2?1:-1):dx/d)*resistance
      vz+=push*dz/d*resistance
      if(head>0&&!yieldToBike){
       const lateral=(dz-.26*b.vz)*wantX-(dx-.26*b.vx)*wantZ
       if(Math.abs(lateral)<g&&head<1.47){
        const sign=lateral<-.092?-1:1
        const force=sign*(1.51-head)*(g-Math.abs(lateral))*(b.id<0?3.3:2.1)
        vx-=wantZ*force
        vz+=wantX*force
       }
      }
     }
   }
   const magnitude=Math.hypot(vx,vz)
   const speed=(yieldToBike?1.72:a.haste)*Math.min(1,magnitude)
   const alpha=1-Math.exp(-dt*(yieldToBike?17:11))
   const scale=speed/(magnitude||1)
   a.vx+=(vx*scale-a.vx)*alpha
   a.vz+=(vz*scale-a.vz)*alpha
   if(!target&&a.arrived){a.vx*=.4;a.vz*=.4}
   const oldX=p.x,oldZ=p.z,stepX=a.vx*dt,stepZ=a.vz*dt
   if(speed>.01||Math.abs(stepX)+Math.abs(stepZ)>.0001){
    if(free({x:p.x+stepX,z:p.z+stepZ})){p.x+=stepX;p.z+=stepZ}
    else if(free({x:p.x+stepX,z:p.z})){p.x+=stepX;a.vz=0}
    else if(free({x:p.x,z:p.z+stepZ})){p.z+=stepZ;a.vx=0}
    else a.vx=a.vz=0
   }
   const dx=p.x-oldX,dz=p.z-oldZ,dist=Math.hypot(dx,dz)
   if(target){
     a.stuck=dx*wantX+dz*wantZ<dt*.22?a.stuck+dt:Math.max(0,a.stuck-dt*.38)
     if(a.stuck>1.6){
      c.path=[];a.stuck=0;a.replan=.12+(a.id%5)*.077
      if(!a.order&&a.routeAge>12){c.direction*=-1;a.goal=null}
      stats.retries++
     }
     a.routeAge+=dt
   }
   const angle=dist>dt*.21?Math.atan2(dx,dz):target?c.body.rotation.y:a.heading
   look(c.body,angle,1-Math.exp(-dt*8.35))
   return clamp(dist/(dt*1.14||1),0,1)
 }
 return {
  stats,layout,release,line:[],
  step(t,dt,map,player,walking,first,camera,traffic,friends=[]){
   actors.length=0
   bins.clear()
   const bike=fleet.ridden
   if(walking)point(player,bike?.54:.417)
   for(const q of this.line)point(q,.57)
   for(const friend of friends)if(friend.visible&&friend.parent?.visible)point(friend.getWorldPosition(friend.userData.contactAt),.403)
   for(const b of traffic)if(b.o.visible)point(b.o.position,.59)
   for(let i=0;i<crowd.length;i++){
     const c=crowd[i],p=c.body.position
     if(camera.position.distanceToSquared(p)>(i>=39?94:157)**2){c.body.visible=false;continue}
     const a=plan(c,i)
     actors.push(c)
     point(p,.326,i,a.vx,a.vz)
   }
   if(dt>0)dispatch(camera,t)
   budget=3
   const ox=camera.position.x-player.x,oz=camera.position.z-player.z
   for(let n=0;n<actors.length;n++){
    const c=actors[(turn+n)%actors.length],p=c.body.position,a=state.get(c)
    let amt=a.amt||0
    if(dt>0){
      const steps=Math.ceil(dt/.078),h=dt/steps
      for(let j=0;j<steps;j++)amt=move(c,a,h,aim(c,a,map,h),bike,t)
      a.amt=amt
      if(c.carrying&&(a.snack-=dt)<=0){
       c.hold()
       c.carrying=false
       c.activity='吃完了去散步'
      }
    }
    p.y=deck(p)
    const f=clamp(((p.x-player.x)*ox+(p.z-player.z)*oz)/(ox*ox+oz*oz||1),0,1)
    c.body.visible=!walking||Math.hypot(p.x-player.x-ox*f,p.z-player.z-oz*f)>(first?.69:.59)
    if(!c.body.visible)continue
    c.pose(t+a.id*.11,amt,false,c.carrying?Math.max(0,Math.sin(t*1.65+a.id)):0,camera.position.distanceTo(p))
   }
   turn=(turn+3)%(actors.length||1)
  }
 }
}
