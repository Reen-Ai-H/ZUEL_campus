import {
  createElement,
  Store,
  Map,
  ChartNoAxesCombined,
  Save,
  ChefHat,
  Pause,
  Play,
  Maximize,
  Minimize,
  Sunset,
  Moon,
  Footprints,
  Layers,
  Undo2,
  Redo2,
  LocateFixed,
  Plus,
  Minus,
  X,
  RotateCw,
  Grid2X2,
  Check,
  Move,
  Trash2,
  Settings2,
  CircleHelp,
  Eye,
  MapPin,
  ChevronRight,
  Utensils,
  Wallet,
  Download,
  Upload,
  Route,
  Camera,
  Clock3,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  ArrowDown,
  HandCoins,
  MousePointer2,
  type IconNode,
} from 'lucide'
import { catalog } from './carts'
import { type Plot } from './layout'
import { progress, verbs, type Orders } from './orders'

const icons = {
  Store,
  Map,
  ChartNoAxesCombined,
  Save,
  ChefHat,
  Pause,
  Play,
  Maximize,
  Minimize,
  Sunset,
  Moon,
  Footprints,
  Layers,
  Undo2,
  Redo2,
  LocateFixed,
  Plus,
  Minus,
  X,
  RotateCw,
  Grid2X2,
  Check,
  Move,
  Trash2,
  Settings2,
  CircleHelp,
  Eye,
  MapPin,
  ChevronRight,
  Utensils,
  Wallet,
  Download,
  Upload,
  Route,
  Camera,
  Clock3,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  ArrowDown,
  HandCoins,
  MousePointer2,
}
type Icon = keyof typeof icons
const glyphs = new globalThis.Map<Icon, string>()
export function icon(n: Icon) {
  if (!glyphs.has(n)) glyphs.set(n, createElement(icons[n] as IconNode).outerHTML)
  return glyphs.get(n)!
}
export const $ = <E extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as E
export const esc = (s: unknown) =>
  String(s ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
export const kind = (s: Plot) => catalog.find((c) => c.id === s.id)!
export const nameOf = (s: Plot) => s.title || kind(s).name
export const btn = (id: string, n: Icon | null, label = '', cls = '', tip = label) =>
  `<button data-action="${id}" class="${cls}" title="${tip}" aria-label="${tip}">${n ? icon(n) : ''}${label ? `<span>${label}</span>` : ''}</button>`
export function setup() {
  $('hud').innerHTML = `
 <div id="brand" class="glass"><img src="./logo.svg" alt=""><div><strong>财大小吃街</strong><small>${icon('MapPin')}<span id="district">武汉 · 南湖校区</span></small></div></div>
 <div id="clock" class="glass"><button data-action="night" title="切换黄昏与夜晚" id="light">${icon('Sunset')}<b id="time">18:06</b></button><i></i>${btn('pause', 'Pause', '', '', '暂停或继续 · P')}${[1, 2, 4].map((n) => btn('speed:' + n, null, n + '×', n === 1 ? 'active' : '')).join('')}</div>
 <div id="right"><button id="engine" data-action="engine" class="glass"></button><div class="glass">${btn('help', 'CircleHelp', '', '', '操作指南')}${btn('fullscreen', 'Maximize', '', '', '全屏')}</div></div>
 <nav class="glass" id="tools">${btn('library', 'Store', '摊位')}${btn('places', 'Map', '街区')}${btn('manage', 'ChartNoAxesCombined', '经营')}${btn('save', 'Save', '存档')}</nav>
 <div id="undo" class="glass">${btn('undo', 'Undo2', '', '', '撤销')}${btn('redo', 'Redo2', '', '', '重做')}</div>
 <div id="views" class="glass">${btn('top', 'Layers', '俯瞰视角', 'active')}${btn('walk', 'Footprints', '行人视角')}</div>
 <div id="lens" class="glass">${btn('plus', 'Plus', '', '', '放大')}${btn('minus', 'Minus', '', '', '缩小')}<i></i>${btn('home', 'LocateFixed', '', '', '回到街心')}</div>
 <div id="pad" class="glass" hidden>${btn('KeyW', 'ArrowUp', '', '', '前进')}${btn('KeyA', 'ArrowLeft', '', '', '向左')}${btn('KeyS', 'ArrowDown', '', '', '后退')}${btn('KeyD', 'ArrowRight', '', '', '向右')}</div>
 <div id="walk" class="glass" hidden></div><div id="build" class="glass" hidden></div>
 <aside id="panel" hidden></aside><div id="toast" class="glass" role="status" hidden></div>
 <input type="file" id="import" accept=".json" hidden>
 `
}
export function toggle(id: string, on: boolean) {
  document.querySelector(`[data-action="${id}"]`)?.classList.toggle('active', on)
}
export function panel(title: string, content: string) {
  const box = $('panel')
  box.hidden = false
  box.innerHTML = `<header><h2>${esc(title)}</h2>${btn('close', 'X', '', '', '关闭')}</header><section>${content}</section>`
}
let timeout = 0
export function toast(s: string) {
  $('toast').textContent = s
  $('toast').hidden = false
  clearTimeout(timeout)
  timeout = window.setTimeout(() => ($('toast').hidden = true), 3200)
}
export function ticketView(orders: Orders, s: Plot) {
  const j = orders.jobs.get(s.key),
    t = j?.ticket
  if(j?.remake)return `<div class="ticket"><div class="row"><strong>${esc(j.remake.name)}</strong>¥${j.remake.price}</div>
  <p>${esc(progress(j))}</p><small>师傅补做 · 出餐后付款</small></div>`
  const heading = `<div class="row sub"><b>${icon('ChefHat')} ${esc(progress(j))}</b><small>西苑厨房</small></div>`
  if (!t) return heading + `<p>${j?.pending ? '厨房正在处理这张订单…' : '等待下一张订单'}</p>`
  const calls = t.calls.slice(0, j!.index + 1)
  return (
    heading +
    `<div class="ticket"><div class="row"><strong>${esc(t.order.dish)}</strong>¥${t.price ?? t.charged}</div>
 <small>订单号 ${esc(t.task_id)}</small></div>
 <h3>厨房记录 <small>${calls.length} 步</small></h3>
 <div class="log">${
   calls
     .slice(-4)
     .reverse()
     .map(
       (c) =>
         `<article><b>${esc(verbs[c.tool] || c.tool)}</b><small>第 ${c.tick} 秒</small><div>${esc(c.obs)}</div></article>`,
     )
     .join('') || '<p>厨师正在读订单</p>'
 }</div>
 `
  )
}
