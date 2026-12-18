import * as T from 'three'
import {worktop} from './worktop.js'
import {service} from './service.js'
import {person} from './people'
import {catalog} from './carts'
import './counter.css'

export function counterScene({g,orders,data,save,audio,stall,shop,act,isPaused}){
 const el=id=>document.getElementById(id)
 const primary=shop?'tea':stall.id
 const root=new T.Group()
 root.name='手作 · '+primary
 g.scene.add(root)
 if(shop){
  root.position.copy(g.extra.rooms[1].position);root.position.z-=2.11
  g.extra.rooms[1].userData.middle.visible=false
  // Reserve the middle of the tea counter. The shop interior remains in view.
  root.rotation.y=Math.PI
 }else{
  root.position.set(stall.x,0,stall.z)
  root.rotation.y=stall.r+Math.PI
 }
 root.updateMatrixWorld()
 const local=w=>w.applyMatrix4(root.matrixWorld)
 const screen=(v)=>local(v.clone()).project(g.camera)
 const cam=g.camera,orderKey=shop?'':stall.key
 const clerk=shop?g.extra.guests.find(o=>o.g.body.parent===g.extra.rooms[1]&&o.work):null
 if(clerk)clerk.g.body.visible=false
 const stand=g.scene.children.find(o=>o.userData.plot===orderKey)
 if(stand)stand.visible=false
 orders.manual=orderKey
 orders.jobs.delete(orderKey)
 let tip='',until=0
 const notify=message=>{tip=message;until=performance.now()+2500}
 const shift=service({id:primary,data,orders,save,notify,fx:id=>{
   if(id==='turn'&&primary==='tea')audio.fx('tea')
   else if(id==='drop'&&primary==='tea')audio.fx('pour')
   else audio.fx(id)
 }})
 const {r,state,bill}=shift
 const theme=shop?'#29605b':stall.color||catalog.find(c=>c.id===primary)?.color||'#8a3530'
 const top=worktop({...r,price:r.price+data.level},root,theme,stall)
 if(top.griddle)g.lightMarket?.(root)
 const lamp=new T.PointLight(top.griddle?0xffefd6:0xffe5b7,top.griddle?1.592:2.48,3.7,1.85)
 lamp.position.set(top.griddle?-.477:-.18,2.13,top.griddle?-.477:-.54)
 root.add(lamp)
 const detach=g.lamps.track(lamp)
 const customers=Array.from({length:6},(_,i)=>{
  const avatar=person(19+(i+data.sales)%9)
  const {body}=avatar
  root.add(body);body.visible=false
  return {...avatar,key:null,target:0}
 })
 g.pads.track(root)
 const occupants=customers.map(()=>new T.Vector3())
 if(!shop)g.flow.line=occupants
 const overlay=document.createElement('div')
 overlay.id='cook'
 const labels={base:r.base,pair:r.pair,spice:r.spice,herb:r.herb,pan:r.vessel,tool:r.tool,pack:r.pack}
 const btn=(code,label)=>'<button class="hotspot" data-cook="'+code+'">'+label+'</button>'
 overlay.innerHTML='<div id="cookTools">'+Object.entries(labels).map(([k,v])=>btn(k,v)).join('')+btn('serve','递给同学')+'</div><div id="speech" role="status"></div><div id="cookFoot"><button data-cook="reset">重做</button><div><b id="hint"></b><div id="heat"><i></i></div><small id="ingredients"></small></div><button data-cook="lean">近看</button><button data-cook="center">回正</button></div><span id="cookTip" hidden></span>'
 act.prepend(overlay)
 act.classList.add('cooking')
 for(const id of ['gauge','controls'])el(id).hidden=true
 act.querySelector('.leave').textContent='收摊　Esc'
 act.querySelector('header strong').textContent=shop?'真茶屋':stall.title||r.dish
 const speech=el('speech'),heat=el('heat'),tipBox=el('cookTip'),hint=el('hint')
 const hot=Object.fromEntries([...overlay.querySelectorAll('button')].map(b=>[b.dataset.cook,b]))
 const point=new T.Vector3(),ray=new T.Raycaster(),pointer=new T.Vector2(),plane=new T.Plane(new T.Vector3(0,1,0),-root.position.y-1.25)
 let lean=0,zoom=0,yaw=0,tilt=0,moved=null,head=null,hover='',prior='',handoff=0,last=0,mouse={x:innerWidth*.5,y:innerHeight*.65}
 function cast(x,y){
  pointer.set(x/innerWidth*2-1,1-y/innerHeight*2)
  ray.setFromCamera(pointer,cam)
  const pool=[...top.objects]
  if(head?.body.visible)pool.push(head.body)
  const first=ray.intersectObjects(pool,true).find(hit=>{
    for(let o=hit.object;o&&o!==root;o=o.parent)if(!o.visible)return false
    return true
  })
  let o=first?.object
  while(o&&o!==root){if(o.userData.action)return o.userData.action;o=o.parent}
  return ''
 }
 function press(code){
  if(isPaused()||state.closed)return
  if(code==='lean'){lean=1-lean;yaw=tilt=0;return}
  if(code==='center'){yaw=tilt=lean=0;return}
  if(code==='pack'&&!top.griddle)lean=0
  if(top.griddle&&state.food?.packed&&!top.canPass&&code==='serve')return
  if(!code)return
  until=0
  shift.act(code)
 }
 overlay.oncontextmenu=e=>e.preventDefault()
 overlay.onpointerdown=e=>{
  if(isPaused()||e.target.closest('button')||!e.isPrimary||e.button!==0)return
  overlay.setPointerCapture(e.pointerId)
  moved={id:e.pointerId,x:e.clientX,y:e.clientY,yaw,tilt}
 }
 overlay.onpointermove=e=>{
  if(isPaused()||moved&&moved.id!==e.pointerId)return
  mouse={x:e.clientX,y:e.clientY}
  if(moved){
    yaw=T.MathUtils.clamp(moved.yaw-(e.clientX-moved.x)*.003,-.87,.87)
    tilt=T.MathUtils.clamp(moved.tilt+(e.clientY-moved.y)*.0024,-.36,.45)
  }else{
    hover=e.target.closest('button')?.dataset.cook||cast(e.clientX,e.clientY)
    overlay.style.cursor=hover?'pointer':'grab'
  }
 }
 overlay.onpointerup=e=>{
  if(!moved||moved.id!==e.pointerId||isPaused())return
  if(Math.hypot(e.clientX-moved.x,e.clientY-moved.y)<6)press(cast(e.clientX,e.clientY))
  moved=null
 }
 overlay.onlostpointercapture=overlay.onpointercancel=e=>{if(moved?.id===e.pointerId)moved=null}
 overlay.onclick=e=>{const k=e.target.closest('button')?.dataset.cook;if(k)press(k)}
 overlay.onwheel=e=>{if(!isPaused())tilt=T.MathUtils.clamp(tilt+e.deltaY*.00084,-.36,.45)}
 let footerHeight=64
 const footerObserver=new ResizeObserver(([entry])=>{
   footerHeight=entry.borderBoxSize[0]?.blockSize||entry.target.offsetHeight
 })
 footerObserver.observe(el('cookFoot'))
 function follow(el,pos,visible=true){
  const v=screen(pos)
  const x=(v.x*.5+.5)*innerWidth,y=(.5-v.y*.5)*innerHeight
  const ok=v.z<1&&v.z>0&&x>6&&x<innerWidth-6&&y>2&&y<innerHeight-8&&visible
  el.hidden=!ok
  if(ok){
    // Keep the pointer on the tool and above the fixed receipt row after rotation.
    const compact=innerHeight<=590||innerWidth<=760
    const gap=compact?17:22
    const bound=innerHeight-footerHeight-gap-(compact?6:15)
    const horizontal=Math.min(innerWidth*.48,Math.max(31,el.textContent.length*(compact?6.3:7.3)+13))
    const u=T.MathUtils.clamp(x,horizontal,innerWidth-horizontal)
    const v=T.MathUtils.clamp(y,gap,Math.abs(u-innerWidth/2)<Math.max(190,innerWidth*.24)?bound:innerHeight-gap)
    el.style.transform='translate('+Math.round(u)+'px,'+Math.round(v)+'px) translate(-50%,-50%)'
  }
  return {x,y}
 }
 function queue(dt){
  const front=state.line[0]
  head=null
  for(const [i,c] of state.line.entries()){
   let actor=customers.find(a=>a.key===c.key)
   if(!actor){
     actor=customers.find(a=>a.key===null)
     if(!actor)continue
    actor.key=c.key;actor.hold();actor.took=false
    for(const j of [2,4]){
     const arm=actor.body.children[0].children[j]
     arm.rotation.y=0;arm.scale.setScalar(1)
    }
     actor.parcel?.removeFromParent()
     actor.parcel=null
     actor.body.visible=true
     actor.body.position.set(shop?2.6:4.1,0,shop?-3.86:-2.57)
     actor.body.userData.action='serve'
   }
   const p=actor.body.position
   const place=i+(state.handoff>.74?1:0)
   const x=place===0?0:.24+place*.945
   const reaching=top.griddle&&place===0&&state.food?.packed
   const z=reaching?-1.538:-(1.77+Math.min(place,3)*.5)
   const dx=x-p.x,dz=z-p.z,d=Math.hypot(dx,dz),walk=Math.min(1,dt*(shop?2.6:2.84)/(d||1))
   p.x+=dx*walk;p.z+=dz*walk
   actor.body.rotation.y=d<.32?-i*.33:Math.atan2(dx,dz)
   actor.pose(state.time+i,d>.08?1:0)
   if(c===front&&state.ready)head=actor
  }
  for(const actor of customers){
   if(!actor.key||state.line.some(c=>c.key===actor.key))continue
   const p=actor.body.position
   if(!actor.took){
    actor.took=true
    actor.paid=!!state.receipt?.sum&&state.receipt.key===actor.key
    actor.paidAt=state.time
    actor.leaveAt=state.time+(actor.paid?1.02:.28)
    actor.body.userData.action=''
    if(actor.paid){
       actor.parcel=top.parcel()
       actor.body.children[0].add(actor.parcel)
    }
   }
   const walking=state.time>actor.leaveAt
   if(walking){p.x-=dt*2.1;p.z-=dt*.59}
   const approach=T.MathUtils.smoothstep(state.time,actor.leaveAt-.16,actor.leaveAt+.26)
   actor.body.rotation.y=-1.85*approach
   actor.pose(state.time,+walking,false,walking?.09:.05)
   if(actor.paid){
     const pivot=actor.body.children[0],arm=pivot.children[2]
     const f=T.MathUtils.smoothstep(state.time-actor.paidAt,0,.46)
     arm.rotation.x=-2.24-.24*Math.sin(f*Math.PI)-.09*approach
     arm.rotation.z=.36*(1-approach)
     pivot.children[4].rotation.x=-2.23*(1-approach)
     pivot.children[4].rotation.z=-.35*(1-approach)
     const lift=.105*Math.sin(f*Math.PI)
     const drink=r.style==='tea'
     const x=(drink?-.331:-.054)*f-(drink?.017:.24)*approach
     const y=1.13+lift-(drink?.255:.19)*f-.056*approach
     if(drink){
       actor.parcel.scale.setScalar(1-f*.24)
       pivot.children[4].rotation.x=-1.82*(1-f)
       arm.rotation.z=.08
       arm.rotation.x=-2.24+.435*f
     }
     actor.parcel.position.set(x,y,top.griddle?.686-.31*f:1.45-1.074*f)
     actor.parcel.rotation.x=-.156*Math.sin(f*Math.PI)
     if(top.griddle){
       const pivot=actor.body.children[0],parcel=actor.parcel
       const px=-.184*approach
       const py=T.MathUtils.lerp(.932-pivot.position.y,.849,f)+.043*Math.sin(f*Math.PI)-.075*approach
       const pz=T.MathUtils.lerp(-1.084-p.z,.373,f)-.073*approach
       parcel.position.set(px,py,pz)
       parcel.rotation.x=-.043*Math.sin(f*Math.PI)
       const down=new T.Vector3(0,-1,0)
       for(const i of [2,4]){
         const joint=pivot.children[i],side=Math.sign(joint.position.x)
         const target=new T.Vector3(px+side*.148,py+.017,pz-.029)
         const span=target.sub(joint.position)
         joint.quaternion.setFromUnitVectors(down,span.clone().normalize())
         joint.scale.y=T.MathUtils.clamp(span.length()/.282,1,1.512)
       }
     }
     // At the counter the same parcel passes right over the ledge into both hands.
   }
   if(p.x< -4.7){actor.body.visible=false;actor.key=null;actor.parcel?.removeFromParent();actor.hold()}
  }
 }
 function draw(dt){
  shift.step(dt)
  const aspect=cam.aspect
  // On a phone the camera backs away instead of cropping out the ingredients.
  const extra=Math.max(0,1.27/Math.max(.41,aspect)-1)*1.03
  zoom=T.MathUtils.damp(zoom,lean,8,dt)
  hot.lean.textContent=lean?'抬头':'近看'
  hot.lean.hidden=innerWidth<650
  if(hot.lean.hidden)lean=0
  const tiltIn=top.griddle?zoom:0
  const swing=top.griddle?top.flip*zoom:0
  // Follow the spatula towards the open box only when the player chose the
  // close view. Keep the neutral view stationary through the whole handoff.
  const tray=top.griddle?zoom*(.524*T.MathUtils.smoothstep(top.progress,.969,1.446)+.476*T.MathUtils.smoothstep(top.progress,1.831,2.219)):0
  const eye=local(top.griddle?
   new T.Vector3(.012*zoom+.137*tray,1.637+extra*.321-.188*zoom+.085*swing+.073*tray,.691+extra*.816-.584*zoom+.119*swing+.087*tray):
   new T.Vector3(0,1.737+extra*.46+.075*zoom,1.144+extra-.325*zoom))
  g.player.copy(eye);g.player.y=root.position.y
  cam.position.copy(eye)
  cam.fov=aspect<1?74:top.griddle?61.7-26.9*zoom+4.4*swing+2.3*tray:65-zoom*8.5
  cam.rotation.set(top.griddle?-.398-.331*tiltIn+.139*swing-.056*tray-tilt:-.375-.27*zoom-tilt,root.rotation.y+yaw+.011*tiltIn-.148*tray,0,'YXZ')
  cam.updateProjectionMatrix()
  cam.updateMatrixWorld()
  g.hero.body.visible=false
  queue(dt)
  if(!shop)customers.forEach((c,i)=>{
   if(c.body.visible)local(occupants[i].copy(c.body.position))
   else occupants[i].set(1e5,0,1e5)
  })
  pointer.set(mouse.x/innerWidth*2-1,1-mouse.y/innerHeight*2)
  ray.setFromCamera(pointer,cam)
  if(ray.ray.intersectPlane(plane,point))root.worldToLocal(point)
  point.set(T.MathUtils.clamp(point.x,-.98,.98),1.236,T.MathUtils.clamp(point.z,-.79,.28))
  top.animate(state,point)
  if(top.returnToFace)lean=0
  const f=state.food,c=state.front
  const [recommended,message]=shift.next()
  for(const [code,anchor] of Object.entries(top.anchors)){
    const b=hot[code]
    const low=code==='tool'||code==='pack'
    const lift=Math.max(zoom,1-T.MathUtils.smoothstep(innerHeight,394,540))
    const pos=low&&lift>0?new T.Vector3(anchor.x,anchor.y+.083*lift,anchor.z-.136*lift):anchor
    if(top.griddle){
      const spots={base:[.086,.33],pair:[.086,.52],herb:[.914,.33],spice:[.914,.52],tool:[.086,.713],pack:[.914,.713],pan:[.5,.742]}
      const w=screen(pos),[u,v]=spots[code]
      const a=T.MathUtils.smoothstep(zoom,.012,.473)
      const ux=T.MathUtils.lerp(w.x*.5+.5,u,a),uy=T.MathUtils.lerp(.5-w.y*.5,v,a)
      const inset=innerWidth<620?.109:.072
      const xx=T.MathUtils.clamp(ux,inset,1-inset),yy=T.MathUtils.clamp(uy,.177,Math.abs(xx-.5)<.277?1-(footerHeight+42)/innerHeight:.945)
      b.hidden=(w.z>1||Math.abs(w.x)>1.64)&&a<.26&&Math.abs(yaw)>.181
      if(!b.hidden)b.style.transform='translate('+Math.round(innerWidth*xx)+'px,'+Math.round(innerHeight*yy)+'px) translate(-50%,-50%)'
    }else follow(b,pos)
    if(top.griddle&&f?.packed)b.hidden=true
    b.classList.toggle('glow',code===recommended||code===hover)
    b.classList.toggle('picked',code===state.held)
  }
  follow(hot.serve,top.griddle?new T.Vector3(.271,1.016,-.894):new T.Vector3(0,1.13,-1.58),!!f?.packed&&(!top.griddle||top.canPass))
  hot.serve.classList.toggle('glow',!!f?.packed)
  if(state.receipt&&state.receipt.key!==prior){prior=state.receipt.key;handoff=performance.now()+1840}
  const saying=state.receipt&&state.handoff>0?state.receipt.note+(state.receipt.sum?'　＋¥'+state.receipt.sum:''):c?.order||'同学正在走过来…'
  if(speech.textContent!==saying)speech.textContent=saying
  speech.classList.toggle('thanks',!!state.receipt&&state.handoff>0)
  speech.style.setProperty('--remaining',(c?Math.max(0,state.remaining/c.allowance)*100:100)+'%')
  const at=screen(new T.Vector3(0,1.86,-1.68))
  speech.style.left=T.MathUtils.clamp((at.x*.5+.5)*100,26,74)+'%'
  speech.style.top=Math.round(T.MathUtils.clamp((.5-at.y*.5)*innerHeight,innerHeight<560?53:89,innerHeight*.47))+'px'
  if(zoom>.52&&innerWidth>1030)speech.style.top='44px'
  tipBox.hidden=performance.now()>until
  tipBox.textContent=tip
  if(state.time-last<.068)return
  last=state.time
  hot.pan.textContent=f?.packed?r.vessel:state.held?'放入'+r[state.held]:f&&(!f.turned||r.second>0)&&r.hot&&(!f.on)?'开火':f?.on?'关火':r.vessel
  hot.reset.textContent=state.held?'放回':'重做'
  el('stat').textContent=bill.sales+' 份　净收入 ¥'+(bill.cash-bill.cost)+(c?'　'+Math.ceil(state.remaining)+'s':'')
  hint.textContent=top.griddle&&f?.packed&&!top.canPass?(top.progress<.505?'卷起面皮':top.progress<1.018?'切成小段':top.progress<2.91?'装盒中…':'放上取餐台'):message
  heat.hidden=!f||f.packed||!r.hot||f.turned&&!r.second
  if(!heat.hidden){
    const amount=(f.turned?f.second:f.first)/(f.turned?r.second:r.first||1)
    const cur=f.turned?f.second:f.first,base=f.turned?r.second:r.first
    const risk=base+(f.turned?7:8)+data.level
    const fraction=cur<base?amount*53:53+Math.min(1,(cur-base)/(risk-base))*46
    heat.firstChild.style.left=fraction+'%'
    heat.dataset.state=shift.charred(f)?'burnt':amount<1?'cooking':fraction>84?'hot':'ready'
    heat.title=({cooking:'还没熟',ready:'火候正好',hot:'快焦了，及时关火',burnt:'已焦'})[heat.dataset.state]
  }
  el('ingredients').textContent=f?[f.pair?r.pair:'',f.herb?r.herb:'',(r.sweet?['无糖','半糖','全糖']:['不辣','微辣','中辣'])[f.dose],f.turned?r.tool+' ✓':'',f.on?'加热中':''].filter(Boolean).join(' · '):'拖动看四周　·　点食材再点'+r.vessel
 }
 function destroy(){
   shift.close()
   if(stand)stand.visible=true
   if(clerk)clerk.g.body.visible=true
   if(shop)g.extra.rooms[1].userData.middle.visible=true
   g.flow.line=[]
   orders.manual=''
   act.classList.remove('cooking')
   overlay.remove()
   footerObserver.disconnect()
   detach()
   g.pads.drop(root)
   top.destroy()
 }
 return {draw,destroy,shift,hide(){overlay.hidden=true},get hot(){return state.food?.on&&r.hot}}
}
