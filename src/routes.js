import {at,en} from './survey.ts'
import {avenue} from './course.js'

// Physical routes in [east,north] metres. Out and back deliberately use
// different roads. Keep the approach through 西苑 straight until the bars clear.
export const westApproach=[[-18,-54],[-11,-45],[-4.5,-31],[-4.5,-15],[-4.5,-7],[-4.5,3],[-5.25,12],[-6.35,23],[-7.36,35]]
export const southbound=[[-7.39,35],[-6.36,23],[-5.28,12],[-4.5,3],[-4.5,-5],[-4.5,-13.75],[-8,-15.5],[-22,-15.5]]
export const lakeRoad=[[-93,-15.5],[-204,-15.5],[-209,-9],[-217,0],[-238,14],[-262,24],[-295,33],[-335,38],[-403,41],[-471,42],[-550,42],[-563.8,61],[-573,80],[-575,90],[-575,97],[-573.76,105],[-571.4,112]]
export const homeRoad=[[-571.4,112],[-566.7,103],[-566.74,91],[-567,84],[-560,77],[-549.4,58],[-549.4,42],[-549.2,6.19],[-548.92,-76.14],[-548.5,-151.38],[-469.57,-150.45],[-469.5,-158.84],[-388,-159.15],[-301,-160.55],[-241.74,-163.62],[-209.25,-163.02],[-206.32,-79],[-204.28,-15.59],[-81,-15.5],[-20,-15.5],[-11.38,-15.5],[-10.63,-25],[-10.78,-44.6],[-16.72,-51.57],[-22.18,-54]]
export const returnEast=avenue.slice(1).reverse()

// Join the nearest segment, so switching a destination mid-ride never sends
// a rider back to the original start. Any turn inside the current block is
// left to the player. The compass and the minimap share the same route.
export function join(path,point){
 const [e,n]=en(point)
 let best=Infinity,index=0
 for(let i=0;i<path.length-1;i++){
  const [x,y]=path[i],dx=path[i+1][0]-x,dy=path[i+1][1]-y
  const f=Math.max(0,Math.min(1,((e-x)*dx+(n-y)*dy)/(dx*dx+dy*dy||1)))
  const d=(e-x-f*dx)**2+(n-y-f*dy)**2
  if(d<best){
    best=d;index=f>.05?i+1:i
  }
 }
 return path.slice(index).map(q=>at(...q))
}
