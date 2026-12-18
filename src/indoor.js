import * as T from 'three'
import {billiards,table} from './billiards.js'
import {angleDiff} from './mobility.ts'

const clamp=T.MathUtils.clamp
const tableX=[-2.874,2.874]
export function visitRoom({g,shop,down,openKitchen,finish,toast,award,data,fx,act,leave,clear,setControls}){
 const room=g.extra.rooms[+shop],base=room.position,model=g.extra.club,hero=g.hero,cam=g.camera
 const el=name=>document.getElementById(name)
 const label=(id,v)=>{const b=el(id);if(b&&b.textContent!==v)b.textContent=v}
 let heading=0,tilt=0,x=0,z=3.73,onStairs=!shop,game=null,done=false,choice=0,focus='',moving=0,selected=0
 const ray=new T.Raycaster(),plane=new T.Plane(new T.Vector3(0,1,0),-(base.y+table.bed)),hit=new T.Vector3()
 room.visible=shop
 act.classList.add('inside')
 const target=g.player
 function walking(){
  act.classList.remove('atTable')
  act.querySelector('.leave').textContent=shop?'出门　Esc':'下楼　Esc'
  setControls([['A','A'],['W','W'],['S','S'],['D','D'],['F','F 互动']])
  cam.fov=71.5
  room.visible=true
  target.set(base.x+x,base.y,base.z+z)
  hero.body.rotation.set(0,heading+Math.PI,0)
  hero.body.visible=true
 }
 if(!onStairs)walking()
 else{
   label('stat','西苑街口　1F → 2F')
   label('gauge','正上楼…')
   setControls([])
 }
 function setup(i){
   clear()
   selected=i
   act.classList.add('atTable')
   act.querySelector('.leave').textContent='离桌　Esc'
   game=billiards(i,fx)
   const to=game.balls[1]
   game.adjust(Math.atan2(to.z-game.cue.z,to.x-game.cue.x),.568)
   setControls([['A','↶'],['D','↷'],['S','力度 −'],['W','力度 ＋'],['F','击球']])
   hero.body.visible=false
   done=false
   model.draw(game)
 }
 function locate(){
   if(z>4.29&&Math.abs(x)<1.57)return 'door'
   if(shop)return z<.06&&Math.abs(x)<4.226?'tea':z<1.71&&Math.abs(x)<1.8?'tea':''
   choice=+(x>0)
   const reach=Math.hypot(Math.max(0,Math.abs(tableX[choice]-x)-1.77),Math.max(0,Math.abs(z-.516)-.961))
   return reach<1.67?'pool':z< -1.62?'pc':''
 }
 function press(){
   if(onStairs)return
   if(game){if(!done)game.strike();return}
   focus=locate()
   if(focus==='door')return leave()
   if(focus==='pool')return setup(choice)
   if(focus==='tea'){clear();act.classList.remove('inside');openKitchen();return}
   if(focus==='pc')return toast('这一排还在打校赛 · 先和室友开一桌吧')
   toast(shop?'走到柜台前再按 F':'走近左桌练习，或到右桌挑战')
 }
 function look(dx,dy){
  if(onStairs||game)return
  heading-=dx*.005
  tilt=clamp(tilt+dy*.0021,-.45,.59)
 }
 function point(px,py){
   if(!game||done)return
   ray.setFromCamera(new T.Vector2(px/innerWidth*2-1,1-py/innerHeight*2),cam)
   if(!ray.ray.intersectPlane(plane,hit))return
   const dx=hit.x-base.x-tableX[selected]-game.cue.x
   const dz=hit.z-base.z-.516-game.cue.z
   if(Math.hypot(dx,dz)>.075)game.adjust(Math.atan2(dz,dx),game.s.power)
 }
 function power(d){if(game)game.adjust(game.s.aim,game.s.power-.0008*d)}
 function play(dt){
   const s=game.s
   hero.body.visible=false
   cam.position.set(base.x+tableX[selected],base.y+2.407,base.z+.516)
   cam.rotation.set(-Math.PI/2,0,0,'YXZ')
   const extra=cam.aspect<1.26?1.39:1.21
   cam.fov=T.MathUtils.radToDeg(2*Math.atan(Math.max(extra,2.075/cam.aspect)/(2.407-table.bed)))
   game.adjust(s.aim+dt*(down('D')-down('A'))*.593,s.power+dt*(down('W')-down('S'))*.515)
   game.step(dt)
   model.draw(game)
   label('stat',(selected?'六球挑战':'三球练习')+'　'+s.potted+' / '+s.max+'　杆数 '+s.shots+' / '+s.limit)
   const pct=Math.round(s.power*100)
   const status=s.rolling?'等待停球':s.stroke?'出杆':(s.latest?s.latest+'　':'')+'力度 '+pct+'%　·　点台面瞄准，F 击球'
   label('gauge',status)
   el('gauge').style.setProperty('--shot',pct+'%')
   if(s.over&&!done){
    done=true
    const id=selected?'club':'practice'
    const success=s.potted===s.max
    const score=success?(s.limit-s.shots+1)*10-s.fouls:0
    const best=score>data[id]
    const prize=best?(data[id]?2:selected?12:6):0
    if(best)data[id]=score
    if(prize)award(prize)
    finish(success?'清台！':'练到这里，歇一下吧','进球 '+s.potted+' / '+s.max+'　用了 '+s.shots+' 杆　白球落袋 '+s.fouls+' 次\n'+
     (success?(best?'新纪录 ＋'+prize+' 金币':'本桌最好 '+data[id]+' 分'):'碰球后的金线指向目标球去向，试着对准袋口。'))
    el('again').textContent='再摆一局'
    el('back').textContent='离开球桌'
   }
 }
 function draw(dt,t){
   if(onStairs){
     const f=clamp(t/2.38,0,1)
     const e=16.671,x=-62.974+f*5.854
     const y=.143+f*3.539
     target.set(x,y,e)
     cam.fov=64
     cam.position.set(x-3.54,y+2.22,e+.28)
     cam.lookAt(x+.79,y+1.28,e)
     hero.body.rotation.y=Math.PI/2
     hero.pose(t*1.32,1)
     if(f<1)return
     onStairs=false
     walking()
     act.classList.add('arrived')
   }
   if(game)return play(dt)
   let side=down('D')-down('A'),front=down('W')-down('S')
   const v=3.17*dt/(Math.hypot(side,front)||1),sn=Math.sin(heading),cs=Math.cos(heading)
   const dx=(cs*side-sn*front)*v,dz=-(sn*side+cs*front)*v
   const ok=(x,z)=>{
     if(Math.abs(x)>5.19||z>5.22||z>4.276&&Math.abs(x)>1.26)return false
     if(shop)return z> -1.333&&Math.abs(x)<4.375&&!([.745,2.464,4.183].some(c=>Math.hypot(Math.abs(x)-4.328,c-z)<.771))
     return z> -2.718&&!tableX.some(c=>Math.abs(c-x)<2.106&&Math.abs(z-.516)<1.357)
   }
   let ox=x,oz=z
   if(ok(x+dx,z))x+=dx
   if(ok(x,z+dz))z+=dz
   target.set(base.x+x,base.y,base.z+z)
   const walkingNow=Math.abs(x-ox)+Math.abs(z-oz)>.00001
   moving+=((walkingNow?1:0)-moving)*(1-Math.exp(-dt*19))
   hero.pose(t,moving)
   if(walkingNow)hero.body.rotation.y+=angleDiff(Math.atan2(x-ox,z-oz),hero.body.rotation.y)*(1-Math.exp(-dt*19))
   let dist=3.236
   const axis=(value,dir)=>dir>0?(5.73-value)/dir:dir<0?(-5.73-value)/dir:Infinity
   dist=Math.min(dist,axis(z,cs),axis(x,sn))
   if(!shop&&Math.abs(x)>1.46&&z< -1.2&&cs<-.34)dist=Math.min(dist,1.17)
   hero.body.visible=dist>2.036
   const height=1.622+(shop?.284:.293)*dist
   const shift=Math.min(.825,Math.max(0,(dist-1.273)*1.062))
   const dxCam=clamp(target.x-base.x+dist*sn+shift*cs,-5.452,5.452)
   const dzCam=clamp(target.z-base.z+dist*cs-shift*sn,-5.452,5.452)
   cam.position.set(base.x+dxCam,base.y+height,base.z+dzCam)
   cam.lookAt(target.x-sn*2.143+.286*shift*cs,base.y+1.451-tilt*3.453,target.z-cs*2.143-.286*shift*sn)
   focus=locate()
   const near=focus==='door'?(shop?'F　推门出去':'F　下楼回小吃街'):
      shop?(focus==='tea'?'F　站到操作台后面做茶':'往前走到柜台 · 拖动鼠标环顾'):
      focus==='pool'?(choice?'F　右桌 · 六球挑战':'F　左桌 · 三球练习'):
      focus==='pc'?'电竞区 · 校赛进行中':'走近一张球桌，按 F 开局'
   label('stat',shop?'真茶屋　·　1F':'西苑　·　2F')
   label('gauge',near)
 }
 function exit(){
   if(!game)return false
   model.restore(selected);game=null
   done=false
   walking()
   clear()
   act.querySelector('.leave').hidden=false
   el('summary').hidden=true
   for(const name of ['gauge','controls','feedback'])el(name).hidden=false
   return true
 }
 return {draw,press,look,point,power,exit,retry(){model.restore(selected);setup(selected)},get playing(){return !!game},
   destroy(){if(game)model.restore(selected);act.classList.remove('arrived','atTable','inside')}}
}
