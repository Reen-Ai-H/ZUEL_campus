import nav from './roads.generated.js'
import {length,extents} from './layout.ts'
import {outside} from './terrain.ts'
import {clearRay} from './mobility.ts'

const {x0,z0,w,h}=nav
const count=w*h
const ground=new Uint8Array(count)
const bytes=atob(nav.data)
let cursor=0
for(let j=0;j<bytes.length;j+=2){
 const v=bytes.charCodeAt(j)|(bytes.charCodeAt(j+1)<<8),end=cursor+(v&1023)
 ground.fill(v>>10,cursor,end);cursor=end
}
if(cursor!==count)throw Error('导航栅格损坏')
const coord=k=>({x:k%w+x0,z:Math.floor(k/w)+z0})
const key=(x,z)=>x-x0+(z-z0)*w
const around=[-1,1,w,-w,w-1,w+1,1-w,-w-1]
const clamp=(a,b,c)=>Math.min(Math.max(a,b),c)
const heuristic=(dx,dz)=>Math.max(dx,dz)+.414214*Math.min(dx,dz)
const unit=()=>({
 cost:new Uint32Array(count),prev:new Int8Array(count),seen:new Uint16Array(count),
 grid:ground.slice(),open:new Int32Array(262144),scores:new Float64Array(262144)
})
let arena,generation=0

export function plan(start,end,fleet,plots,riding=false){
  if(!arena||generation===65000){arena=unit();generation=0}
  const {cost,prev,seen,grid,open,scores}=arena
  const stamp=++generation
  grid.set(ground)
  function fillBox(mid,rx,rz,margin,radius=0){
   const x1=Math.max(x0,Math.ceil(mid.x-rx-margin)),x2=Math.min(x0+w-1,Math.floor(mid.x+rx+margin))
   for(let z=Math.max(z0,Math.ceil(mid.z-rz-margin));z<=Math.min(z0+h-1,mid.z+rz+margin);z++){
     for(let x=x1;x<=x2;x++){
       const i=key(x,z)
       if(!grid[i])continue
       const d=radius?Math.hypot(x-mid.x,z-mid.z)-radius:Math.max(Math.abs(x-mid.x)-rx,Math.abs(z-mid.z)-rz)
       if(d<(riding?.53:.325))grid[i]=0
       else if(d<margin)grid[i]=Math.max(grid[i],34)
     }
   }
  }
  for(const list of fleet.props.cells.values())for(const v of list)fillBox(v,v.r,v.r,1,v.r)
  for(const b of fleet.bikes)if(!b.owner)fillBox(b,.186+.671*Math.abs(Math.sin(b.yaw)),.186+.671*Math.abs(Math.cos(b.yaw)),.89)
  for(const c of fleet.cats)fillBox(c,.225,.225,1,.225)
  for(const s of plots){
   if(s.key==='shop')continue
   const {x,z}=extents(s)
   fillBox(s,x,z,.89)
  }
  function nearest(p){
    let best=-1,d=10000
    const X=clamp(Math.round(p.x),x0,x0+w-1),Z=clamp(Math.round(p.z),z0,z0+h-1)
    for(let r=0;r<=18&&r<d+1;r++)for(let i=-r;i<=r;i++)for(const [x,z]of [[X+i,Z+r],[X+i,Z-r],[X-r,Z+i],[X+r,Z+i]]){
     const k=key(x,z)
     if(x<x0||x>=x0+w||z<z0||z>=z0+h||!grid[k])continue
     const dist=Math.hypot(p.x-x,p.z-z)
     if(dist<d){best=k;d=dist}
    }
    return d<4?best:-1
  }
  const root=nearest(start),goal=nearest(end)
  if(root<0||goal<0)return []
  const gx=goal%w,gz=Math.floor(goal/w)
  let len=0
  function push(node,score){
    let i=len++
    while(i>0){
      const j=(i-1)>>1
      if(scores[j]<=score)break
      open[i]=open[j];scores[i]=scores[j];i=j
    }
    open[i]=node;scores[i]=score
  }
  function pop(){
    const top=open[0],node=open[--len],score=scores[len]
    let i=0
    while(i*2+1<len){
     let j=i*2+1
     if(j+1<len&&scores[j+1]<scores[j])j++
     if(scores[j]>=score)break
     open[i]=open[j];scores[i]=scores[j];i=j
    }
    open[i]=node;scores[i]=score
    return top
  }
  function safe(a,b){
    const gap=length(a,b)
    if(!gap)return true
    const n=Math.ceil(gap/.286)
    for(let j=1;j<n;j++){
      const x=a.x+(b.x-a.x)*j/n,z=a.z+(b.z-a.z)*j/n
      const c=grid[key(Math.round(x),Math.round(z))]
      if(!c||c>29&&gap>4.5||outside({x,z},riding?.462:.305)||fleet.walkObstacle({x,z}))return false
    }
    return true
  }
  function trim(){
    const points=[coord(goal)]
    for(let i=goal;i!==root;){
     i-=around[prev[i]&7]
     points.push(coord(i))
    }
    points.reverse()
    // Keep compact corners and skip as much of a straight as possible.
    // The exact collision test is stricter than centre-to-centre cell rays.
    const route=[]
    let i=0,head=start
    if(!fleet.barrier(end,riding?.38:.234)&&clearRay(points.at(-1),end,fleet.barrier,riding?.318:.223))points.push(end)
    while(i<points.length){
      let j=i
      while(j+1<points.length&&j<i+69){
        const k=Math.min(points.length-1,j+(j-i<4?1:5))
        const d=length(head,points[k])
        if(d>5.2&&k>i&&length(points[i+Math.floor((k-i)*.5)],{
          x:(points[k].x+head.x)*.5,z:(points[k].z+head.z)*.5
        })>Math.min(1.7,.194*d))break
        if(!safe(head,points[k]))break
        j=k
      }
      if(j===i&&route.length&&length(head,points[i])<.56&&i!==points.length-1){i++;continue}
      head=points[j]
      route.push(head)
      i=j+1
    }
    return route
  }
  push(root,0);cost[root]=0;seen[root]=stamp;prev[root]=0
  let visited=0
  while(len&&len+10<open.length&&visited++<360000){
    const k=pop()
    if(k===goal)return trim()
    if(prev[k]<0&&k!==root)continue
    const ei=k%w
    for(let l=0;l<8;l++){
      const d=around[l],i=k+d
      if(!grid[i]||Math.abs(i%w-ei)>1||i===root||seen[i]===stamp&&prev[i]<0)continue
      if(l>3&&(!grid[k+Math.sign(d)*w]||!grid[k+Math.sign(d-w*Math.sign(d))]))continue
      const c=cost[k]+(l>3?14:10)*grid[i]
      if(seen[i]===stamp&&cost[i]<=c)continue
      prev[i]=l;cost[i]=c;seen[i]=stamp
      const dx=Math.abs(gx-i%w),dz=Math.abs(gz-Math.floor(i/w))
      push(i,c+heuristic(dx,dz)*123)
    }
    // Negative values mark closed nodes. The predecessor direction remains recoverable.
    prev[k]-=8
  }
  return []
}
