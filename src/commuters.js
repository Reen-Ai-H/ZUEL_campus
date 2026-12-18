import {commute} from './course.js'
import {deck} from './survey.ts'
import {angleDiff} from './mobility.ts'

const clamp=(x,a,b)=>Math.min(Math.max(x,a),b)
const mix=(a,b,t)=>a+(b-a)*t
const ease=x=>x*x*(3-2*x)
const bend=(a,b,t)=>a+angleDiff(b,a)*t
const mod=(n,m)=>n<0?n+m:n>=m?n-m:n

// Two continuous loops with physical turns in the plazas. Riders keep their
// place in a lane when distant. Route samples are shared by all commuters.
export function lane(radius){
 const start=3.1,end=commute.lengthM-15.73,L=end-start,turn=Math.PI*radius,len=2*(L+turn)
 const count=Math.ceil(len/.34)
 function sample(s){
  const back=s>L+turn
  if(back)s-=L+turn
  const d=back?end-Math.min(L,s):start+Math.min(L,s)
  const u=clamp((s-L)/radius,0,Math.PI)
  const t=commute(d)
  const ramp=Math.min(clamp((d-242)/14,0,1),clamp((307-d)/14,0,1))
  const side=-1.32*ease(ramp)
  const angle=t.angle+(back?Math.PI:0)
  const off=side+(back?1:-1)*radius*Math.cos(u)
  const extra=radius*Math.sin(u)
  const x=t.x+Math.cos(t.angle)*off+Math.sin(angle)*extra
  const z=t.z-Math.sin(t.angle)*off+Math.cos(angle)*extra
  return {x,z,turn:u>0&&u<Math.PI}
 }
 const path=Array.from({length:count},(_,i)=>sample(len*i/count))
 for(let i=0;i<count;i++){
   const p=path[i],a=path[mod(i-1,count)],b=path[mod(i+1,count)]
   p.angle=Math.atan2(b.x-a.x,b.z-a.z)
   p.curve=angleDiff(Math.atan2(b.x-p.x,b.z-p.z),Math.atan2(p.x-a.x,p.z-a.z))
 }
 const at=(s)=>{
   const k=count*mod(s,len)/len,i=Math.floor(k),a=path[i],b=path[(i+1)%count],t=k-i
   const turn=Math.min(s,len-s,Math.abs(s-L),Math.abs(s-(L*2+Math.PI*radius)))
   return {x:mix(a.x,b.x,t),z:mix(a.z,b.z,t),angle:bend(a.angle,b.angle,t),curve:mix(a.curve,b.curve,t),slow:a.turn||turn<5}
 }
 return {at,len}
}

