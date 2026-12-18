// Table-space X,Z in metres. The table is longer than tournament scale
// to suit the stylized players and to make a shot legible on a small screen.
const clamp=(x,a,b)=>Math.max(a,Math.min(x,b))
export const table={x:1.605,z:.812,r:.044,cup:.089,bed:.857}
const {x:X,z:Z,r:R,cup}=table
export const holes=[-X,0,X].flatMap(x=>[-Z,Z].map(z=>({x,z})))
export const presets=[
 [[-.95,-.429],[.654,.347],[-.316,-.55],[-.5,.476]],
 [[-.89,0],[.528,0],[.614,-.05],[.614,.05],[.7,-.103],[.7,0],[.7,.103]]
]
const respots=[[-.95,.172],[-.86,-.26],[-.92,.43],[-.56,-.35],[-1.13,.55],[.03,.04]]
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
const circle=(x,z,vx=0,vz=0,id=0)=>({x,z,vx,vz,id,active:true,spinX:0,spinZ:0,sink:0})
export function billiards(side=0,fx=()=>{}){
 const {max,limit}=side?{max:6,limit:13}:{max:3,limit:8}
 const balls=presets[side].map(([x,z],i)=>circle(x,z,0,0,i))
 const cue=balls[0]
 const s={side,max,limit,shots:0,potted:0,fouls:0,aim:0,power:.61,rolling:false,over:false,latest:'',age:0,lastHit:-2,stroke:0}
 function strike(){
  if(s.over||s.rolling||s.stroke>0)return false
  s.stroke=.176
  s.latest=''
  s.shots++
  return true
 }
 function pocket(b){
    let best=Infinity,target
    for(const h of holes){
     const gap=dist(b,h)
     if(gap<best){best=gap;target=h}
    }
    if(best>cup*1.18)return false
    b.sink=.45
    b.active=false
    b.vx=b.vz=0
    b.x=target.x;b.z=target.z
    if(!b.id){s.fouls++;s.latest='白球落袋 · 重新摆球'}
    else{s.potted++;s.latest=b.id+' 号球入袋'}
    fx('pocket',b.id)
    return true
 }
 function advance(b,h){
   const v=Math.hypot(b.vx,b.vz),l=Math.max(0,v-(.456+v*.061)*h)
   if(v<=.006){b.vx=b.vz=0;return}
   b.x+=b.vx*h;b.z+=b.vz*h
   b.spinX+=b.vz*h/R;b.spinZ-=b.vx*h/R
   b.vx*=l/v;b.vz*=l/v
   if(Math.abs(b.z)>=Z-cup*1.2&&pocket(b))return
   if(Math.abs(b.x)>X-R&&Math.sign(b.vx)===Math.sign(b.x)){
      b.x=Math.sign(b.x)*(X-R)
      b.vx*=-.814
      b.vz*=.91
      if(v>.32)fx('rail',v)
   }
   if(Math.abs(b.z)>Z-R&&Math.sign(b.vz)===Math.sign(b.z)){
      b.z=Math.sign(b.z)*(Z-R)
      b.vz*=-.814
      b.vx*=.91
      if(v>.32)fx('rail',v)
   }
 }
 function separate(a,b){
    const dx=b.x-a.x,dz=b.z-a.z,d=Math.hypot(dx,dz)
    if(d>=R*2)return
    const nx=d>0?dx/d:1,nz=d>0?dz/d:0
    const amount=(R*2-d)*.50001
    a.x-=nx*amount;a.z-=nz*amount
    b.x+=nx*amount;b.z+=nz*amount
    const impulse=((a.vx-b.vx)*nx+(a.vz-b.vz)*nz)*.978
    if(impulse<=0)return
    a.vx-=impulse*nx;a.vz-=impulse*nz
    b.vx+=impulse*nx;b.vz+=impulse*nz
    if(impulse>.11&&s.age-s.lastHit>.028){fx('strike',impulse);s.lastHit=s.age}
 }
 function step(dt){
   const n=Math.max(1,Math.ceil(dt*360)),h=dt/n
   for(let k=0;k<n;k++){
    s.age+=h
    if(s.stroke>0){
      s.stroke=Math.max(0,s.stroke-h)
      if(!s.stroke){
        const speed=.478+s.power*3.317
        cue.vx=speed*Math.cos(s.aim);cue.vz=speed*Math.sin(s.aim)
        s.rolling=true;fx('strike',speed)
      }
    }
    if(!s.rolling)continue
    for(const a of balls)if(a.active)advance(a,h);else a.sink=Math.max(0,a.sink-h)
    for(let i=0;i<balls.length;i++)for(let j=i+1;j<balls.length;j++){
     const a=balls[i],b=balls[j]
     if(a.active&&b.active)separate(a,b)
    }
    if(balls.some(a=>a.active?(a.vx!==0||a.vz!==0):a.sink>0))continue
    if(!cue.active){
      const [x,z]=respots.find(([x,z])=>!balls.some(b=>b.active&&dist(b,{x,z})<R*2.1))||[-.44,.04]
      Object.assign(cue,circle(x,z))
    }
    s.rolling=false
    if(!s.latest)s.latest='没进 · 试试换个角度'
    s.over=s.potted===max||s.shots===limit
   }
 }
 function guide(){
   const dx=Math.cos(s.aim),dz=Math.sin(s.aim)
   const endX=Math.abs(dx)<1e-6?Infinity:(Math.sign(dx)*(X-R)-cue.x)/dx
   const endZ=Math.abs(dz)<1e-6?Infinity:(Math.sign(dz)*(Z-R)-cue.z)/dz
   let reach=Math.min(endX,endZ),hit=null
   for(const b of balls){
    if(!b.id||!b.active)continue
    const x=b.x-cue.x,z=b.z-cue.z,along=x*dx+z*dz,side=x*dz-z*dx
    if(along<=0||Math.abs(side)>2*R)continue
    const d=along-Math.sqrt(4*R*R-side*side)
    if(d<reach){reach=d;hit=b}
   }
   const x=cue.x+dx*reach,z=cue.z+dz*reach
   return {x,z,hit,reach,dx,dz,object:hit?{x:hit.x+(hit.x-x)*.48/(2*R),z:hit.z+(hit.z-z)*.48/(2*R)}:null}
 }
 function adjust(yaw,power){
   if(s.rolling||s.stroke||s.over)return
   s.aim=Math.atan2(Math.sin(yaw),Math.cos(yaw));s.power=clamp(power,.05,1)
 }
 return {s,balls,cue,strike,step,guide,adjust}
}
