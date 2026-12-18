import * as T from 'three'

// Reusable procedural food surfaces. A single seed keeps the toasted islands
// and their height field fixed to the food while the pan moves.
let charred,vapour,foam
function gen(size,fn,color=true){
 const c=document.createElement('canvas')
 c.width=c.height=size
 let seed=179
 const rand=()=> (seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296
 fn(c.getContext('2d'),rand,size)
 const map=new T.CanvasTexture(c)
 map.anisotropy=8
 if(color)map.colorSpace=T.SRGBColorSpace
 return map
}
export function crust(){
 if(charred)return charred
 charred=gen(512,(ctx,random,s)=>{
  ctx.fillStyle='#ffeab9';ctx.fillRect(0,0,s,s)
  for(let i=0;i<780;i++){
   let x=random()*s,y=random()*s,a=random()*18+2
   const g=ctx.createRadialGradient(x,y,0,x,y,a)
   g.addColorStop(0,i%5?'#edb7648a':'#782708b7')
   g.addColorStop(.6,i%7?'#ffac4934':'#a0390987')
   g.addColorStop(1,'#d4650800')
   ctx.fillStyle=g;ctx.fillRect(x-a,y-a,2*a,2*a)
  }
  for(let i=0;i<8800;i++){
   ctx.fillStyle=i%5?'#fffde178':'#7c2f1971'
   ctx.beginPath();ctx.ellipse(random()*s,random()*s,.45+random()*.71,.7+random()*2.5,i*.28,0,6.283);ctx.fill()
  }
 })
 return charred
}
export function mist(){
 if(vapour)return vapour
 vapour=gen(128,(ctx,random,s)=>{
  for(let i=0;i<36;i++){
   const x=.5*s+(random()-.5)*.24*s,y=s*(.31+random()*.37),r=8+random()*29
   const g=ctx.createRadialGradient(x,y,0,x,y,r)
   g.addColorStop(0,'#fff5dc4b');g.addColorStop(.55,'#fbe5d21a');g.addColorStop(1,'#fffbe900')
   ctx.fillStyle=g;ctx.fillRect(x-r,y-r,2*r,2*r)
  }
 })
 return vapour
}
export function soup(){
 if(foam)return foam
 foam=gen(256,(g,random,s)=>{
  g.fillStyle='#f7c283';g.fillRect(0,0,s,s)
  for(let i=0;i<900;i++){
    const x=random()*s,y=random()*s,r=random()**4*13+.42
    g.fillStyle=i%6?'#97350a66':'#ffed85d4'
    g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill()
    g.lineWidth=.56;g.strokeStyle='#ffffd976';g.stroke()
    g.beginPath();g.arc(x,y,r*.64,3,4.6);g.stroke()
  }
 })
 return foam
}
