import { markets, marketAt } from './survey.ts'
import { outside } from './geography.ts'
export type Point = { x: number; z: number }
export interface Plot extends Point {
  key: string
  id: string
  r: number
  title?: string
  color?: string
}
export const diner: Plot = { key: 'shop', id: 'shouzhuafan', title: '新疆手抓饭', x: 0, z: -8.95, r: 0 }
export const initial: Plot[] = [
  'lengmian',
  'malatang',
  'tea',
  'jitui',
  'jianbing',
  'meihuagao',
  'youyu',
  'shengjian',
  'tea',
  'bbq',
  'jitui',
  'jianbing',
  'shengjian',
  'malatang',
].map((id, i) => ({
  key: 'stall-' + i,
  id,
  x: i < 8 ? (i - 3.5) * 5.1 : [-19, -13, -7, 6, 12, 19][i - 8],
  z: i < 8 ? -3.7 : 4.65,
  r: i < 8 ? 0 : Math.PI,
}))
export const length = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.z - b.z)
export function counter(s: Plot, dist = 1.82) {
  return { x: s.x + Math.sin(s.r) * dist, z: s.z + Math.cos(s.r) * dist }
}
export function extents(s: Plot) {
  const c = Math.abs(Math.cos(s.r)),
    t = Math.abs(Math.sin(s.r))
  return { x: c * 1.8 + t * 1.3, z: c * 1.3 + t * 1.8 }
}
export function intersects(a: Plot, b: Plot) {
  const p = extents(a),
    q = extents(b)
  return Math.abs(a.x - b.x) < p.x + q.x + 0.16 && Math.abs(a.z - b.z) < p.z + q.z + 0.16
}
// The editor reserves a symmetric plot for all possible canopies. A person on
// foot walks up to the actual counter or behind its owner. In particular the
// east pavement needs a full half-metre navigation cell between tree pits and
// the vendor. Keep the conservative reservation for validating saved layouts.
export function blocked(p: Point, list: Plot[], margin = 0.28, reserve = false) {
  if (outside(p, margin)) return true
  return list.some((s) => {
    if (s.key === diner.key)
      return p.x < 0.78 + margin && p.x > -3.37 - margin && p.z < -8 + margin && p.z > -12.78 - margin
    const dx=p.x-s.x,dz=p.z-s.z
    if(Math.abs(dx)>1.801+margin||Math.abs(dz)>1.801+margin)return false
    if(reserve){
      const v = extents(s)
      return Math.abs(dx) < v.x + margin && Math.abs(dz) < v.z + margin
    }
    const c=Math.cos(s.r),t=Math.sin(s.r)
    const side=dx*c-dz*t,front=dx*t+dz*c
    if(front<-.91-margin||front>1.132+margin)return false
    if(Math.abs(side)<1.388+margin)return true
    // The optional returnable cartons sit by the rear left corner.
    return side<0&&side> -1.681-margin&&front>-.285-margin&&front<.682+margin
  })
}
export function invalid(s: Plot, list: Plot[]) {
  const v = extents(s)
  const zone = marketAt(s, v.x, v.z)
  if (!zone) return '请放在摊位区内'
  if (zone !== markets[0])
    for (const dx of [-v.x, 0, v.x])
      for (const dz of [-v.z, 0, v.z])
        if (outside({ x: s.x + dx, z: s.z + dz }, 0.17)) return '请避开建筑和围栏'
  const others = list.filter((b) => b.key !== s.key)
  if (others.some((b) => intersects(s, b))) return '和其他摊位重叠了'
  if (
    (zone === markets[0] && Math.abs(counter(s).z) > 7.58) ||
    blocked(counter(s), others, .28, true) ||
    [...others, diner].some((b) => blocked(counter(b), [s], .28, true))
  )
    return '请留出取餐空间'
  return ''
}
export function parseLayout(raw: string, ids: string[]): Plot[] {
  const a: Plot[] = JSON.parse(raw),
    seen = new Set<string>()
  if (!Array.isArray(a) || a.length > 72) throw Error('布局格式不正确')
  for (const s of a) {
    if (
      !s ||
      !ids.includes(s.id) ||
      typeof s.key !== 'string' ||
      !/^[-\w]{1,60}$/.test(s.key) ||
      s.key === diner.key ||
      seen.has(s.key) ||
      ![s.x, s.z, s.r].every(Number.isFinite) ||
      s.r % (Math.PI / 2) !== 0 ||
      (s.title !== undefined && (typeof s.title !== 'string' || s.title.length > 10)) ||
      (s.color !== undefined && !/^#[0-9a-f]{6}$/i.test(s.color)) ||
      invalid(s, a)
    )
      throw Error('布局包含无效摊位')
    seen.add(s.key)
  }
  return a
}
export class History {
  past: Plot[][] = []
  future: Plot[][] = []
  value: Plot[]
  constructor(list: Plot[]) {
    this.value = list
  }
  commit(next: Plot[]) {
    this.past.push(this.value)
    this.past = this.past.slice(-80)
    this.value = next
    this.future = []
  }
  undo() {
    const v = this.past.pop()
    if (v) {
      this.future.push(this.value)
      this.value = v
    }
  }
  redo() {
    const v = this.future.pop()
    if (v) {
      this.past.push(this.value)
      this.value = v
    }
  }
}
