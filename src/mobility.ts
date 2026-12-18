import type { Point, Plot } from './layout.ts'
import { blocked, length } from './layout.ts'
import { deck, gates } from './survey.ts'

export interface Bike extends Point {
 id:string
 red:boolean
 yaw:number
 owner: 'player'|'student'|''
 moved:boolean
}
export const angleDiff=(a:number,b:number)=> Math.atan2(Math.sin(a-b),Math.cos(a-b))
// Keep the camera inside the occupied sector of a revolving gate. Pull in
// before the leading sign, then ease back out only when the camera clears it.
export function canopyClearance(p:Point) {
 const ease=(d:number)=>{
   const t=Math.max(0,Math.min(1,d))
   return t*t*(3-2*t)
 }
 let clearance=1
 for(const g of gates){
   const along=ease((Math.abs(p.x-g.x)-2.55)/6.1)
   const across=ease((Math.abs(p.z-g.z)-g.lanes-.25)/1.64)
   clearance=Math.min(clearance,1-(1-along)*(1-across))
 }
 return clearance
}
export function offset(p:Point,yaw:number,forward:number,right=0){
 const c=Math.cos(yaw), s=Math.sin(yaw)
 return {x:p.x-forward*s+right*c,z:p.z-forward*c-right*s}
}
// Trunks, posts and street furniture come from model transforms after the street is built.
// Separate grid keeps the map survey independent of optional art assets.
export class Furniture {
 cells=new Map<number,(Point & {r:number})[]>()
 add({x,z}:Point,r:number) {
  const key=Math.floor(x/4)*4096+Math.floor(z/4)
  if(!this.cells.has(key)) this.cells.set(key,[])
  this.cells.get(key)!.push({x,z,r})
 }
 hits(p:Point,margin:number) {
  const i=Math.floor(p.x/4)*4096+Math.floor(p.z/4)
  for(let a=-4096;a<=4096;a+=4096) for(let j=i+a-1;j<=i+a+1;j++){
   const row=this.cells.get(j)
   if(row)for(const o of row) if((p.x-o.x)**2+(p.z-o.z)**2<(o.r+margin)**2)return true
  }
  return false
 }
}
export function nearFrame(p:Point,b:Bike,margin:number) {
 if(Math.abs(p.x-b.x)>1+margin||Math.abs(p.z-b.z)>1+margin)return false
 const dx=p.x-b.x,dz=p.z-b.z, along=dx*Math.sin(b.yaw)+dz*Math.cos(b.yaw)
 return Math.abs(along)<.83+margin&&Math.abs(dx*Math.cos(b.yaw)-dz*Math.sin(b.yaw))<.17+margin
}
export type Barrier=(p:Point,r:number,except?:Bike)=>boolean
export function fleetBarrier(list:()=>Plot[],props:Furniture,bikes:Bike[]):Barrier{
 return (p,r,except)=>blocked(p,list(),r)||props.hits(p,r)||bikes.some(b=>b!==except&&!b.owner&&nearFrame(p,b,r))
}
export function clearRay(a:Point,b:Point,barrier:Barrier,r:number,except?:Bike){
 const n=Math.ceil(length(a,b)/.15)
 for(let i=1;i<=n;i++)
  if(barrier({x:a.x+(b.x-a.x)*i/n,z:a.z+(b.z-a.z)*i/n},r,except))return false
 return true
}
export function freeExit(b:Bike,barrier:Barrier,occupied:(p:Point)=>boolean=()=>false){
 for(const [side,f] of [[-1,0],[1,0],[1,.55],[-1,.55],[1,-.55],[-1,-.55],[0,-1.38],[0,1.38],[1,1],[-1,1]]){
  const to=offset(b,b.yaw,f,side*.86)
  if(Math.abs(deck(to)-deck(b))<.42&&!occupied(to)&&clearRay(b,to,barrier,.31,b))return to
 }
 return null
}
export function fitsBike(p:Point,yaw:number,barrier:Barrier,b:Bike) {
 return !barrier(p,.31,b)&&!barrier(offset(p,yaw,.58),.228,b)&&!barrier(offset(p,yaw,-.58),.228,b)
}
export interface Motion {speed:number;turn:number;rot:number;impact:number}
export const still=():Motion=>({speed:0,turn:0,rot:0,impact:0})
export function rideStep(b:Bike,m:Motion,dt:number,throttle:number,brake:number,steer:number,barrier:Barrier,limit=Infinity,racing=false){
 const steps=Math.ceil(dt*100),h=dt/steps
 for(let i=0;i<steps;i++){
  m.impact=Math.max(0,m.impact-h)
  const max=b.red?6.8:racing?14:11.6
  const climb=deck(offset(b,b.yaw,.5))-deck(offset(b,b.yaw,-.5))
  m.turn+=(steer-m.turn)*(1-Math.exp(-h*(steer?10:14)))
  const propel=throttle?(b.red?3.4:5.95)*(1-.48*m.speed/max):-(b.red?.82:1.22)-.077*m.speed
  m.speed=Math.max(0,Math.min(max,m.speed+(propel-9.81*climb-brake*13.3)*h))
  if(m.speed>limit)m.speed=Math.max(limit,m.speed-14*h)
  const yaw=b.yaw-m.turn*h*(b.red?2.5:2.21)/(1+.095*m.speed)
  if(fitsBike(b,yaw,barrier,b))b.yaw=yaw
  if(m.speed<.001)continue
  const d=h*m.speed,to=offset(b,b.yaw,d)
  if(fitsBike(to,b.yaw,barrier,b)){
   b.x=to.x;b.z=to.z;m.rot+=d/.33
  }else{
   if(m.speed>1.5)m.impact=.42
   m.speed=0
  }
 }
}
