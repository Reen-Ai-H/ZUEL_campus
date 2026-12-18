// A small collection of pinnate, broadleaf, hanging and flowering sprays.
// One atlas for all species. New leaves use an independent deterministic seed,
// so changing the outline of a branch cannot move a parking space or NPC.
import * as T from 'three'
export const tau=Math.PI*2
export function generator(seed){
 return ()=> (seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296
}
export function sprays(){
 const canvas=document.createElement('canvas')
 canvas.width=canvas.height=1536
 const ctx=canvas.getContext('2d',{alpha:true})
 const rng=generator(30849)
 function drawLeaf(x,y,len,angle,species){
   const pink=species===2&&rng()<.86
   const w=len*(pink?.38:species===3?.115:.223+rng()*.084)
   ctx.save()
   ctx.translate(x,y);ctx.rotate(angle)
   const a=149+Math.floor(99*rng()),t=pink?.99:.925
   ctx.fillStyle='rgb('+a+','+(a*t)+','+(a*(pink?.96:.876))+')'
   ctx.beginPath();ctx.moveTo(0,0)
   ctx.bezierCurveTo(len*.3,-w,len*.66,-w*1.47,len,0)
   ctx.bezierCurveTo(len*.52,w,len*.31,w*1.22,0,0);ctx.fill()
   ctx.fillStyle='rgba(43,35,24,.255)'
   ctx.beginPath();ctx.moveTo(0,0)
   ctx.quadraticCurveTo(len*.38,w*1.73,len,0);ctx.fill()
   if(len>18){
    ctx.strokeStyle='rgba(255,253,199,.39)'
    ctx.lineWidth=.84
    ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(.794*len,0);ctx.stroke()
   }
   if(pink&&rng()<.58){
    ctx.fillStyle='rgba(255,247,233,.64)'
    ctx.beginPath();ctx.arc(len/2,-w*.3,w*.63,0,tau);ctx.fill()
   }
   ctx.restore()
 }
 for(let k=0;k<9;k++){
  const species=k%3===2?3:k===3||k===4?2:0
  ctx.save();ctx.translate(k%3*512,Math.floor(k/3)*512)
  ctx.beginPath();ctx.rect(5,5,502,502);ctx.clip()
  const dense=k>=6
  const willow=species===3
  const cx=256,cy=willow?33:398
  const count=willow?23:dense?43:24
  for(let j=0;j<count;j++){
    const a=j*2.399+1.12,rr=.28+.72*Math.sqrt(rng())
    const tx=256+Math.cos(a)*rr*(willow?182:198)
    const ty=willow?241+rng()*205:234+Math.sin(a)*rr*173
    const bend=rng()*.272
    let lastX=cx,lastY=cy
    for(let i=1;i<=9;i++){
     const t=i/9,dx=tx-cx,dy=ty-cy
     const x=cx+dx*t-dy*bend*Math.sin(t*Math.PI)
     const y=cy+dy*t+dx*bend*Math.sin(t*Math.PI)
     ctx.strokeStyle='rgb(97,88,65)'
     ctx.lineWidth=(1.056-t)*2+.55
     ctx.beginPath();ctx.moveTo(lastX,lastY);ctx.lineTo(x,y);ctx.stroke()
     const facing=Math.atan2(y-lastY,x-lastX)
     if(i>2||dense||willow)for(const side of [-1,1]){
      const dir=willow?Math.PI/2+side*(.24+rng()*.75):facing+side*(.26+.98*rng())
      drawLeaf(x+(rng()-.5)*14,y+(rng()-.5)*18,(willow?29:22)+rng()*(willow?41:27),dir,species)
      if(species===2||dense)drawLeaf(x+(rng()-.5)*22,y+(rng()-.5)*32,21+rng()*19,dir-.81,species)
     }
     lastX=x;lastY=y
    }
  }
  ctx.restore()
 }
 const map=new T.CanvasTexture(canvas)
 map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
 return map
}
export const vector=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
const color=new T.Color(),basis=vector(),cross=vector()
export class Stream{
 constructor(){this.p=[];this.norm=[];this.uv=[];this.index=[];this.col=[]}
 vertex(pt,n,u,v,c,gain=1){
  this.p.push(pt.x,pt.y,pt.z)
  this.norm.push(n.x,n.y,n.z)
  this.uv.push(u,v)
  this.col.push(c.r*gain,c.g*gain,c.b*gain)
 }
 tube(start,end,r0,r1,n=7,c=0xfff6ee){
  const axis=end.clone().sub(start),i=this.p.length/3,len=axis.length()
  if(len<.001)return
  axis.normalize()
  basis.set(0,0,1)
  if(Math.abs(axis.z)>.83)basis.set(1,0,0)
  basis.cross(axis).normalize()
  cross.crossVectors(axis,basis)
  color.setHex(c)
  for(let j=0;j<=n;j++){
   const angle=j*tau/n
   const normal=basis.clone().multiplyScalar(Math.cos(angle)).addScaledVector(cross,Math.sin(angle))
   const taper=normal.clone().addScaledVector(axis,(r0-r1)/len).normalize()
   this.vertex(start.clone().addScaledVector(normal,r0),taper,j/n,start.y*.54,color)
   this.vertex(end.clone().addScaledVector(normal,r1),taper,j/n,end.y*.54,color)
   if(!j)continue
   const k=i+j*2
   this.index.push(k-2,k,k+1,k+1,k-1,k-2)
  }
 }
 spray(x,y,z,w,h,yaw,tilt,lean,c,tile,bright){
  const i=this.p.length/3
  const n=vector(x*.24,.31+(y-3)*.57,z*.24).normalize()
  const dx=vector(Math.cos(yaw),lean,-Math.sin(yaw)).multiplyScalar(w/2)
  const dy=vector(Math.sin(yaw)*Math.sin(tilt),Math.cos(tilt),Math.cos(yaw)*Math.sin(tilt)).multiplyScalar(h/2)
  const mid=vector(x,y,z)
  color.setHex(c)
  for(const [u,v]of [[0,0],[1,0],[1,1],[0,1]]){
   const pt=mid.clone().addScaledVector(dx,u*2-1).addScaledVector(dy,v*2-1)
   const normal=n.clone().addScaledVector(vector(0,1,0),v?.137:-.126).normalize()
   this.vertex(pt,normal,(tile%3+.009+u*.982)/3,1-(Math.floor(tile/3)+.991-v*.982)/3,color,(v?1.23:.675)*bright)
  }
  this.index.push(i,i+1,i+2,i+2,i+3,i)
 }
 finish(){
  const geo=new T.BufferGeometry()
  for(const [key,arr] of [['position',this.p],['normal',this.norm],['color',this.col],['uv',this.uv]])geo.setAttribute(key,new T.Float32BufferAttribute(arr,key==='uv'?2:3))
  geo.setIndex(this.index);geo.computeBoundingSphere()
  return geo
 }
}
