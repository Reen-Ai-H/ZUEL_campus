import './play.css'
import './compact.css'
import {layerFocus,streetTap} from './interaction.js'
import {steering} from './fleet.js'
import {guide,targets,ownerDoor} from './wayfinding.js'
import {visitRoom} from './indoor.js'
import {rideLine,landing,heading,span} from './zipline.js'
import {circuit} from './circuit.js'
import {counterScene} from './counter.js'
import {accounts} from './service.js'
import {soundscape} from './audio.js'
import { at, deck, en } from './survey.ts'
import { places } from './geography.ts'
import { length } from './layout.ts'
import { position,stops } from './course.js'
import {concert} from './concert.js'
import { riding } from './festival.js'
import { radar } from './radar.js'
import {campusMap} from './campusMap.js'

const routes = [
  ['stall', '西苑出摊', '摆好摊车，接一轮晚饭订单'],
  ['dance', '南湖开唱', '跟着灯光按空格'],
  ['race', '小青环校赛', '3.46 公里 · 9 站'],
  ['zip', '高空滑索', '文泰飞往文波'],
  ['cats', '文泰车棚', '找两只小猫'],
  ['green', '骑上小青', '电动共享车'],
  ['red', '免费小红', '校园自行车'],
  ['shop', '走进真茶屋', '自己做一杯奶茶'],
  ['pool', '电竞峰 · 2F', '上楼打一杆台球'],
  ['rice', '一楼手抓饭', '从右侧入店 · F 点餐'],
  ['camp', '南湖绿道', '草地、帐篷和晚风'],
  ['bus', '西苑站', '下一站，茶山刘'],
  ['tower', '文波钟楼', '九孔桥东岸'],
  ['lan', '文澜楼', '修身路南段'],
]
const titles = Object.fromEntries(routes.map(([id, n]) => [id, n]))
const clamp = (n, a, b) => Math.max(a, Math.min(b, n))
const place = (e, n, degrees = 0) => {
  const { x, z } = at(e, n)
  return { center: [x, z], walk: [x, z, degrees], eye: [0, 5, 9] }
}
export function excursions({
  world: g, input,
  orders,
  switchView,
  close,
  locked,
  plots,
  setTime,
  toast,
  blockedUI, inspect, action, isPaused,
}) {
  const hud = document.getElementById('hud'),
    root = document.createElement('div')
  root.id = 'expedition'
  hud.append(root)
  root.innerHTML =
    '<button id="go">南湖一日 <b>M</b></button><button id="radar" title="校园地图　G" aria-label="校园地图" hidden><canvas width="300" height="300"></canvas></button><button id="nearby" hidden></button><div id="excursions" hidden></div><div id="activity" hidden></div>'
  const el = (id) => document.getElementById(id),
    map = radar(el('radar').firstChild),
    menu = el('excursions'),
    act = el('activity'),
    extra = g.extra,
    cam = g.camera, fleet=g.fleet,nav=guide(g,plots,root)
  let transit=null
  let parking=false,lineRun=null,land=null,inside=null
  let focus=null,options=[],chosenKey='',vehicle=null,pilot=null,run=null,raceTarget=null
  const advanceChoice=()=>{
    if(options.length>1){
      focus=options[(options.indexOf(focus)+1)%options.length]
      chosenKey=focus.key
    }
  }
  nav.cycle.onclick=advanceChoice
  const useTarget=target=>{
    if(!target){
      const occupied=extra.traffic.some(c=>c.o.visible&&length(c.o.position,g.player)<3.1)
      return toast(occupied?'这辆车有同学在骑，找一辆停好的车吧':'再靠近一点，按 F 互动')
    }
    if(target.id==='order'){inspect(target.ref);return}
    start(target.id,true,target.ref)
  }
  const data=accounts()
  const save = () => {
    try {
      data.wallet=orders.wallet
      localStorage.setItem('nanhu.day.v1', JSON.stringify(data))
    } catch {}
  }
  try {
    const old = JSON.parse(localStorage.getItem('nanhu.day.v1'))
    for (const k in data) if (Number.isFinite(old?.[k])) data[k] = old[k]
  } catch {}
  orders.wallet=data.wallet
  const touch=matchMedia('(pointer:coarse)')
  const keys = new Set()
  let kitchen=null,show=null,clockNow=1086
  let mode = '',
    timer = 0,
    realT = 0,
    angle = 0,
    speed = 0,
    path = 0,

    next = 0,

    fall = 0,
    tally = 0,
    exit = null,
    ended = false,

    shopOpen = false,
    stall,

    lastMap = 0
  const song = new Audio('./live.mp3')
  song.preload = 'none'
  song.volume = 0.64
  song.id = 'greenway'
  document.body.append(song)
  const audio=soundscape(song)
  const keysDown = (k) => Number(keys.has(k))
  function award(n) {
    data.coins += n
    save()
  }
  function toastFx(s) {
    const fb = el('feedback')
    if (!fb) return
    fb.textContent = s
    fb.className = ''
    void fb.offsetWidth
    fb.className = 'show'
  }
  const canvas=el('world')
  const shade=document.createElement('div')
  shade.id='menuShade'
  shade.hidden=true
  root.insertBefore(shade,menu)
  const layers=layerFocus(hud,root,canvas,()=>{input.reset();clearKeys()})
  menu.setAttribute('aria-label','南湖一日')
  function closeMenu() {
    if(menu.hidden)return
    menu.hidden=shade.hidden=true
    layers.switchTo(null)
  }
  function menuToggle() {
    if (mode || hud.hidden || isPaused()) return
    if (!menu.hidden) return closeMenu()
    close()
    menu.innerHTML =
      '<header><div><small>南 湖 校 区　 /　 自 由 探 索</small><strong>今天去哪儿？</strong></div><button data-go="off">收起 ×</button></header><section>' +
      routes
        .map(
          ([id, title, desc]) =>
            '<button data-go="' + id + '">' + title + '<small>' + desc + '</small></button>',
        )
        .join('') +
      '</section><small>金币 ' +
      data.coins +
      '　·　出餐 ' +
      data.sales +
      ' 份　·　舞台最高 ' +
      data.dance +
      ' 分<br>环校纪录 ' +
      (data.race ? data.race.toFixed(1) + ' 秒' : '等你挑战') +
      '　·　' +
      (data.cats ? '已认识车棚的猫' : '猫咪还在等你') +
      '</small><button data-go="exchange" ' +
      (data.coins < 10 ? 'disabled' : '') +
      '>换 10 元零用钱</button><button data-go="level" ' +
      (data.coins < 30 || data.level >= 3 ? 'disabled' : '') +
      '>' +
      (data.level < 3 ? '30 币升级摊车　Lv.' + (data.level + 1) : '摊车已满级') +
      '</button><small>兑换一次消耗 10 金币。每级摊车每单多赚 1 元。</small>'
    menu.hidden=shade.hidden=false
    layers.switchTo(menu)
  }
  shade.onclick=closeMenu
  el('go').onclick = menuToggle
  let resumeAfterMap=false
  const planView=campusMap(root,nav,()=>{
   layers.switchTo(null)
   if(resumeAfterMap&&isPaused())action('pause')
   resumeAfterMap=false
   canvas.focus({preventScroll:true})
  })
  const showMap=()=>{
    if(!g.walking||mode&&!isBike()||ended||hud.hidden||blockedUI()||planView.visible)return
    if(isPaused()||!menu.hidden)return
    drag=null
    clearKeys()
    resumeAfterMap=!isPaused()
    if(resumeAfterMap)action('pause')
    planView.open(vehicle||g.player,vehicle?.yaw??g.yaw,mode==='race')
    layers.switchTo(el('mapFrame'))
  }
  el('radar').onclick=showMap
  menu.onclick = (ev) => {
    const id = ev.target.closest('button')?.dataset.go
    if (!id) return
    if (id === 'level') {
      if (data.coins >= 30 && data.level < 3) {
        data.level++
        award(-30)
        toast('摊车升到 ' + data.level + ' 级，每单多赚 ¥' + data.level)
        closeMenu()
        menuToggle()
      }
      return
    }
    if (id === 'exchange') {
      if (data.coins >= 10) {
        orders.wallet += 10
        award(-10)
        toast('已换取 10 元零用钱')
        closeMenu()
        menuToggle()
      }
      return
    }
    closeMenu()
    if (id !== 'off') start(id)
  }
  const isBike = () => ['green', 'red', 'race'].includes(mode)
  const clearKeys = () => {
    drag=null
    for(const b of act.querySelectorAll('.on[data-play]'))b.classList.remove('on')
    keys.clear()
    g.keys.clear()
  }
  function leave() {
    if(isPaused()&&mode)return false
    if(transit){transit.request();return false}
    if(inside?.playing){
       if(inside.exit()){ended=false;clearKeys();return false}
    }
    if(kitchen&&!ended){
      const bill=kitchen.shift.close()
      kitchen.hide()
      if(mode==='stall')nav.choose(fleet.parked?'停车处':'南湖')
      finish('收摊啦','卖出 '+bill.sales+' 份　收入 ¥'+bill.cash+'（含小费 ¥'+bill.tips+'）\n食材 ¥'+bill.cost+'　净收入 ¥'+(bill.cash-bill.cost)+'\n损耗 '+bill.waste+' 份　离队 '+bill.lost+' 人　口碑 '+data.rep+' / 100')
      return false
    }
    if(kitchen){kitchen.destroy();kitchen=null;shopOpen=false}
    if(inside){inside.destroy();inside=null}
    const returned=vehicle
    if(vehicle){
      if(pilot.m.speed>.75&&!ended){parking=true;clearKeys();toastFx('正在刹车 · 停稳下车');return false}
      parking=false
      const spot=fleet.exit(vehicle,q=>g.crowd.some(c=>c.body.visible&&length(q,c.body.position)<.65)||extra.traffic.some(c=>c.o.visible&&length(q,c.o.position)<1))
      if(!spot){
       if(ended&&mode==='race'){
        mode='green';ended=false;run=raceTarget=null;extra.events.visible=false
        el('summary').hidden=true
        act.querySelector('.pauseGame').hidden=false
        for(const name of ['gauge','controls','feedback'])el(name).hidden=false
        act.querySelector('.leave').hidden=false
        act.querySelector('header strong').textContent='小青 · '+vehicle.id
       }
       toastFx('两侧太窄 · 挪到空地再按 F')
       return false
      }
      exit=place(...en(spot),vehicle.yaw*180/Math.PI)
      exit.pitch=.12
      if(!fleet.park(vehicle))toast('仅本次停车，浏览器未允许写入')
      if(mode==='race')nav.choose('环校赛')
      else if(nav.goal==='西苑'&&Math.abs(spot.x)<30)nav.choose('西苑')
      vehicle=pilot=run=raceTarget=null
    }
    clearKeys()
    if(show){
     show.destroy();show=null
     if(fleet.parked&&length(fleet.parked,g.player)<40)nav.choose('停车处')
    }
    song.pause()
    if(lineRun){
     lineRun=null
     extra.line.reset()
     g.hero.body.children[0].rotation.x=0
     if(ended)nav.choose('自由')
    }
    if (!mode) return true
    drag=null
    const a = g.hero.body
    a.rotation.set(0, 0, 0)
    a.children[0].rotation.set(0, 0, 0)
    for (const o of [extra.red, extra.events, extra.bike, extra.glide, ...extra.rooms]) o.visible = false
    const dest = exit
    mode = ''
    act.hidden = true
    act.classList.remove('ridingBus','racing','airborne','inside','atTable','arrived')
    act.replaceChildren()
    hud.classList.remove('playing')
    g.view(true)
    g.visit(dest)
    g.hero.pose(0)
    chosenKey=returned?(returned.red?'red':'green')+returned.id:''
    return true
  }
  function finish(title, info) {
    if (ended) return
    ended = true
    clearKeys()
    for (const id of ['gauge', 'controls', 'feedback']) el(id).hidden = true
    act.querySelector('.leave').hidden=true
    act.querySelector('.pauseGame').hidden=true
    const r = el('summary')
    r.hidden = false
    r.innerHTML =
      '<strong>' +
      title +
      '</strong><p>' +
      info +
      '</p><button class="primary" id="again">再玩一次</button><button id="back">回到校园</button>'
    if(kitchen){
      el('again').textContent='再开一轮'
      el('back').textContent=mode==='shop'?'走出茶屋':'回到街上'
    }
    el('back').onclick = leave
    el('again').onclick = () => {
      act.querySelector('.pauseGame').hidden=false
      const id = mode
      if(inside?.playing){
        ended=false;timer=0
        r.hidden=true
        act.querySelector('.leave').hidden=false
        for(const name of ['gauge','controls','feedback'])el(name).hidden=false
        inside.retry()
        return
      }
      if(kitchen){
        kitchen.destroy();kitchen=null
        ended=false;timer=0
        act.querySelector('.leave').hidden=false
        r.hidden=true
        openKitchen()
        return
      }
      if(leave())start(id,id==='dance')
    }
    save()
  }
  function setControls(list) {
    const row = el('controls')
    row.innerHTML = list.map(([k, text]) => '<button data-play="' + k + '">' + text + '</button>').join('')
    row.hidden = !list.length
    for (const b of row.children) {
      const k = b.dataset.play
      b.onpointerdown = (ev) => {
        if(isPaused()||ended)return
        b.setPointerCapture(ev.pointerId)
        press(k)
      }
      b.onlostpointercapture = b.onpointercancel = b.onpointerup = () => release(k)
    }
  }
  function start(id, local = false, chosen = null) {
    if (locked()) return
    const p = g.player
    if (local && id === 'cats') {
      const wenTai=chosen===fleet.cats[0]||chosen===fleet.cats[1]
      const name=chosen.node.userData.fur
      chosen.node.userData.petUntil=performance.now()+1800
      chosenKey=''
      if(wenTai&&!data.cats){
        data.cats=1
        award(5)
        toast('车棚里的新朋友　★ +5 金币')
      }else toast(name+(wenTai?'蹭了蹭你的手':'摇着尾巴看了你一眼'))
      return
    }
    if(id==='shuttle'&&extra.shuttle.docked!==chosen.station){
      return toast('巴士已发车，请在黄线内侧候车')
    }
    const bikeId=['green','red','race'].includes(id)
    if(bikeId&&id!=='race'&&local){
       const no=fleet.accessible(p,chosen)
       if(no)return toast(no)
    }
    if(isPaused())action('pause')
    const origin = place(...en(p), (g.yaw * 180) / Math.PI)
    switchView(true)
    el('toast').hidden = true
    clearKeys()
    closeMenu()
    const points = {
      rice: place(-15.48, 70.34, 38),
      cats: { ...place(-21.1, -54, 0), pitch: 0.24 },
      camp: places[37],
      bus: place(17.38, -3.36, 220),
      tower: places[33],
      lan: places[34],
    }
    if (points[id]) {
      g.visit(points[id])
      if (id === 'camp'){if(!local)setTime(1040);nav.choose('南湖')}
      if (id === 'tower') setTime(1090)
      if (id === 'rice') {
        g.view(true, true)
        toast('F 点餐　·　从柜台右侧进出')
      }
      return
    }
    if(id==='zip'){
      land=landing(fleet.barrier)
      if(!land)return toast('文波站出口被车占住了，请稍后再试')
      lineRun=rideLine(data,award,(combo)=>{
        audio.chime(combo)
        if(combo%12===0)toastFx('连续收集　× '+combo)
      })
    }
    if (id === 'stall' && !plots().find((s) => s.key !== 'shop')) return toast('先在「摊位」里摆一辆摊车')
    mode = id
    ended = false
    timer =
      path =

      fall =

      next =
      tally =
      angle =

        0
    speed = 0
    shopOpen = false
    exit = local ? origin : places[35]
    if (id === 'zip'&&!local) exit=place(-20.32,-36.64,120)
    if (id === 'pool'&&!local) exit = place(10.9, 5, -90)
    if (id === 'shop'&&!local) exit = place(-8.03,15.2,90)
    if (id === 'dance'&&!local) exit = places[36]
    if (id === 'stall') {
      const options = plots().filter((s) => s.key !== 'shop')
      stall =
        chosen ||
        options.sort((a, b) => length(a, p) - length(b, p)).find((s) => local || s.id === 'lengmian') ||
        options[0]
      const q=ownerDoor(stall)
      exit = local?origin:place(...en(q), 180+(stall.r * 180) / Math.PI)
    }
    if(bikeId) {
      const race=id==='race'
      vehicle=local&&!race?chosen:fleet.near(race?position(0):at(-24,-54),2000).find(b=>!b.owner&&b.red===(id==='red'))
      if(!vehicle){mode='';return toast('这一带暂时没有空车')}
      fleet.mount(vehicle)
      audio.fx('ring')
      if(race){
       const line=position(0)
       Object.assign(vehicle,{x:line.x,z:line.z,yaw:line.angle-Math.PI})
       extra.raceArt.reset()
       run=circuit({award,toastFx,finish,data,celebrate(index){
         extra.raceArt.cheer(index)
         audio.fx('ring')
       }})
       raceTarget=position(9)
      }else if(vehicle.z< -499&&vehicle.x>4&&['南湖','停车处'].includes(nav.goal))nav.choose('车棚')
      else if(nav.goal==='车棚'&&vehicle.z> -75&&vehicle.z<15||nav.goal==='停车处')nav.choose(Math.abs(vehicle.x)<35?'南湖':'西苑')
      pilot=steering(g,vehicle,race)
      exit=place(...en(vehicle),vehicle.yaw*180/Math.PI)
    }
    g.visit(exit)
    angle = g.yaw

    input.reset()
    hud.classList.add('playing')
    act.hidden = false
    act.innerHTML =
      '<header><strong>' +
      titles[id] +
      '</strong><span id="stat"></span></header><button class="leave">退出　Esc</button><div id="gauge"></div><div id="feedback" hidden></div><div id="controls"></div><div id="summary" hidden></div>'
    act.querySelector('.leave').onclick = leave
    act.insertAdjacentHTML('beforeend','<button class="pauseGame" title="暂停 P" aria-label="暂停游戏">Ⅱ</button>')
    act.querySelector('.pauseGame').onclick=pause
    if(bikeId) {
      act.querySelector('.leave').textContent='下车  F'
      act.querySelector('strong').textContent=(id==='race'?'环校赛':vehicle.red?'免费小红':'小青')+' · '+vehicle.id
    }
    el('feedback').hidden = false
    if (id === 'zip') {
      act.classList.add('airborne')
      el('gauge').textContent = '登上升降台 · 按 A 或 D 向两侧探身，松手回正'
      setControls([['A','A　向左'],['D','向右　D']])
      cam.fov=60
    }
    if (id === 'race') {
      act.classList.add('racing')
      cam.fov = 59
      extra.events.visible = true
      toastFx('起跑！　穿过 9 道拱门，完赛领金币')
    }
    if (isBike())
      setControls([
        ['A', 'A 左转'],
        ['W', 'W 加速'],
        ['S', 'S 刹车'],
        ['D', 'D 右转'],
      ])
    if(id==='shuttle'){
      act.classList.add('ridingBus')
      act.querySelector('header strong').textContent='线路 3'
      transit=extra.shuttle.begin({g,act,audio,toast:toastFx,end(q,station){
        transit=null
        exit=place(...en(q),station===1?128:station===0?33:angle*180/Math.PI)
        exit.pitch=.072
        if(station!==null)nav.choose(station===1?'南湖':'西苑')
        leave()
        toast(station===1?'南湖绿道站 · 顺着指引走到草地':station===0?'西苑站 · 前面是西苑小吃街':'已下车 · 沿路自由探索')
      }})
    }
    if(id==='pool'||id==='shop'){
      inside=visitRoom({g,shop:id==='shop',down:keysDown,openKitchen,finish,toast:toastFx,award,data,fx:audio.pool,act,leave,clear:clearKeys,setControls})
    }
    if(id==='dance'){
      if(clockNow<1111)setTime(1111,true)
      show=concert({g,song,audio,act,finish,award,data,isPaused})
    }
    if (id === 'stall') {
      const labels = orders.info.stalls.find((s) => s.id === stall.id)
      el('activity').querySelector('strong').textContent = stall.title || labels?.name || titles.stall
      openKitchen()
    }
  }
  function openKitchen(){
    shopOpen=true
    clearKeys()
    kitchen=counterScene({g,orders,data,save,audio,stall,shop:mode==='shop',act,isPaused})
  }
  function press(k) {
    if (ended || keys.has(k)||shopOpen) return
    keys.add(k)
    act.querySelector('[data-play="' + k + '"]')?.classList.add('on')
    if(inside&&k==='F')inside.press()
    if(k==='Space')show?.note()
  }
  function release(k) {
    keys.delete(k)
    act.querySelector('[data-play="' + k + '"]')?.classList.remove('on')
  }
  const normalize = (ev) =>
    ({ ArrowUp: 'W', ArrowDown: 'S', ArrowLeft: 'A', ArrowRight: 'D', Space: 'Space' })[ev.code] ||
    ev.code.replace(/^Key/, '')
  window.addEventListener(
    'keydown',
    (ev) => {
      const k=normalize(ev)
      if(layers.pass(ev,k))return
      const take=()=>{ev.stopImmediatePropagation();ev.preventDefault()}
      if(planView.visible){
        take()
        if(!ev.repeat)planView.key(k)
        return
      }
      if(isPaused()){
        take()
        if(!ev.repeat&&(k==='P'||k==='Escape'))pause()
        return
      }
      if(!menu.hidden){
        if(['ArrowUp','ArrowDown','PageDown','PageUp','Home','End'].includes(ev.code)){
          ev.stopImmediatePropagation()
          return
        }
        take()
        if(!ev.repeat&&(k==='M'||k==='Escape'))closeMenu()
        return
      }
      if(ev.ctrlKey||ev.metaKey||ev.altKey||ev.target.matches?.('input,textarea,select')||ev.target.isContentEditable)return
      if(!mode&&blockedUI())return
      if(k==='G'&&g.walking&&(!mode||isBike())&&!hud.hidden){
        take()
        if(!ev.repeat)showMap()
        return
      }
      if(!mode&&k==='M'&&!hud.hidden){
        take()
        if(!ev.repeat)menuToggle()
        return
      }
      if(!mode&&(!g.walking||hud.hidden||!['Q','F'].includes(k)))return
      if(mode&&(k==='Tab'||k==='Enter'&&ev.target.closest('button')))return
      take()
      if(ev.repeat)return
      if(k==='Escape')leave()
      else if(mode){
        if(k==='F'&&(isBike()||transit))leave()
        else if(k==='V'&&transit)transit.switchView()
        else if(k==='P'&&!ended)pause()
        else press(k)
      }else if(k==='Q')advanceChoice()
      else useTarget(focus)
    },
    true,
  )
  window.addEventListener('keyup', (ev) => {if(mode)release(normalize(ev))})
  const pausePanel=document.createElement('div')
  pausePanel.id='pausePanel'
  pausePanel.hidden=true
  pausePanel.innerHTML='<button>继续这一天　P</button>'
  root.append(pausePanel)
  pausePanel.setAttribute('aria-label','游戏暂停')
  const pause=()=>{if(!ended)action('pause')}
  hud.addEventListener('pausechange',()=>{
    clearKeys()
    if(resumeAfterMap)return
    show?.pause(isPaused())
    pausePanel.hidden=!isPaused()
    if(isPaused())hud.hidden=false
    layers.switchTo(isPaused()?pausePanel:null)
  })
  pausePanel.querySelector('button').onclick=pause
  const defocus=()=>{
    input.reset()
    clearKeys()
    if(!ended&&!isPaused()&&menu.hidden&&!el('loading'))pause()
  }
  window.addEventListener('blur',defocus)
  document.addEventListener('visibilitychange',()=>{if(document.hidden)defocus()})
  el('nearby').onclick=()=>useTarget(focus)
  let drag=null
  root.addEventListener('pointerdown',e=>{
    if(drag||e.button!==0||!vehicle&&!inside&&!transit||e.target.closest('button,#campusMap')||isPaused()||ended||shopOpen)return
    if(inside?.playing){inside.point(e.clientX,e.clientY);drag={aim:true,id:e.pointerId};root.setPointerCapture(e.pointerId);return}
    drag={id:e.pointerId,x:e.clientX,y:e.clientY}
    root.setPointerCapture(e.pointerId)
  })
  root.addEventListener('pointermove',e=>{
    if(drag?.id!==e.pointerId||(!vehicle&&!inside&&!transit)||isPaused()||ended||shopOpen)return
    if(drag.aim){inside?.point(e.clientX,e.clientY);return}
    if(transit)transit.change(e.clientX-drag.x,e.clientY-drag.y)
    else if(inside)inside.look(e.clientX-drag.x,e.clientY-drag.y)
    else pilot.change(e.clientX-drag.x,e.clientY-drag.y)
    drag={id:e.pointerId,x:e.clientX,y:e.clientY}
  })
  for(const event of ['lostpointercapture','pointerup','pointercancel'])root.addEventListener(event,e=>{if(e.pointerId===drag?.id)drag=null})
  root.addEventListener('wheel',e=>{
    if(inside?.playing&&!ended&&!isPaused()){e.preventDefault();inside.power(e.deltaY)}
  },{passive:false})
  input.onTap=(x,y)=>!mode&&g.walking&&!blockedUI()&&menu.hidden&&!isPaused()
     && streetTap(g,x,y,options,useTarget,toast)
  let lastUI=-1
  function ride(dt){
    const state=pilot.tick(dt,parking?0:keysDown('W'),parking?1:keysDown('S'),parking?0:keysDown('D')-keysDown('A'),fall,realT)
    speed=state.speed;angle=state.view
    if(parking&&speed<=.75){leave();return}
    let hint=state.warning||(touch.matches?'按住加速，松手滑行，拖动画面环顾':'W 加速　S 刹车　A / D 转向')
    if(run){
     extra.raceArt.update(dt)
     const s=run.step(dt,vehicle,pilot.m,timer)
     raceTarget=s.aim;fall=s.tumble;next=s.next;path=s.progress;tally=s.points
     hint=s.warning
     if(ended){
       el('stat').textContent='9 / 9　'+timer.toFixed(1)+' s　★ '+s.points
       pilot.m.speed=0
       return
     }
    }
    if(realT-lastUI<.085)return
    lastUI=realT
    el('stat').textContent=Math.round(speed*3.6)+' km/h'+(run?'　'+next+' / 9　'+timer.toFixed(1)+' s　★ '+tally:'')
    el('gauge').innerHTML=(run?'<strong>'+ (stops[next]?.[1]||'终点')+'　'+Math.max(0,Math.ceil((stops[next]?.[0]||0)-path))+' m</strong><progress value="'+path+'" max="'+position.lengthM+'"></progress>':'')+hint
  }
  function update(dt, clock) {
    clockNow=clock
    extra.stageLights.hour(clock,g.daylight.level)
    pausePanel.hidden=planView.visible||!isPaused()
    realT += dt
    if(data.wallet!==orders.wallet)save()
    audio.mix(g,mode,vehicle?speed:lineRun&&!ended?speed:0,kitchen?.hot,isPaused())
    extra.peak = clock % 60 < 16 || clock % 60 >= 43
    const busy = blockedUI() || !menu.hidden||planView.visible||isPaused()
    el('go').hidden = !!mode || busy
    el('radar').hidden = (!g.walking && !mode) || busy || !!(mode && !isBike() && mode !== 'zip'&&!transit)||ended
    el('radar').disabled=mode==='zip'||!!transit
    const nb=el('nearby')
    options=g.walking&&!mode&&!busy&&!hud.hidden?targets(g,plots,orders.info.stalls):[]
    focus=options.find(o=>o.key===chosenKey)||options[0]
    if(!busy&&(!focus||focus.key!==chosenKey))chosenKey=''
    nb.hidden=!focus
    if(focus) {
      const label=(touch.matches?'':'F　')+focus.text
      if(nb.textContent!==label)nb.textContent=label
    }
    const pos=vehicle||g.player,dir=vehicle?vehicle.yaw:mode?angle:g.yaw
    nav.nav(pos,dir,g.walking&&!busy&&(!mode||isBike())&&!hud.hidden&&!ended,!!vehicle,focus,options.length,raceTarget)
    fleet.parkScene(cam.position,focus?.ref.node&&focus.ref.owner!==undefined?focus.ref:null)
    if(!el('radar').hidden&&realT-lastMap>.06){
      lastMap=realT
      map(pos,dir,mode==='race',nav.route,fleet.parked)
    }
    if (!mode) {ended=false;return}
    if (!ended) timer += dt
    const id = mode
    return ({ hero, sun, sky }) => {
      const a = hero.body
      a.visible = true
      if (ended) {
        if(id==='stall'||id==='shop')a.visible=false
        if (id === 'race') {riding(a, pilot.m.rot*.413);extra.raceArt.update(dt)}
        return false
      }
      if(transit){angle=transit.getHeading();transit.tick(dt);return false}
      if (isBike()) ride(dt, a)
      if (id === 'zip') {
        const s=lineRun.step(dt,keysDown('A')-keysDown('D'))
        extra.line.render(s,hero,cam,land)
        angle=heading-Math.PI
        speed=s.stage==='ride'?9:s.stage==='step'?0:2.6
        const name=s.stage==='rise'?'文泰站 · 上行':s.stage==='ride'?'文南高速':s.stage==='step'?'文波楼':'文波站 · 下行'
        const notes=['按住 D 向右','松手回正','按住 A 向左']
        const message=s.stage==='rise'?'升降台上行　·　按 A / D 探身，收集 48 枚达标':s.stage==='ride'?
          (s.next?notes[1+s.next.side]+'　·　连收 '+s.combo+' 枚　　'+Math.round((1-s.f)*span)+' m':'即将抵达文波站'):
          '正在下站　·　文波楼就在前方'
        if(el('gauge').textContent!==message)el('gauge').textContent=message
        const info=name+'　● '+s.points+' / 68'
        if(el('stat').textContent!==info)el('stat').textContent=info
        if(s.finished){
          exit=place(...en(land),land.sign>0?-98:-115);exit.pitch=-.217
          finish(s.success?'文波站 · 探空成功':'到站 · 还差 '+(48-s.points)+' 枚达标',
            '收集 '+s.points+' / 68　最高连收 '+s.top+' 枚\n个人最佳 '+data.air+' 枚　新纪录奖励 ＋'+s.gain+' 金币\n每次只奖励超出个人纪录的部分。')
          el('again').textContent='回文泰再滑一次'
          el('back').textContent='走进文波广场'
        }
      }
      if ((id === 'pool' || id === 'shop')&&!shopOpen) {
        sky.intensity = id==='pool'?.71:1.772
        sun.intensity = 0
        inside.draw(dt,timer)
      }
      if(kitchen)kitchen.draw(dt)
      if (id === 'dance') show.draw(dt,hero)
      return false
    }
  }
  return { update, run: (stand) => start('stall', false, stand), data }
}
