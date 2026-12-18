import type { Plot } from './layout.ts'
import { recipes } from './recipes.js'
export type Dish = { name: string; price: number }
export interface Info {
  stalls: { id: string; name: string; dishes: Dish[] }[]
}
interface Ticket {
  task_id: string
  order: { dish: string }
  calls: { tool: string; obs: string; tick: number }[]
  outcome: 'served' | 'failed'
  charged: number
  price: number
}

// Automatic stalls share the main dishes and prices with the cooking game.
const extras: Record<string, Dish> = {
  bbq: { name: '烤豆皮', price: 6 },
  tea: { name: '芒果冰沙', price: 12 },
  tiaopi: { name: '烤豆干', price: 6 },
  jitui: { name: '蜜汁鸡翅', price: 7 },
  danroubao: { name: '芝士蛋肉堡', price: 9 },
  meihuagao: { name: '芋泥麻糍', price: 9 },
}
export const kitchen: Info = {
  stalls: Object.values(recipes).map(({ id, dish, price }) => ({
    id,
    name: dish,
    dishes: [{ name: dish, price }, ...(extras[id] ? [extras[id]] : [])],
  })),
}

function prepare(item: Dish, serial: number): Ticket {
  const { name, price } = item
  return {
    task_id: '南湖-' + serial,
    order: { dish: name },
    calls: [
      { tool: 'check_recipe_book', obs: '确认订单：' + name, tick: 1 },
      { tool: 'fetch_ingredient', obs: '备好一份食材', tick: 2 },
      { tool: 'use_station', obs: '正在制作' + name, tick: 4 },
      { tool: 'serve_order', obs: '餐点已备好，请取餐！', tick: 6 },
    ],
    outcome: 'served',
    charged: price,
    price,
  }
}
export interface Job {
  ticket?: Ticket
  index: number
  wait: number
  pending: boolean
  complete: boolean
  player: boolean
  arriving?: boolean
  assigned?: boolean
  remake?: Dish
  error?: string
}
export const verbs: Record<string, string> = {
  inspect_storage: '查库存',
  check_recipe_book: '查菜谱',
  check_substitutes: '找替代',
  fetch_ingredient: '取食材',
  use_station: '烹饪',
  serve_order: '出餐',
  reject_order: '拒单',
  substitute: '替换食材',
}
const replating = ['inspect_storage','fetch_ingredient','use_station','serve_order']
export function current(j?: Job) {
  if(j?.remake)return {tool:replating[j.index],obs:'',args:{},tick:0,flag:null}
  return j?.ticket?.calls[j.index]
}
export function result(t: Ticket) {
  return t.outcome === 'served' ? '已出餐' : '未能出餐'
}
export function progress(j?: Job) {
  if (!j) return '等候点单'
  if (j.error) return j.error
  if(j.remake)return j.complete?'已补做':(['重新备餐','准备食材','师傅掌勺','装好交给你'][j.index]||'师傅接单')
  if (!j.ticket) return '正在接单'
  if (j.complete) return result(j.ticket)
  const tool = current(j)?.tool
  return tool ? verbs[tool] || tool : '核对订单'
}
export class Orders {
  info: Info
  private serial = 0
  jobs = new Map<string, Job>()
  manual=''
  wallet = 100
  food = ''
  purchase = ''
  missed?: { key:string;dish:Dish;record:Ticket }
  remade=0
  serving = 0
  revenue = 0
  total = 0
  last = ''
  notify: (s: string) => void
  constructor(info: Info, notify: (s: string) => void) {
    this.info = info
    this.notify = notify
  }
  menu(s: Plot) {
    return this.info.stalls.find((x) => x.id === s.id)?.dishes ?? []
  }
  cancel() {
    if(!this.purchase)return
    this.jobs.delete(this.purchase)
    this.purchase=''
    this.notify('已取消订单，没有扣款')
  }
  remake(s:Plot) {
    const last=this.missed
    if(!last || last.key!==s.key||this.purchase||this.food)return false
    const dish=this.menu(s).find(d=>d.name===last.dish.name)
    if(!dish||dish.price>this.wallet)return false
    const j:Job={index:0,pending:false,player:true,wait:.68,complete:false,remake:dish}
    this.purchase=s.key
    this.jobs.set(s.key,j)
    this.notify('师傅接手重做，出餐时付 ¥'+dish.price)
    return true
  }
  request(s: Plot, dish?: Dish) {
    const menu = this.menu(s)
    const item = dish
      ? menu.find((option) => option.name === dish.name)
      : menu[Math.floor(Math.random() * menu.length)]
    if (!item) return this.notify('暂时没有这道菜')
    const player = !!dish
    if (player) {
      if (this.purchase || this.food) return this.notify('先取餐或吃完手中的小吃')
      if (this.wallet < item.price) return this.notify('余额不足，可以在行人面板领取零用钱')
      this.missed=undefined
      this.purchase = s.key
    }
    this.jobs.set(s.key, {
      index: -1, pending: false, player, wait: 0.35, complete: false,
      ticket: prepare(item, ++this.serial),
    })
  }
  update(dt: number, plots: Plot[], priority: string) {
    if (!dt) return
    const wanted = new Set(plots.map((p) => p.key))
    if(this.purchase&&!wanted.has(this.purchase))this.cancel()
    if(this.missed&&!wanted.has(this.missed.key))this.missed=undefined
    for (const key of this.jobs.keys()) if (!wanted.has(key)) this.jobs.delete(key)
    let started = 0
    // Give every stand a first turn before recycling completed tickets.
    const rank = (s: Plot) => (s.key === priority ? -Infinity : (this.jobs.get(s.key)?.wait ?? -10000))
    const queue = plots.filter(s=>s.key!==this.manual).sort((a, b) => rank(a) - rank(b))
    for (const s of queue) {
      const j = this.jobs.get(s.key)
      if (!j || j.complete) {
        if (j) j.wait -= dt
        if ((!j || j.wait <= 0) && started < 5) {
          void this.request(s)
          started++
        }
        continue
      }
      if(j.remake){
        j.wait-=dt
        if(j.wait<=0){
          j.index++
          if(j.index<4)j.wait=[0,1.14,2.56,.71][j.index]
          else {
            j.complete=true;j.wait=4.8
            this.purchase=''
            this.missed=undefined
            this.food=j.remake.name
            this.wallet-=j.remake.price
            this.remade++
            this.notify('师傅做好了'+this.food+'，按 E 品尝')
          }
        }
        continue
      }
      if (j.arriving || !j.ticket || (j.pending && j.index + 1 >= j.ticket.calls.length)) continue
      j.wait -= dt
      if (j.wait > 0) continue
      const t = j.ticket
      if (++j.index < t.calls.length) {
        const tick = t.calls[j.index].tick - (t.calls[j.index - 1]?.tick ?? 0)
        j.wait = 0.9 * Math.max(1, tick)
      } else {
        j.complete = true
        j.wait = 3.5
        this.total++
        this.revenue += t.charged
        if (t.outcome === 'served') this.serving++
        if (j.player) {
          this.purchase = ''
          if (t.outcome === 'served') {
            this.food = t.order.dish
            this.wallet -= t.charged
            this.notify('拿到' + this.food + '啦，按 E 品尝')
          } else {
             const dish=this.menu(s).find(d=>d.name===t.order.dish)
             if(dish)this.missed={key:s.key,dish,record:t}
             this.notify('厨房没能出餐，未扣款。可以请师傅重做')
          }
        }
      }
    }
  }
}