export const widths=[1.29,2.405]
const spacing=5 // Riders in the same group start in small packs after class.
export function circulation(bikes){
 const loops=widths.map(lane)
 const lines=[[],[]]
 const last={x:Infinity,z:Infinity}
 const stats={online:0,yields:0,behind:0}
 const pool=bikes.map((b,i)=>{
   const j=i>>1,k=i%2,row=lines[k],l=loops[k],group=Math.floor(j/spacing)
   const base=l.len*group/Math.ceil(bikes.length/2/spacing)
   const s=mod(base+(j%spacing)*(5.64+group%4*.82)+k*(group%3?3.34:29.61)+group%5*5.18,l.len)
   const desire=4.4+(group*17%13)*.067+(k?0:.735)+.09*(j%spacing)
   const a={...b,s,k,loop:l,base:desire,active:false,rest:j%spacing<2,speed:desire,spin:0,lean:0,shift:0,swerve:0,
    pos:l.at(s),changed:0}
   row.push(a)
   return a
 })
 for(const row of lines)row.sort((a,b)=>a.s-b.s)
 let begun=false
 function update(dt,eye,dense,world){
  stats.behind=stats.online=0
  const {fleet,player,crowd}=world
  const own=fleet.ridden
  const riders=[]
  const moving=own||player
  const nearby=[moving]
  const vx=(moving.x-(last.px??moving.x))/(dt||1),vz=(moving.z-(last.pz??moving.z))/(dt||1)
  last.px=moving.x
  last.pz=moving.z
  for(const b of fleet.bikes)if(!b.owner&&b.moved&&Math.abs(eye.x-b.x)<98&&Math.abs(eye.z-b.z)<98)nearby.push(b)
  for(const c of crowd)if(c.body.visible&&c.body.position.distanceToSquared(eye)<64**2)nearby.push(c.body.position)
  const far=Math.abs(eye.x-last.x)>65||Math.abs(eye.z-last.z)>65
  last.x=eye.x;last.z=eye.z
  for(const row of lines){
    let ahead
    for(let i=row.length*2-1;i>=0;i--){
     const a=row[i%row.length]
     if(i>=row.length){
       const d=eye.distanceToSquared({x:a.pos.x,z:a.pos.z,y:0})
       a.close=d<97**2
       const wanted=dense||a.rest
       if(!begun||far||d>84**2)a.active=wanted
       ahead=a
       continue
     }
     // Inactive riders still keep their position to avoid reappearing in a queue.
     a.front=ahead
     ahead=a
     if(!a.active&&!a.close)continue
     if(a.active)stats.online++
     if(a.close&&a.active)riders.push(a)
    }
  }
  begun=true
  const h=dt/Math.max(1,Math.ceil(dt/.063))
  for(let iter=0;iter<Math.max(1,Math.ceil(dt/.063));iter++){
    for(const a of pool){
     const p=a.pos
     let speed=p.slow?2.37:a.base
     let shift=0
     if(a.active&&a.close){
       const fx=Math.sin(p.angle),fz=Math.cos(p.angle)
       // The outside lane normally yields outward. Check its swept path first.
       const yieldFor=(b,parked)=>{
        const x=b.x-p.x,z=b.z-p.z
        if(Math.abs(x)>13||Math.abs(z)>13)return
        const d=x*fx+z*fz
        if(d< -2.04||d>12.91)return
        const closing=b===moving?clamp(-vx*fx-vz*fz,-8,15):0
        const time=clamp(d/Math.max(.05,a.speed+closing),0,.84)
        const target=b===moving?{
          x:b.x+clamp(vx,-14,14)*time,z:b.z+clamp(vz,-14,14)*time
        }:b
        const future=a.loop.at(a.s+a.speed*time)
        const fa=Math.sin(future.angle),fb=Math.cos(future.angle)
        const dx=target.x-future.x,dz=target.z-future.z
        const off=dx*fb-dz*fa
        if(Math.abs(off)>1.23)return
        let direction=off>.12?-1:off<-.12?1:a.k?-1:1
        if(a.swerve>0&&Math.abs(off)<.44&&a.shift)direction=Math.sign(a.shift)
        const testTurn=offset=>{
          if(Math.abs(offset)>1.56||p.slow&&closing<1)return false
          const xx=future.x+fb*offset,zz=future.z-fa*offset
          for(const r of riders)if(a!==r&&Math.abs(r.pos.x-xx)<8&&Math.abs(r.pos.z-zz)<8){
            const other=r.loop.at(r.s+r.speed*time)
            const rx=other.x+Math.cos(other.angle)*r.shift-xx,rz=other.z-Math.sin(other.angle)*r.shift-zz
            if(Math.abs(rx*fb-rz*fa)<.86&&Math.abs(rx*fa+rz*fb)<2.35)return false
          }
          return !fleet.barrier({x:xx,z:zz},.37,parked)
        }
        let offset=off+direction*1.26
        let clear=testTurn(offset)
        if(!clear){offset=off-direction*1.26;clear=testTurn(offset)}
        if(clear&&Math.abs(shift)<Math.abs(offset)){
          shift=offset
          if(a.swerve<=0)stats.yields++
          a.swerve=.38
        }
        if(d>0&&Math.abs(a.shift-off)<.94){
          const limit=Math.max(0,(d-(parked?1.97:1.39))*1.61-.15*Math.max(0,closing))
          speed=Math.min(speed,limit)
        }
       }
       for(const b of nearby)yieldFor(b,b.yaw!==undefined?b:null)
       if(!shift&&a.swerve>0)shift=a.shift
     }
     a.swerve=Math.max(0,a.swerve-h)
     const front=a.front
     if(front){
       const dist=mod(front.s-a.s,a.loop.len)
       const ceiling=Math.max(0,(dist-2.61)*1.03+front.speed*.63)
       if(ceiling<speed&&a.active&&a.close)stats.behind++
       speed=Math.min(speed,ceiling,Math.max(0,dist-2.18)/Math.max(h,.0001))
     }
     a.v=clamp(speed,a.speed-h*10,a.speed+h*2.9)
     a.lateral=clamp((shift-a.shift)*6,-2.84,2.84)
    }
    for(const a of pool){
      a.speed=a.v
      a.shift+=a.lateral*h
      a.spin+=a.speed*h/.33
      a.s=mod(a.s+a.speed*h,a.loop.len)
      a.pos=a.loop.at(a.s)
    }
  }
  for(const a of pool){
    const p=a.pos
    a.o.visible=a.active&&a.close&&eye.y<125
    if(!a.o.visible)continue
    const sn=Math.sin(p.angle),cs=Math.cos(p.angle),steer=Math.atan2(a.lateral,Math.max(3.62,a.speed))
    const q=a.o.position
    q.x=p.x+cs*a.shift
    q.z=p.z-sn*a.shift
    q.y=deck(q)+.012
    a.lean=mix(a.lean,-clamp(p.curve*2+steer*.24,-.28,.28),1-Math.exp(-dt*6))
    a.tilt=bend(a.tilt??0,steer,1-Math.exp(-dt*9))
    const rise=deck({x:q.x+sn*.52,z:q.z+cs*.52})-deck({x:q.x-sn*.52,z:q.z-cs*.52})
    a.o.rotation.set(-Math.atan(rise),p.angle+a.tilt,a.lean,'YXZ')
    if(eye.y-q.y<4.8){
      const ux=eye.x-player.x,uz=eye.z-player.z,d2=ux*ux+uz*uz
      if(d2>.01&&d2<52){
       const f=((q.x-player.x)*ux+(q.z-player.z)*uz)/d2
       // A cyclist riding past the chase camera should not fill the entire view.
       if(f>.12&&f<1.25&&Math.hypot(q.x-player.x-ux*f,q.z-player.z-uz*f)<.6)
         a.o.visible=false
      }
    }
    Object.assign(a.o.children[1].userData.motion,{spin:a.spin,steer:-a.tilt*.53-p.curve})
  }
  return riders
 }
 return {update,stats,all:pool}
}
