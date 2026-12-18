// 东立面的局部坐标与 tools/wentai_court.py 的第七条测绘边一致。
// x 向建筑右侧，z 向广场。米。只在原楼体东门处修改高程和可走边界。
const heading = Math.atan2(1.21, 36.34)
const c = Math.cos(heading), s = Math.sin(heading)
export const entryEN=(x:number,z:number)=>[-67.825+z*c-x*s,-44.46+x*c+z*s]
export function vestibule(e:number,n:number){
  const a=n+44.46,b=e+67.825
  return {x:a*c-b*s,z:a*s+b*c}
}
export function entryGrade(e:number,n:number){
  if(e < -75 || e > -58 || n < -51 || n > -38)return
  const {x,z}=vestibule(e,n)
  if(x>-5.583 && x< -3.84 && z>=2.893 && z<8.401)
    return .285-Math.max(0,z-3.68)*.353/4.721
  if(Math.abs(x)<3.84 && z<=4.467 && z> -5.36)
    return z<=3.683?.285:z<=4.075?.167:.049
}
export function courtWalls(poly:number[][]){
  // The inset is only as deep as the modelled lobby. Behind it is the stair.
  const inset=[[3.213,0],[3.213,-4.936],[-3.213,-4.936],[-3.213,0]].map(([x,z])=>entryEN(x,z))
  return [...poly.slice(0,8),...inset,...poly.slice(8)]
}
export const entranceFixtures=[
  // sashes, inner rails, exposed foundations and two corner piers
  [-12.32,.309,11.78,.621],[12.32,.309,11.78,.621],
  [-5.19,1.427,2.701,2.982],[5.19,1.427,2.701,2.982],
  [-2.429,.972,2.752,.138],[2.429,.972,2.752,.138],
  [-1.089,.445,.264,1.23],[1.047,.445,.315,1.23],
  [3.649,1.519,.398,2.877],[-3.649,1.519,.398,2.877],
  [3.769,3.724,.081,1.63],[-3.769,4.315,.071,.522],
  [-5.521,5.858,.136,5.474],[-3.893,6.372,.109,4.511],
  [4.835,3.573,1.791,.222],[2.847,-3.114,2.299,.996],
  [-2.771,-5.443,1.043,.473],
].map(([x,z,w,d])=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j])=>entryEN(x+i*w*.5,z+j*d*.5)))

import court from './wentaiGround.json' with {type:'json'}
// Existing bicycles keep their reservation order and identifiers. Scatter
// the wheels inside the actual painted bays instead of producing a ruler line.
// Offsets measured within the parking lines. Empty pockets between groups
// leave room to pull out a bike. Serials still come from the original order.
const parkingPatterns=[
 [[.66,-.08,12],[1.73,.25,16],[2.82,-.05,9],[4.65,.138,-14],[6.12,-.097,-21],[7.32,-.241,-12],[9.824,.184,168],[11.39,-.097,9]],
 [[.977,-.193,175],[2.349,.221,-7],[4.61,.165,-15],[5.7,.126,4],[6.9,-.29,5],[8.791,-.069,182],[10.146,-.12,-23],[11.311,.138,-19]],
 [[.778,.098,-22],[2.105,-.288,-14],[3.96,-.14,14],[5.04,.199,11],[6.111,.108,4],[8.613,.025,196]],
 [[.66,-.109,-8],[1.909,-.296,-17],[3.11,-.144,-21],[5.02,.219,191],[7.16,.214,5],[8.346,.167,7]],
 [[.971,.068,22],[2.17,-.183,18],[3.768,.033,168],[5.616,.292,-19],[6.749,.073,-16]],
 [[.74,-.116,-28],[1.859,.136,-16],[3.551,.268,17],[4.728,.105,12],[6.787,-.214,178]],
]
export function courtBike(row:number,i:number){
  // Co-locate the two existing liveries on each side of the square.
  if((row<2 && [2,3,6].includes(i))||(row>=2&&row<4&&[1,4].includes(i)))row^=1
  const [start,n,count]=court.racks[row]
  const [shift,d,yaw]=parkingPatterns[row][i]
  return {e:start+shift,n:n+d,yaw:(row%2?1:-1)*Math.PI/2+yaw*Math.PI/180,count}
}
