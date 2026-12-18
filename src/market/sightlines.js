import * as T from 'three'

// Occupied buildings run from |z|=8 to 16. Intersect a ray's horizontal
// slope intervals at both ends of each passage. Include a generous reveal
// for pipes and trims before excluding a rear block. No change to shadows.
const box=new T.Box3(),view=new T.Frustum(),matrix=new T.Matrix4()
const lanes=[[-19.8,-16.8],[9,12.2]]
export function throughRow(x,z,left,right){
 const near=7.954-z,far=15.633-z
 if(near<=.001)return true
 const lo=left-.41,hi=right+.41
 return Math.max((lo-x)/near,(lo-x)/far)<=Math.min((hi-x)/near,(hi-x)/far)
}
function reaches(eye,s){
 const z=s*eye.z,x=-s*eye.x
 if(z>=7.22||Math.abs(x)>29.2)return true
 for(const [left,right] of lanes){
  if(!throughRow(x,z,left,right))continue
  const a=-s*(left-.61),b=-s*(right+.61)
  box.min.set(Math.min(a,b),-.27,15.719*s-.791)
  box.max.set(Math.max(a,b),24.3,15.719*s+.791)
  if(view.intersectsBox(box))return true
 }
 // A path around either end needs to cross the front plane and stay inside
 // the projected bounds of the return buildings. The outermost court and
 // eastern stair tower extend past the central shop row.
 const near=8.079-z,far=15.538-z
 if(x+(-30.42-x)*far/near>(s===1?-42.36:-39.52))return true
 if(x+(30.42-x)*far/near<32.04)return true
 return false
}
export function returnViews(camera,visible){
 const p=camera.position
 camera.updateMatrixWorld()
 if(p.y>3.96||p.y<.1||camera.matrixWorld.elements[9]<-.261){
  visible.west=visible.east=true
  return
 }
 view.setFromProjectionMatrix(matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
 visible.west=reaches(p,-1)
 visible.east=reaches(p,1)
}
