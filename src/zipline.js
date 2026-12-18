import {at,deck} from './survey.ts'
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(x,b))
const smooth=x=>clamp(x)**2*(3-2*clamp(x))
export const stations=[{...at(-21,-34),height:44},{...at(852,57),height:26}]
export const heading=Math.atan2(91,873)
export const span=Math.hypot(91,873)
export const duration={rise:5.46,travel:32.6,lower:3.94,walk:1.37}
export const timeToLand=Object.values(duration).reduce((a,b)=>a+b,0)
export function wire(f){
 return {x:stations[0].x+91*f, y:44-18*f-5.35*Math.sin(Math.PI*f), z:stations[0].z+873*f}
}
export function onCable(t){
 // Continuous slope at both ends. The middle section has constant speed.
 const v=clamp((t-duration.rise)/duration.travel),a=.113
 return v<a?v*v/(2*a*(1-a)):v>1-a?1-(1-v)**2/(2*a*(1-a)):(v-a*.5)/(1-a)
}
// Coin rows separated by an input/rest interval. Positive world +X is left
// from the east-facing camera. All 68 are reachable with a single key per row.
export const rows=[0,1,0,-1,1,-1,0,1,1,0,-1,0,1,-1,-1,0,0]
export const medals=rows.flatMap((side,i)=>[0,1,2,3].map(k=>({
  side,row:i,f:.051+i*(.877/16)+k*.00734
})))
export function landing(barrier){
 const {x,z}=stations[1]
 for(const sign of [1,-1]){
   for(const offset of [0,.45,-.45]){
     const p={x:x+offset,z:z+3.17*sign}
     if([1.95,2.2,2.49,2.74,2.94,3.17].every(d=>!barrier({x:x+offset*d/3.17,z:z+sign*d},.293)))return {...p,sign}
   }
 }
 return null
}
export function rideLine(data,award,fx){
 let t=0,index=0,points=0,combo=0,top=0,lean=0,swing=0,last=null,finished=null
 function step(dt,choice){
  if(finished)return finished
  const n=Math.max(1,Math.ceil(dt/.012)),h=dt/n
  for(let i=0;i<n;i++){
    t=Math.min(timeToLand,t+h)
    const f=onCable(t),control=smooth(t-duration.rise+.74)*smooth((1-f)*34)
    const target=clamp(choice,-1,1)*control
    const a=146*(target-lean)-20.2*swing
    swing+=a*h;lean+=swing*h
    while(index<medals.length&&f>=medals[index].f){
     const m=medals[index++]
     const caught=Math.abs(lean-m.side)<.555
     if(caught){
       points++
       combo++
       top=Math.max(top,combo)
       fx(combo,m)
     }else combo=0
     last={time:t,side:m.side,caught}
    }
  }
  const f=onCable(t)
  const up=smooth(t/duration.rise)
  const down=smooth((t-duration.rise-duration.travel)/duration.lower)
  const walk=smooth((t-timeToLand+duration.walk)/duration.walk)
  const p=wire(f)
  p.y=(p.y-2.12)*up*(1-down)+.127*(1-up+down)
  const state={f,t,up,down,walk,lean,combo,top,index,points,last,p,next:medals[index],finished:false,
   stage:t<duration.rise?'rise':f<1?'ride':walk>0?'step':'descend'}
  if(timeToLand-t<=1e-8){
    const best=data.air||0
    const gain=Math.max(0,points-best)
    data.air=Math.max(points,best)
    if(gain)award(gain)
    finished={...state,finished:true,gain,success:points>=48}
    return finished
  }
  return state
 }
 return {step}
}
