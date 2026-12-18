import * as T from 'three'
import {deck} from './survey.ts'
import {entryEN} from './wentai.ts'

const pi=Math.PI, smooth=T.MathUtils.smoothstep
const local=(x,z)=>{const [e,n]=entryEN(x,z);return new T.Vector3(n+45,0,e+26)}
const point=new T.Vector3()
// A closed, walkable circuit. Two people pass at the double doorway,
// fan out after the landing, then cross over only at the two ends.
// All these students were already in the plaza, their appearance is unchanged.
const stops=[
 [-2.08,-1.956],[-1.536,-2.528],[-.463,-1.863],
 [-.431,.838],[-.579,2.413],[-1.367,4.82],[-2.612,9.283],
 [-2.944,17.422],[-2.71,24.831],[-3.157,33.94],[-2.322,38.747],
 [-.692,39.253],[1.632,38.776],[2.609,37.375],
 [2.755,32.1],[2.413,24.106],[1.918,17.263],[1.628,10.57],
 [.83,5.06],[.446,2.296],[.433,-.948],[.727,-2.006],
 [.736,-3.658],[-.257,-4.16],[-1.329,-3.723],[-2.091,-2.941]
].map(([x,z])=>local(x,z))
const path=new T.CatmullRomCurve3(stops,true,'centripetal')
path.arcLengthDivisions=632
const length=path.getLength()
const qt=new T.Vector3(),dir=new T.Vector3(),fwd=new T.Vector3()
const offsets=[1.7,5.6,12.7,14.58,22.45,27.1,32.34,38.68,43.75,49.1,56.93,63.2,70.45,77.58]
export function departure(body,id,t,pose){
 const u=((1.238*t+offsets[id])%length)/length
 path.getPointAt(u,qt)
 path.getPointAt((u+.0026)%1,fwd)
 dir.subVectors(fwd,qt).normalize()
 const freedom=smooth(qt.z,-36.85,-29.65)*(1-smooth(qt.z,-10,-4.87))
 const shift=freedom*(Math.sin(id*12.972+id*id*2.198)*1.263+Math.cos(id*2.221+t*.362)*.362)
 const dx=qt.x+dir.z*shift,dz=qt.z-dir.x*shift
 point.set(dx-114,0,dz-20.5)
 const h=deck(point)
 body.position.set(dx,h,dz)
 body.rotation.y=Math.atan2(dir.x,dir.z)
 pose(t*.828+id*3.419,.713+.086*Math.sin(id))
}
export function populateCourt(parent,guest){
 const add=(i,x,z,angle,walking=false)=>{
  const p=local(x,z)
  const body=guest(parent,p.x,p.z,i+5,angle)
  body.name='文泰楼 · 下课 '+(i+1)
  if(walking)body.userData.classRoute=i
  else body.userData.afterClass=true
 }
 for(let i=0;i<offsets.length;i++)add(i,-.698,4.969,0,true)
 // A couple reading the bulletin. Keep the step and wheelchair paths clear.
 add(14,4.554,4.931,Math.PI+.17)
 add(15,5.439,5.56,Math.PI+.474)
}
