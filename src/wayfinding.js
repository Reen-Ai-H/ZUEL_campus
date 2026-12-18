import * as T from 'three'
import {stations} from './shuttleRoute.js'
import {homeRoad,westApproach,southbound,lakeRoad,join,returnEast} from './routes.js'
import {length,counter} from './layout.ts'
import {at,deck} from './survey.ts'
import {angleDiff} from './mobility.ts'

const bearing=(a,b)=>Math.atan2(a.x-b.x,a.z-b.z)
import {local,ownerDoor,directory,distanceLine,streetPath} from './destinations.js'
export {ownerDoor}
export const localOf=(s,p)=>({x:(p.x-s.x)*Math.cos(s.r)-(p.z-s.z)*Math.sin(s.r),z:(p.x-s.x)*Math.sin(s.r)+(p.z-s.z)*Math.cos(s.r)})
export function targets(g,plots,labels){
 const p=g.player,all=[],view=g.yaw,f=g.fleet
 const push=(id,ref,text,range,height,priority=0,target=ref)=>{
  const d=length(p,target)
  if(d>range)return
  const delta=angleDiff(bearing(p,ref),view)
  const score=d+Math.abs(delta)*.58+priority
  all.push({id,ref,text,score,height,key:id+(ref.key??ref.id??ref.x),delta})
 }
 for(const cat of f.cats)push('cats',cat,cat===f.cats[0]||cat===f.cats[1]?'摸摸'+cat.node.userData.fur:'和猫打招呼',2.8,.97,(cat.node.userData.petUntil||0)+6000>performance.now()&&cat.node.userData.petUntil?3:-.48)
 for(const b of f.near(p,3.05)){
   const reason=f.accessible(p,b)
   push(b.red?'red':'green',b,(reason?'靠近':'骑上')+(b.red?'免费小红':'小青')+'  '+b.id,3.05,1.34,reason?4:b===f.parked&&length(b,p)<1.47?-1.39:0)
 }
 for(const s of plots()) {
   if(length(s,p)>5)continue
   const l=localOf(s,p)
   const name=s.title||labels.find(a=>a.id===s.id)?.name||'西苑摊位'
   if(s.key!=='shop'&&l.z<-.75)push('stall',s,'开张 · '+name,2.65,2.3,-.4,ownerDoor(s))
   if(s.key==='shop'&&l.x>.75&&l.x<2&&p.z< -7.3&&p.z> -12.8)push('order',s,'点单 · 新疆手抓饭',1,1.3,0,p)
   else if(l.z>.82)push('order',s,'点单 · '+name,2.24,2,0,counter(s))
 }
 for(const station of stations){
   const {entry,id}=station
   const waiting=g.extra.shuttle.docked===station
   push('shuttle',{...entry,id,station},waiting?'乘车 · 去'+stations[1-id].title:'查看班车 · '+station.title,3.27,1.84,-.52)
 }
 for(const [id,e,n,range,text,h] of [
  ['shop',-8.675,15.23,2.865,'推门 · 真茶屋',1.71],
  ['pool',10.95,6.18,3.15,'上二楼 · 电竞峰 / 台球',1.46],
  ['dance',-576,112,9.2,'南湖开唱 · 上台跳舞',2.35],
  ['zip',-21,-34,5.52,'滑索直达文波楼',2.57],
  ['race',-16,-35.28,4.4,'报名 · 小青环校赛',2.57]
 ])if(id!=='shop'||Math.abs(p.x+53.77)<1.386)push(id,at(e,n),text,range,h,id==='dance'?-1.9:0)
 return all.sort((a,b)=>a.score-b.score)
}
export function guide(g,plots,root){
 root.insertAdjacentHTML('beforeend','<button id="compass" title="点击切换目的地"><i>➤</i><span></span></button><div id="pin" hidden>◆</div><button id="cycle" hidden><span>Q</span> 换一个</button>')
 const compass=root.querySelector('#compass'),pin=root.querySelector('#pin'),cycle=root.querySelector('#cycle')
 const v=new T.Vector3()
 const goals=['车棚','西苑','停车处','南湖','环校赛','滑索','自由']
 let goal='车棚',legs=[],last='',route=[],idx=0,current,custom,marker=null
 let anchor,entry,detour=false,builtAt=0,guided=false,fallback=false
 const list=()=>directory(g.fleet,plots(),marker,custom)
 function mark(p){
  if(g.fleet.barrier(p,.29))return false
  marker=p
  choose('标记')
  return true
 }
 function choose(name,stand){
  goal=name;last='';custom=stand;detour=false;guided=false;entry=undefined;route=[]
 }
 compass.onclick=()=>{
   let n=(goals.indexOf(goal)+1)%goals.length
   if(goals[n]==='停车处'&&!g.fleet.parked)n++
   choose(goals[n])
 }
 function nav(p,yaw,enabled,riding,focus,total,raceTarget=null){
  pin.hidden=true;cycle.hidden=total<2
  if(focus) {
   const r=focus.ref
   v.set(r.x,focus.height+deck(r),r.z).project(g.camera)
   if(v.z<1&&v.z>0&&Math.abs(v.x)<.98&&Math.abs(v.y)<.94){
    pin.hidden=false
    pin.style.left=(v.x*.5+.5)*100+'%'
    pin.style.top=(.5-v.y*.5)*100+'%'
   }
  }
  compass.hidden=!enabled
  if(!enabled)return
  const s=custom||plots().find(b=>b.id==='lengmian')||plots().find(b=>b.key!=='shop')
  const d=goal==='西苑'&&s?ownerDoor(s):goal==='停车处'?g.fleet.parked:(entry||=list().find(v=>v.key===goal))?.where
  if(!raceTarget&&!d) {
   compass.querySelector('span').textContent='自由漫游'
   compass.querySelector('i').hidden=true
   compass.removeAttribute('aria-label')
   route=[];return
  }
  const key=goal+(s?.key||'')+d?.x+'/'+d?.z+'/'+riding
  if(!raceTarget&&last===key&&legs.length&&performance.now()-builtAt>1400){
   const prev=idx?legs[idx-1]:anchor
   if(distanceLine(p,prev,legs[idx])>(riding?14:9)){
     last=''
     detour=true
   }
  }
  if(!raceTarget&&key!==last){
   last=key;idx=0
   builtAt=performance.now()
   anchor={x:p.x,z:p.z}
   legs=[]
   guided=detour||!goals.includes(goal)||goal==='停车处'&&length(p,d)>6||goal==='西苑'&&s&&Math.abs(s.x)>28
   fallback=false
   if(!guided){
   const add=a=>legs.push(...a.map(q=>at(...q)))
   if(goal==='西苑'&&p.x< -75&&d.x> -40){
     if(p.z< -190){
      legs.push(...join(lakeRoad.slice().reverse(),p))
      add(southbound.slice().reverse())
     }else if(p.z>35){
      legs.push(...join(returnEast,p))
      add(westApproach.slice(2))
     }else {
       // Get both wheels clear of the cats and adjacent bikes before turning.
       if(riding&&Math.abs(p.x+123)<4.35&&Math.abs(p.z+19.5)<1.6)
          legs.push({x:p.x,z:-15.91,straight:true})
       legs.push(...join(westApproach,p))
     }
   }
   if(goal==='南湖'){
    if(p.z>35)legs.push(...join(returnEast,p))
    if(p.z> -190){
     if(p.x> -76&&Math.abs(p.z)<26)legs.push(...join(southbound,p))
     else if(p.z>-50)add([[-17,-25],[-21,-15.5]])
     legs.push(...join(lakeRoad,p))
    }else legs.push(...join(lakeRoad,p))
   }
   if(['车棚','滑索','环校赛'].includes(goal)){
     if(p.z<-190)legs.push(...join(homeRoad.slice(0,goal==='车棚'?-1:-3),p))
     else if(p.z>47){
      legs.push(...join(returnEast,p))
      add([[-10,-40],[-14,-43]])
     }else if(p.x>-78&&Math.abs(p.z)<25){
      legs.push(...join(southbound.slice(0,-1),p))
      add([[-10.6,-22],[-10.78,-35]])
      if(goal==='车棚')add([[-10.78,-44.6],[-16.72,-51.57]])
     }
   }
   // The last metres are on foot, through the gap beside the cart.
   if(s&&goal==='西苑'&&!custom&&Math.abs(s.x)<28){
    const side=s.x<0?-2.57:2.57
    legs.push(local(s,side,3.3),local(s,side,-1.92))
   }
   if(!legs.length&&length(p,d)>39)guided=true
   else if(!legs.length||length(legs.at(-1),d)>.1)legs.push(d)
   }
   if(guided){
     legs=streetPath(goal,p,d,g.fleet,plots(),riding)
     if(!legs.length){legs=[d];fallback=true}
   }
   route=legs
  }
  if(!raceTarget) {
   let best=idx,dist=length(legs[idx],p)
   for(let i=idx+1;i<legs.length;i++){
    const gap=length(p,legs[i])
    if(gap<dist&&gap<(guided?1:6)){best=i;dist=gap}
   }
   idx=best
   while(idx<legs.length-1&&length(p,legs[idx])<(legs[idx].straight?(guided?.38:.87):guided?(riding?1.88:.74):riding&&idx<legs.length-3?3.25:1.3))idx++
   current=legs[idx]
   route=legs.slice(idx)
  }
  const aim=raceTarget||current,metres=length(p,aim)
  const turn=angleDiff(yaw,bearing(p,aim))
  compass.querySelector('i').hidden=false
  compass.querySelector('i').style.transform='rotate('+(turn-Math.PI/2)+'rad)'
  const name=raceTarget?'赛道':goal==='西苑'?(idx>=legs.length-2?(riding?'停车 · 绕到摊后':'摊车后方'):'西苑小吃街'):goal==='南湖'?'南湖草地':goal==='停车处'?'我的车 '+g.fleet.parked?.id:goal==='手抓饭'&&riding?'下车 · 手抓饭':entry?.title||goal
  const left=raceTarget?null:route.reduce((n,q,i)=>i?n+length(q,route[i-1]):n,metres)
  const text=name+(left==null?'':fallback?' · 直线 '+Math.ceil(left)+' m':left<1.6?' · 到了':'　'+Math.ceil(left)+' m')
  if(compass.lastChild.textContent!==text)compass.lastChild.textContent=text
  compass.setAttribute('aria-label',text+'，向'+(turn>0?'右':'左')+' '+Math.round(Math.abs(turn)*180/Math.PI)+' 度，当前路段 '+metres.toFixed(1)+' 米')
 }
 return {choose,nav,cycle,mark,list,fleet:g.fleet,plots,get goal(){return goal},get route(){return route}}
}
