import {at} from './survey.ts'
import {angleDiff} from './mobility.ts'

// Campus shuttle service designed for the game. East/north metres on the
// existing school roads. The vehicle faces +Z. The doors are on its right (-X).
export function sidePoint(base,right=0,forward=0) {
 const s=Math.sin(base.heading),c=Math.cos(base.heading)
 return {x:base.x+s*forward-c*right,z:base.z+c*forward+s*right}
}
const turn=Math.atan2(18.37,32.32)
const westH=-Math.PI+turn
const west={...sidePoint({...at(26,-5.6+(26-19.56)*18.37/32.32),heading:westH},1.64),heading:westH}
const lake={...at(-533,44.075),heading:-Math.PI+.009}
function stop(id,title,bay) {
 const platform=sidePoint(bay,3.31),entry=sidePoint(bay,2.383,1.784)
 return {id,title,bay,platform,entry,rotation:bay.heading+Math.PI/2}
}
export const stations=[stop(0,'西苑站',west),stop(1,'南湖绿道站',lake)]
const curves=[
 [44,3.98,5.23],
 [-550.66,37.98,5.21],
]
const toXY=([e,n])=>at(e,n)
const chain=(...points)=>points.map(toXY)
const outbound=[west,...chain([20.2,-3.34],[15,-7.04],[10.18,-10.49],[4.3,-13.196],[-1.91,-13.788],
 [-70,-13.865],[-158,-13.93],[-195,-13.97],[-201.81,-13.89],[-205.32,-13.03],
 [-208.36,-10.61],[-211.65,-5.283],[-216.283,.979],[-226.158,8.373],[-236.623,14.593],[-249.26,20.871],
 [-261.41,26.14],[-276.15,31.318],[-294.743,35.09],[-314.562,38.046],[-334.894,39.9],
 [-403,42.5],[-471.876,43.642],[-502.733,44.143]),lake]
// The turnbacks occupy the two open aprons outside the main cycling line.
function loop(e,n,r,a,side){
 const points=[]
 for(let j=0;j<=15;j++){
  const h=a+(j/15)*Math.PI*side
  points.push(at(e+Math.sin(h)*r,n+Math.cos(h)*r))
 }
 return points
}
const [eastTurn,lakeTurn]=curves
export const forecourts=curves.map(([e,n,r])=>({...at(e,n),radius:r+2.13}))
const inbound=[lake,...chain([-544.65,43.38]),...loop(...lakeTurn,0,-1),
 ...chain([-547.29,33.79],[-542.39,37.294],[-538.73,39.804],[-533.46,40.766],
 [-502.74,40.84],[-471.93,40.36],[-403.11,39.22],[-335.03,36.62],[-314.95,34.79],
 [-295.22,31.84],[-277.07,28.109],[-262.66,22.97],[-250.55,17.81],[-238.15,11.699],
 [-227.77,5.541],[-218.38,-1.25],[-210.76,-9.49],[-206.72,-14.895],[-203.67,-16.632],
 [-197.8,-17.22],[-169,-17.209],[-65,-17.09],[-1,-17.007],[3.58,-16.87],[8.67,-14.654],
 [14.99,-10.96],[19.87,-7.29],[26.22,-4.055],[30.6,-3.92],[35.57,-4.851],[40.98,-3.722]),
 ...loop(...eastTurn,Math.PI-turn,-1),west]

// Sample Hermite curves at approximately 15-centimetre spacing. Join the
// terminal tangents at both ends to avoid a visible steering jump at the kerb.
function vector(a,b){
 const x=b.x-a.x,z=b.z-a.z,d=Math.hypot(x,z)
 return {x:x/d,z:z/d,d}
}
function track(points) {
 const arc=[{x:points[0].x,z:points[0].z,m:0}],last=points.length-1
 let metres=0
 function tangent(i) {
   if(i===0||i===last){
     const a=points[i].heading
     return {x:Math.sin(a),z:Math.cos(a)}
   }
   const a=vector(points[i-1],points[i]),b=vector(points[i],points[i+1])
   return vector({x:-a.x,z:-a.z},b)
 }
 for(let j=0;j<last;j++){
   const a=points[j],b=points[j+1],u=tangent(j),v=tangent(j+1)
   const len=vector(a,b).d,count=Math.ceil(len/.156)
   for(let k=1;k<=count;k++){
     const f=k/count,g=1-f
     const h=t=>(1+2*f)*g*g*a[t]+(1+2*g)*f*f*b[t]+len*f*g*(g*u[t]-f*v[t])
     const q={x:h('x'),z:h('z')}
     metres+=vector(arc.at(-1),q).d
     arc.push({...q,m:metres})
   }
 }
 function sample(s) {
   if(s<=0)return arc[0]
   if(s>=metres)return arc.at(-1)
   let a=0,b=arc.length-1
   while(b-a>1){const j=(a+b)>>1;if(arc[j].m>s)b=j;else a=j}
   const u=arc[a],v=arc[b],f=(s-u.m)/(v.m-u.m)
   return {x:u.x+f*(v.x-u.x),z:u.z+f*(v.z-u.z),m:s}
 }
 function heading(s,d=1.53){
   if(s<=0)return points[0].heading
   if(s>=metres)return points[last].heading
   const a=sample(s-d),b=sample(s+d)
   return Math.atan2(b.x-a.x,b.z-a.z)
 }
 function pose(s){
   return {...sample(s),heading:heading(s),curvature:angleDiff(heading(s+1.57),heading(s-1.57))/3.14}
 }
 return {pose,metres,arc}
}
export const shuttleTracks=[track(outbound),track(inbound)]
