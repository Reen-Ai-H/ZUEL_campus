import {prepareGPU} from './warmup.js'
import { excursions } from './play'
import { markets, marketAt } from './survey'
import { directory, destination } from './directory'
import { mapPins } from './landmarks'
import { places, westWalk, district } from './geography'
import { bindInput } from './input'
import './style.css'
import { stage } from './stage'
import { catalog } from './carts'
import { diner, initial, History, parseLayout, invalid, length, counter, type Plot } from './layout'
import { Orders, progress, kitchen } from './orders'
import { $, btn, icon, toggle, setup, toast, panel, kind, nameOf, ticketView, esc } from './hud'
import { thumbnails } from './thumbnails'

const storeKey = 'nanhu.layout.v1'
function decode(data: string) {
  return parseLayout(
    data,
    catalog.map((c) => c.id),
  )
}
function bootPhase(message:string,step:number){
  $('launchStage').textContent=message
  $('loading').style.setProperty('--step',String(step/6))
  performance.mark('开场 · '+message)
}
const paint=()=>new Promise<void>(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve())))
async function start() {
  await paint()
  bootPhase('准备小吃街',1)
  const orders = new Orders(kitchen, toast)
  let saved = initial
  try {
    const text = localStorage.getItem(storeKey)
    if (text) saved = decode(text)
  } catch {
    toast('无法读取布局，已加载默认街区')
  }
  const history = new History(saved)
  const canvas = $<HTMLCanvasElement>('world'),
    world = stage(canvas, orders)
  bootPhase('搭好校园和车棚',2)
  const updatePins = mapPins(world, $('hud'))
  let selected = '',
    page = '',
    draft: Plot | undefined,
    snap = false,
    error = '',
    paused = false,
    speed = 1,
    clock = 1086,
    desire = '炭烤鸡腿'
  const plots = () => [...history.value, diner]
  const find = (key = selected) => plots().find((s) => s.key === key)
  const canOrder = (s: Plot) =>
    length(world.player, counter(s)) <= 2.25 ||
    (s.key === diner.key &&
      world.player.x > 0.78 &&
      world.player.x < 2 &&
      world.player.z < -7.3 &&
      world.player.z > -12.8)
  const nearby = () => (canOrder(world.nearest()) ? world.nearest() : undefined)
  function apply(saveLayout=true) {
    world.sync(history.value)
    try {
      if(saveLayout)localStorage.setItem(storeKey, JSON.stringify(history.value))
    } catch {
      toast('浏览器阻止了自动存档，请手动导出')
    }
    for (const [id, list] of [
      ['undo', history.past],
      ['redo', history.future],
    ] as const) {
      document.querySelector<HTMLButtonElement>('[data-action="' + id + '"]')!.disabled = list.length === 0
    }
  }
  apply(false)
  const locked = () => {
    if (orders.purchase) {
      toast('请先等待当前订单完成')
      return true
    }
    return false
  }
  function commit(list: Plot[]) {
    if (locked()) return
    history.commit(list)
    close()
    apply()
  }
  function close() {
    page = ''
    selected = ''
    $('panel').hidden = true
    $('panel').replaceChildren()
    document.querySelectorAll('#tools button').forEach((b) => b.classList.remove('active'))
    if (draft) {
      draft = undefined
      world.ghost()
      $('build').hidden = true
      $('build').replaceChildren()
      delete $('build').dataset.prev
      $('views').hidden = false
      world.controls.enabled = !world.walking
      canvas.style.cursor = ''
    }
  }
  function open(p: string) {
    input.reset()
    page = p
    document
      .querySelectorAll<HTMLElement>('#tools button')
      .forEach((b) => b.classList.toggle('active', b.dataset.action === page))
  }
  function inspect(s: Plot) {
    close()
    selected = s.key
    open('inspect')
    const shop = s.key === diner.key
    panel(
      nameOf(s),
      `<div class="row actions">
 ${world.walking ? btn('go:' + s.key, 'Route', '走到摊前') : btn('focus:' + s.key, 'LocateFixed', '近看')}
 ${!world.walking && !shop ? btn('move', 'Move', '移动') + btn('edit', 'Settings2', '编辑') : ''}
 </div>${!shop ? btn('operate:' + s.key, 'ChefHat', '亲自出摊', 'wide primary') : ''}<div id="inspect"></div><div id="ticket"></div>`,
    )
    refresh()
  }
  function edit(s: Plot) {
    open('edit')
    panel(
      '编辑摊位',
      `<label>招牌名称<input id="title" maxlength="10" value="${esc(nameOf(s))}"></label>
 <label class="row">摊车主色<input type="color" id="color" value="${s.color || kind(s).color}"></label>
 <div class="actions">${btn('rotate', 'RotateCw', '旋转 90°')}${btn('remove', 'Trash2', '移除', 'danger')}</div>
 ${btn('finish', 'Check', '保存修改', 'primary wide')}`,
    )
  }
  function show(p: string) {
    if (page === p) return close()
    close()
    open(p)
    if (p === 'library') {
      panel(
        '摆个小吃摊',
        `<p>选择摆摊地点，再选摊车。按 G 显示网格。</p><div class="atlases">${markets.map((m, i) => btn('market:' + i, null, m.name, marketAt(world.controls.target) === m ? 'primary' : '')).join('')}</div>
 <div class="catalog">${catalog.map((c) => `<button data-action="new:${c.id}" title="${c.description}"><img alt="" data-cart="${c.id}"><strong>${c.name}</strong></button>`).join('')}</div>`,
      )
      thumbnails()
    } else if (p === 'places') {
      directory()
    } else if (p === 'manage') {
      panel('街区经营', '<div id="stats"></div><div id="list"></div>')
    } else if (p === 'save') {
      panel(
        '街区存档',
        `<p>每次改动都会保存在当前浏览器。导出文件可以在另一台电脑上还原摊位布局。</p>
 ${btn('export', 'Download', '导出布局', 'line')}${btn('import', 'Upload', '导入布局', 'line')}${btn('reset', 'RotateCw', '恢复初始街区', 'line')}`,
      )
    } else if (p === 'engine') {
      panel(
        '西苑厨房',
        `<h3>今天自己掌勺</h3><p>点任意一辆摊车，选「亲自出摊」。看清顾客口味，点取食材，做好后亲手递过去。</p><div class="ticket"><strong>摊车 Lv.${trip.data.level}　·　${trip.data.coins} 金币</strong><p>亲手出餐 ${trip.data.sales} 份　·　累计 ¥${trip.data.earned}</p>${btn('shift', 'ChefHat', '开始营业', 'primary wide')}</div><p>其他摊位会按菜单自动接单和出餐。</p>`,
      )
    } else if (p === 'help') {
      panel(
        '操作指南',
        `<small>校园路网与建筑轮廓 © OpenStreetMap 贡献者 · ODbL</small><h3>南湖一日</h3><p>按 F 互动或下车，Q 切换目标。点击小地图或按 G 标记地点，按 M 查看活动。W 加速，S 刹车，停稳后按住 S 退车，A 和 D 转向。环校赛依次穿过九道门。南湖开唱只按空格，P 暂停。Esc 返回。挣到的金币可以升级摊车。</p><h3>俯瞰街区</h3><p>左键拖动平移，右键拖动旋转，滚轮缩放。点击一楼餐厅查看厨房。点击摊车查看订单，拖动摊车移动位置。</p>
 <h3>摆摊</h3><p>点一辆摊车，选择「亲自出摊」，也能走到车后按 F 开张。点击食材和厨具，按口味打包交给顾客。</p><p>点左侧「摊位」选择摊车，按 R 旋转，G 切换吸附，点击地面放下。红色表示此处不可摆放。Esc 取消，Ctrl + Z 撤销。</p>
 <h3>当一回食客</h3><p>点击行人可查看口味并接管角色。WASD 移动，拖动转头，V 切换第一或第三人称。点摊车可自动走近，F 在柜台点单，E 品尝。</p>
 <h3>取景</h3><p>在「街区」中选实景机位，按 H 隐藏界面。仍可走动和转向，按 H 或 Esc 恢复。</p>
 <h3>街上时间</h3><p>P 暂停或继续，点击时钟切换黄昏与夜晚。打开校园地图时，街上的时间也会暂停。</p>`,
      )
    }
    refresh()
  }
  function updateGhost() {
    if (!draft) return
    error = invalid(draft, history.value)
    world.ghost(draft, error, snap)
    $('build').hidden = false
    $('views').hidden = true
    const html = `<strong class="${error ? 'danger' : ''}">${esc(error || nameOf(draft))}</strong>${btn('rotate', 'RotateCw', '旋转', '', '旋转 · R')}${btn('snap', 'Grid2X2', '吸附', snap ? 'active' : '', '网格吸附 · G')}${btn('place', 'Check', '放置', 'active')}${btn('close', 'X', '', '', '取消 · Esc')}`
    replace('build', html)
  }
  function begin(s: Plot) {
    if (locked()) return
    close()
    draft = { ...s }
    world.controls.enabled = false
    canvas.style.cursor = 'crosshair'
    updateGhost()
  }
  function place() {
    if (!draft) return
    if (error) return toast(error)
    const s = draft
    commit([...history.value.filter((b) => b.key !== s.key), s])
    toast(nameOf(s) + '已就位')
  }
  function switchView(walk: boolean, first = false) {
    close()
    world.view(walk, first)
    toggle('top', !walk)
    toggle('walk', walk)
    for (const id of ['tools', 'lens', 'undo']) $(id).hidden = walk
    for (const id of ['walk', 'pad']) $(id).hidden = !walk
    if (walk && !first) toast(matchMedia('(pointer: coarse)').matches ? '按方向键移动，拖动画面转头' : 'WASD 移动 · 拖动转向 · F 互动 · Q 换目标')
    refresh()
  }
  function buy(s: Plot, index: number) {
    if (!world.walking) return
    if (!canOrder(s)) {
      world.approach(s)
      return
    }
    if (orders.purchase || orders.food) return toast('请先取餐或吃完手中的小吃')
    if (paused) action('pause')
    const item = orders.menu(s)[index]
    if (item && item.price > orders.wallet) return toast('余额不足，点右下角领取零用钱')
    if (item) {
      desire = item.name
      void orders.request(s, item)
      toast('已点 ' + item.name + '，等厨师出餐')
    }
  }
  function action(value: string) {
    const [id, arg] = value.split(':'),
      s = find(),
      target = find(arg)
    if (['library', 'places', 'manage', 'save', 'help', 'engine'].includes(id)) return show(id)
    switch (id) {
      case 'shift':
        trip.run(null)
        break
      case 'operate':
        if (target && target.key !== diner.key) trip.run(target)
        break
      case 'close':
        close()
        break
      case 'market':
        if (locked()) break
        world.market(+arg)
        $('panel')
          .querySelectorAll('[data-action^="market:"]')
          .forEach((b) => b.classList.toggle('primary', b.getAttribute('data-action') === value))
        break
      case 'new':
        if (locked()) break
        if (!marketAt(world.controls.target) || world.controls.getDistance() > 60) world.focus()
        begin({
          id: arg,
          key: crypto.randomUUID(),
          x: world.controls.target.x,
          z: world.controls.target.z,
          r: 0,
        })
        break
      case 'move':
        if (s) begin(s)
        break
      case 'place':
        place()
        break
      case 'rotate':
        if (draft) {
          draft.r = (draft.r + Math.PI / 2) % (2 * Math.PI)
          updateGhost()
        } else if (s) {
          const next = { ...s, r: (s.r + Math.PI / 2) % (2 * Math.PI) }
          const warning = invalid(next, history.value)
          if (warning) return toast(warning)
          commit(history.value.map((b) => (b === s ? next : b)))
        }
        break
      case 'snap':
        snap = !snap
        if (draft && snap) {
          draft.x = Math.round(draft.x * 2) / 2
          draft.z = Math.round(draft.z * 2) / 2
        }
        updateGhost()
        break
      case 'edit':
        if (s) edit(s)
        break
      case 'finish':
        if (s) {
          const n = {
            ...s,
            title: $<HTMLInputElement>('title').value.trim() || kind(s).name,
            color: $<HTMLInputElement>('color').value,
          }
          commit(history.value.map((b) => (b === s ? n : b)))
        }
        break
      case 'remove':
        if (s) commit(history.value.filter((b) => b !== s))
        break
      case 'undo':
      case 'redo':
        if (!locked()) {
          close()
          history[id]()
          apply()
        }
        break
      case 'import':
        $('import').click()
        break
      case 'export':
        {
          const a = document.createElement('a')
          a.download = '南湖小吃街.json'
          a.href = URL.createObjectURL(
            new Blob([JSON.stringify(history.value, null, 2)], { type: 'application/json' }),
          )
          a.click()
          setTimeout(() => URL.revokeObjectURL(a.href), 1000)
        }
        break
      case 'reset':
        commit(initial)
        world.focus()
        break
      case 'plus':
        world.zoom(0.8)
        break
      case 'minus':
        world.zoom(1.25)
        break
      case 'home':
        close()
        world.focus()
        break

      case 'focus':
        if (target) {
          world.focus(target)
          inspect(target)
        }
        break

      case 'night':
        clock = world.night ? 1086 : 1200
        world.setHour(clock)
        break
      case 'pause':
        paused = !paused
        $('hud').dispatchEvent(new Event('pausechange'))
        document.querySelector('[data-action="pause"]')!.innerHTML = icon(paused ? 'Play' : 'Pause')
        break
      case 'speed':
        speed = Number(arg)
        for (const n of [1, 2, 4]) toggle('speed:' + n, speed === n)
        if (paused) action('pause')
        break
      case 'fullscreen':
        if (document.fullscreenElement) void document.exitFullscreen()
        else void document.documentElement.requestFullscreen().catch(() => toast('当前窗口无法全屏'))
        break
      case 'stroll':
        if (locked()) break
        switchView(true, world.first)
        world.visit(places[4])
        world.stroll(westWalk)
        toast('沿横街步行到西苑大门 · 移动可结束导览')
        break
      case 'walk':
        switchView(true)
        break
      case 'top':
        if (world.walking && world.eating) return
        switchView(false)
        $('toast').hidden = true
        break
      case 'first':
        switchView(true, !world.first)
        break
      case 'order':
        if (nearby()) inspect(nearby()!)
        else {
          world.approach(world.nearest())
          inspect(world.nearest())
        }
        break
      case 'go':
        if (target) {
          world.approach(target)
          inspect(target)
        }
        break
      case 'buy':
        if (s) buy(s, +arg)
        break
      case 'remake':
        if(s&&canOrder(s)){
          if(orders.remake(s)){if(paused)action('pause')}
          else toast('补做前先看看当前订单和零钱')
        }else toast('靠近柜台再点单')
        break
      case 'cancelOrder':
        orders.cancel()
        break
      case 'eat':
        if (orders.food) {
          world.eat()
          close()
        } else toast('手上还没有小吃')
        break
      case 'pocket':
        orders.wallet += 50
        break
      case 'take':
        {
          const c = world.crowd[+arg]
          if (!c) break
          if (locked() || orders.food) {
            if (orders.food) toast('请先吃完手中的小吃')
            return
          }
          world.take(+arg)
          desire = c.dish
          orders.last = ''
          if (c.carrying) orders.food = desire
          switchView(true)
          world.resetWalk()
        }
        break
    }
    refresh()
  }
  function replace(id: string, html: string) {
    const el = $(id)
    if (el && el.dataset.prev !== html) {
      el.innerHTML = html
      el.dataset.prev = html
    }
  }
  function refresh() {
    replace('district', world.walking ? district(world.player) : '武汉 · 南湖校区')
    const s = find()
    replace('engine', '<i></i>本地厨房' + icon('ChevronRight'))
    const minutes = Math.floor(clock)
    replace(
      'light',
      icon(world.night ? 'Moon' : 'Sunset') +
        '<b>' +
        Math.floor(minutes / 60) +
        ':' +
        String(minutes % 60).padStart(2, '0') +
        '</b>',
    )
    if (world.walking) {
      const n = nearby(),
        state = orders.purchase
          ? '等餐 · ' + progress(orders.jobs.get(orders.purchase))
          : orders.food
            ? '拿着 ' + orders.food
            : orders.last
              ? '吃过 ' + orders.last
              : '想吃 ' + desire
      replace(
        'walk',
        `<div><strong>${esc(world.eating ? '正在品尝 ' + orders.food : state)}</strong><small>零钱 ¥${orders.wallet}</small></div>
 ${orders.wallet < 32 ? btn('pocket', 'HandCoins', '', '', '领 ¥50 零用钱') : ''}
 ${orders.food ? btn('eat', 'Utensils', '品尝', 'active') : orders.purchase ? btn('cancelOrder', 'X','取消等餐') : btn('order', 'Utensils', n ? '点单' : '去最近摊位', 'active')}
 ${btn('places', 'Map', '', '', '逛逛南湖')}${btn('first', world.first ? 'Camera' : 'Eye', world.first ? '第三人称' : '第一人称')}`,
      )
    }
    if (page === 'inspect' && s) {
      replace(
        'inspect',
        world.walking
          ? (orders.missed?.key===s.key&&!orders.purchase&&orders.menu(s).some(d=>d.name===orders.missed?.dish.name)?
          '<div class="ticket"><strong>'+esc(orders.missed.dish.name)+' · 未出餐</strong><p>上一单未扣款，重做好再收 ¥'+orders.missed.dish.price+'。</p>'+
            btn('remake','ChefHat',canOrder(s)?'请师傅重做':'靠近柜台再重做','wide primary')+
            '<small>订单号　'+esc(orders.missed.record.task_id)+'</small></div>':'')+
          '<h3>今天吃什么</h3>' +
              orders
                .menu(s)
                .map((d, i) =>
                  btn(
                    'buy:' + i,
                    null,
                    d.name + '　¥' + d.price + '　' + (!canOrder(s) ? '走近' : '购买'),
                    'line',
                  ),
                )
                .join('')
          : btn('visit:' + s.key, 'Footprints', '去这里买小吃', 'wide primary'),
      )
      replace('ticket', ticketView(orders, s))
    }
    if (page === 'manage') {
      replace(
        'stats',
        `<div class="ticket"><strong>营业额　¥${orders.revenue}</strong><p>${history.value.length} 辆摊车 · 1 间门面 · 自动出餐 ${orders.serving} / ${orders.total} 单 · 师傅另补做 ${orders.remade} 单</p><small>亲手出餐 ${trip.data.sales} 份 · 收入 ¥${trip.data.earned} · 成本 ¥${trip.data.cost}<br>净收入 ¥${trip.data.earned-trip.data.cost} · 口碑 ${trip.data.rep} · 摊车 Lv.${trip.data.level}<br>累计损耗 ${trip.data.waste} 份 · 离队 ${trip.data.lost} 人</small></div>`,
      )
      replace(
        'list',
        plots()
          .map(
            (b) =>
              `<button class="line" data-action="focus:${b.key}">${esc(nameOf(b))}<small>${esc(progress(orders.jobs.get(b.key)))}</small></button>`,
          )
          .join(''),
      )
    }
  }
  $('hud').addEventListener('click', (e) => {
    const id = (e.target as Element).closest('button')?.dataset.action
    if (!id) return
    if (id.startsWith('poi:') || id.startsWith('photo:')) {
      if (locked()) return
      close()
      const target = destination(id)
      if (id.startsWith('photo:')) {
        switchView(true, true)
        if (target.name.includes('夜景') !== world.night) action('night')
      }
      world.visit(target)
      toast(target.name)
    } else if (id.startsWith('place:')) {
      close()
      const i = Number(id.slice(6))
      if (locked()) return
      if ((i === 13 || i === 23) && world.walking) switchView(false)
      world.visit(places[i])
      if (i === 2) inspect(diner)
      if (i === 1 && !world.walking) world.focus()
    } else if (id.startsWith('visit:')) {
      const s = find(id.slice(6))
      if (!s) return
      switchView(true)
      world.approach(s)
      inspect(s)
    } else action(id)
  })
  const file = $<HTMLInputElement>('import')
  file.onchange = async () => {
    try {
      const f = file.files?.[0]
      if (f) {
        if (f.size > 100000) throw Error()
        commit(decode(await f.text()))
      }
    } catch {
      toast('布局文件无效，原街区已保留')
    } finally {
      file.value = ''
    }
  }
  const input = bindInput({
    canvas,
    world,
    orders,
    find,
    open,
    close,
    inspect,
    begin,
    updateGhost,
    place,
    action,
    get draft() {
      return draft
    },
    get snap() {
      return snap
    },
  })
  await world.extra.ready
  bootPhase('点亮教室和路灯',3)
  await paint()
  const shaders=await prepareGPU(world,bootPhase)
  world.scene.userData.shaders=shaders
  const trip = excursions({
    input,
    world,
    orders,
    switchView,
    close,
    locked,
    plots,
    toast,
    blockedUI: () => !!page || !!draft, inspect, action,
    isPaused:()=>paused,
    setTime: (t: number,transition=false) => {
      clock = t
      if(!transition)world.setHour(t)
    },
  })
  switchView(true)
  world.visit({...places[35],walk:[-123,-10.7,0],pitch:.082})
  toast(matchMedia('(pointer: coarse)').matches ? '下课啦！按方向键走，拖动画面转头' : '下课啦！  WASD 移动　拖动看四周　F 互动')
  let time = performance.now(),
    last = 0
  function frame(now: number) {
    const real = Math.max(0, Math.min(0.09, (now - time) / 1000))
    time = now
    const dt = paused ? 0 : real * speed
    clock += dt / 6
    if (clock >= 1440) clock = 1020
    world.setHour(clock,paused?0:real)
    const active = world.walking ? world.nearest().key : 'stall-3'
    orders.update(dt, plots(), selected || active)
    const scene = trip.update(paused ? 0 : real, clock)
    world.draw(dt, scene || paused ? 0 : real, scene)
    updatePins(!!page || !!draft)
    if (now - last > 170) {
      refresh()
      last = now
    }
    requestAnimationFrame(frame)
  }
  refresh()
  world.draw(0, 0)
  performance.mark('可以游玩')
  const opening=$('loading')
  opening.classList.add('entering')
  opening.inert=true
  window.setTimeout(()=>opening.remove(),460)
  requestAnimationFrame(frame)
}
setup()
start().catch((e) => {
  console.error(e)
  $('loading').innerHTML =
    '无法进入街区，请检查资源是否加载完成，并确认浏览器支持 WebGL 2。' + btn('retry', 'RotateCw', '重试', 'primary')
  $('loading').querySelector('button')!.onclick = () => location.reload()
})
