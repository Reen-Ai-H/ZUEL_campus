import * as T from 'three'
import {wire,stations,heading,medals,duration,span} from './zipline.js'
import {deck} from './survey.ts'
const smooth=T.MathUtils.smoothstep, mix=T.MathUtils.lerp
const sin=Math.sin(heading),cos=Math.cos(heading)
const temp=new T.Vector3()
export function skyway(scene,structures,site,{box,group,bake,pole,mesh,orb,sign}){
 const iron=0x254145,steel=0xadb6b0,safety=0xf1aa2e
 const [west,east]=stations.map(({x,z})=>site(z-5.5,x+69,480))
 const ready=Promise.all([structures.install(west,'/station_west.glb'),structures.install(east,'/station_east.glb')])
 const names=['文泰站','文波站']
 for(const [k,g] of [west,east].entries()){
  for(const s of [-1,1]){
    const title=sign(g,0,2.521,s*1.468,3.38,.526,names[k]+'   /   '+(k?'到站出口':'观景滑索'),'#163735','#ffe8b6')
    title.rotation.y=s>0?0:Math.PI
    const text=sign(g,s*1.711,1.81,0,1.61,.64,names[k], '#144d48','#faf1d1',k?'02    /    WENBO':'01    /    WENTAI')
    text.rotation.y=s*Math.PI/2
    const arrow=sign(g,s*1.493,4.29,0,1.94,.87,k?'文波楼':'到文波楼','#e19a39','#152934',k?'EAST   CAMPUS':'AERIAL   EXPRESS')
    arrow.rotation.y=s*Math.PI/2
   }
 }
 const wireGroup=group(scene)
 for(let j=0;j<72;j++){
  const q=wire(j/72),r=wire((j+1)/72)
  pole(wireGroup,[q.x,q.y,q.z],[r.x,r.y,r.z],.028,iron)
  pole(wireGroup,[q.x,q.y+.29,q.z],[r.x,r.y+.29,r.z],.019,steel)
 }
 bake(wireGroup)
 const carriage=stations.map(({x,z})=>{
   const platform=group(scene,x,.127,z)
   box(platform,0,-.12,0,2.18,.24,2.4,0x334037)
   box(platform,0,-.03,0,2.2,.052,2.4,steel)
   for(let j=-6;j<=6;j++)box(platform,0,.007,j*.17,2.06,.012,.027,iron)
   for(const k of [-1,1]){
    box(platform,k*1.04,.191,0,.106,.378,2.18,safety)
    for(const j of [-1,0,1])pole(platform,[k*1.04,.11,j*1.1],[k*1.04,1.156,j*1.1],.039,iron)
    for(const h of [.596,1.14])pole(platform,[k*1.043,h,-1.06],[k*1.043,h,1.06],.041,h<1?steel:safety)
   }
   bake(platform)
   return platform
 })
 const glide=group(scene),rig=group(glide),bar=group(rig)
 glide.visible=false
 for(let k of [-1,1]){
   box(bar,k*.085,.041,0,.05,.279,.427,iron)
   for(const s of [-1,1])pole(bar,[-.143,.052,s*.125],[.143,.052,s*.125],.047,steel)
   pole(bar,[k*.055,-.056,-.054],[k*.381,-.873,.204],.019,iron)
   pole(bar,[k*.374,-.83,.186],[k*.247,-1.657,-.075],.023,safety)
   pole(bar,[k*.247,-1.65,-.075],[k*.207,-1.367,-.274],.017,iron)
   box(bar,k*.296,-1.106,-.255,.046,.685,.069,0xd46628).rotation.x=-.17
   pole(bar,[k*.437,-.828,.191],[k*.335,-.828,.191],.05,safety)
   box(bar,k*.343,-1.282,-.237,.074,.087,.08,steel)
 }
 pole(bar,[-.476,-.828,.191],[.476,-.828,.191],.043,0x233134)
 box(bar,0,-1.63,-.032,.557,.091,.464,0x19262a)
 box(bar,0,-1.391,-.268,.523,.473,.068,0x984219)
 bake(bar)
 const coin=group(scene)
 const gold=new T.MeshStandardMaterial({color:0xffad29,metalness:.52,roughness:.239,emissive:0xff880f,emissiveIntensity:.65})
 const gem=new T.MeshStandardMaterial({color:0xffe295,metalness:.46,roughness:.303,emissive:0xffc03b,emissiveIntensity:1.96})
 const disc=new T.CylinderGeometry(.39,.39,.1,40)
 const ring=new T.TorusGeometry(.389,.046,8,32)
 mesh(coin,disc,0,0,0,gold).rotation.x=Math.PI/2
 mesh(coin,ring,0,0,0,gem)
 const star=new T.Shape()
 for(let j=0;j<=8;j++){
  const a=j*Math.PI/4,w=j%2?.09:.242
  star[j?'lineTo':'moveTo'](w*Math.sin(a),w*Math.cos(a))
 }
 mesh(coin,new T.ExtrudeGeometry(star,{bevelSize:.012,bevelThickness:.014,bevelSegments:1,depth:.12}),0,0,-.06,gem)
 coin.removeFromParent()
 const tokens=medals.map(({f,side})=>{
   const q=wire(f),g=coin.clone()
   g.position.set(q.x+side*1.162*cos,q.y-(side?.99:1.23),q.z-side*1.162*sin)
   glide.add(g)
   return g
 })
 const sparkle=Array.from({length:32},(_,i)=>{
    const s=orb(glide,0,0,0,.042,i%4?0xffcf49:0xfff9d9,true)
    s.visible=false
    return s
 })
 let tick=0,open=false
 function reset(){
   for(const o of carriage)o.position.y=.127
   glide.visible=false
   open=false;tick=0
 }
 function rider(hero,t,hook,lean,f,grip){
    const actor=hero.body,pivot=actor.children[0],bank=lean*.912
    rig.position.copy(hook)
    rig.rotation.set(0,heading,bank,'YXZ')
    const k=2.12
    actor.position.set(hook.x+Math.sin(bank)*k*cos,hook.y-k*Math.cos(bank),hook.z-Math.sin(bank)*k*sin)
    actor.rotation.copy(rig.rotation)
    hero.pose(t)
    pivot.rotation.x=-.168*grip
    for(const j of [2,4]){
      const arm=pivot.children[j],leg=pivot.children[j+1]
      arm.rotation.z=(j===2?-.074:.074)*grip
      arm.rotation.x=mix(arm.rotation.x,-2.659,grip)
      leg.rotation.x=grip*(-.29+.17*Math.sin(t*4+j*2))
    }
    bar.visible=grip>.12
    const scale=.1+grip*.9
    bar.scale.setScalar(scale)
    for(let i=0;i<medals.length;i++){
     const {f:at}=medals[i],g=tokens[i]
     g.visible=f<at&&at-f<.131
     if(!g.visible)continue
     g.rotation.set(.041*Math.sin(t*3.7),Math.PI+heading+.811*Math.sin(t*3.96+i*.7),.04)
     g.scale.setScalar(.81+.214*Math.sin(4.21*t+i))
    }
 }
 function render(s,hero,cam,land){
   const {f,up,down,lean,t,walk,last,p}=s
   glide.visible=true
   const active=s.stage==='ride'
   const grip=smooth(t,duration.rise-.63,duration.rise)*smooth(1-down,0,.34)
   carriage[0].position.y=mix(.127,41.88,up)
   carriage[1].position.y=mix(23.88,.127,down)
   const pivot=hero.body.children[0]
   const q=new T.Vector3(p.x,p.y+2.12,p.z)
   rider(hero,t,q,lean,f,grip)
   if(walk>0){
    hero.body.position.lerp(temp.set(land.x,deck(land),land.z),walk)
    hero.body.rotation.y=land.sign<0?Math.PI:0
    hero.pose(t,walk<.99?1:0);pivot.rotation.x=0
   }
   for(const [i,o]of sparkle.entries()){
     const age=last?(t-last.time)/.32:1,a=i*2.41
     o.visible=!!last?.caught&&age<1&&age>=0
     if(!o.visible)continue
     const r=(.17+1.35*age)*(.67+(i%4)*.11)
     o.position.set(q.x+last.side*1.12+r*Math.cos(a),q.y-1.13+r*Math.sin(a)-.47*age*age,q.z-.07-age*(i%6)*.42)
     o.scale.setScalar(1.44-age*1.2)
   }
   const high=smooth(t,0,3.64)
   const sailing=smooth(f,0,.066)*smooth(1-f,0,.07)
   const swing=Math.sin(f*Math.PI*2.8)
   const away=1-smooth(down,.52,1)
   const forward=.53+high*3.34+sailing*5.4
   const zBack=5.51+sailing*.96+Math.sin(high*Math.PI)*4.34
   // Keep the two rails out of the centre while crossing both lift frames.
   const side=swing*1.07*sailing+1.16*sailing+lean*.271+(.46+Math.sin(up*Math.PI)*4.38)*(1-sailing)*away
   const elevation=(1.78+3.42*sailing+2.61*Math.sin(up*Math.PI))*(1-walk)
   cam.fov=60+sailing*7.4
   cam.position.set(p.x-zBack*sin+side*cos,p.y+elevation+1.14*walk,p.z-zBack*cos-side*sin)
   const lookY=p.y+1.17-2.72*sailing
   if(down>0||walk>0){
     const rotate=Math.PI*smooth(1-f+down,.01,.94)*.83
     cam.position.set(p.x+Math.sin(rotate)*7.1,p.y+2.12,p.z-6.024*Math.cos(rotate)+walk*2.3)
   }
   cam.lookAt(hero.body.position.x*.17+p.x*.83+sin*forward,lookY,p.z+cos*forward+walk)
   if(active&&open===false)open=true
   tick=t
 }
 function fly(hero,f,t){
   glide.visible=true
   const p=wire(f)
   rider(hero,t,new T.Vector3(p.x,p.y,p.z),0,f,1)
 }
 return {glide,ready,render,reset,fly,get t(){return tick}}
}
