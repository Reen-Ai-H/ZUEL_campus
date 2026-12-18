import marketPlan from './marketPlan.json' with {type:'json'}
import {courtWalls,entranceFixtures} from './wentai.ts'
import type { Point } from './layout.ts'
import {
  bounds,
  bridges,
  campusBuildings as buildings,
  nine,
  extent,
  dist2,
  inside,
  gates,
  layers,
  walls,
  zoneRail,
  bays,
  diagonal,
  standsOutside,
  laneLots,
  en,
  type XY,
} from './survey.ts'

// 每个格子只查相交的轮廓，避免每步扫描整张图。
type Shape = { pts: XY[]; solid: boolean; pad: number }
const cells = new Map<number, Shape[]>()
const tile = (v: number) => Math.floor(v / 20)
function add(pts: XY[], solid = true, pad = 0) {
  const box = extent(pts)
  const obj = { pts, solid, pad }
  for (let i = tile(Math.max(-720, box.left - pad - 1)); i <= tile(Math.min(1170, box.right + pad + 1)); i++)
    for (
      let j = tile(Math.max(-470, box.bottom - pad - 1));
      j <= tile(Math.min(670, box.top + pad + 1));
      j++
    ) {
      const key = i * 1000 + j
      if (!cells.has(key)) cells.set(key, [])
      if (pts.length > 20) {
        // 裁掉不与当前格相交的水岸线，避免内陆每一步都遍历整个南湖外圈。
        const nearby = pts.filter(
          (a, k) => dist2(i * 20 + 10, j * 20 + 10, a, pts[(k + 1) % pts.length]) < 17 ** 2,
        )
        if (!nearby.length && !inside(i * 20 + 10, j * 20 + 10, pts)) continue
      }
      cells.get(key)!.push(obj)
    }
}
const water = new Set(layers.water.map((w) => w.poly))
for(const b of buildings)add(b.id.startsWith('r3325494')?courtWalls(b.poly):b.poly)
for(const w of layers.water)add(w.poly)
for(const fixture of entranceFixtures)add(fixture)
for (const line of [...walls.map((o) => o.pts), ...zoneRail])
  for (let i = 1; i < line.length; i++) add(line.slice(i - 1, i + 1), false, 0.11)
for (const b of bays) {
  const a = b.face,
    c = a + b.side * 6
  add([
    [a, b.u],
    [a, b.v],
    [c, b.v],
    [c, b.u],
  ])
}
const rect = (a: number, b: number, c: number, d: number) =>
  add([
    [a, b],
    [a, d],
    [c, d],
    [c, b],
  ])
// 重点地标的外挑基座与门廊超过底图轮廓。
function plinth(e:number,n:number,angle:number,w:number,d:number){
  const c=Math.cos(angle),s=Math.sin(angle)
  add([[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j])=>[e+(j*d*c-i*w*s)*.5,n+(i*w*c+j*d*s)*.5]))
}
plinth(858,77,-.2,8.55,8.55)
// Lift footprints. The boarding animation uses the open doors only during the ride.
plinth(-21,-34,0,3.73,3.17)
rect(10.385,6.26,11.99,12.15)
for(const sign of [-1,1])plinth(bays[0].face+1.37,(bays[0].u+bays[0].v)*.5+sign*2.21,0,1.98,1.047)
plinth(852,57,0,3.73,3.17)
function entry(e:number,n:number,angle:number,width:number,depth:number,offset=0) {
  plinth(e+Math.cos(angle)*(depth*.5-.1)-Math.sin(angle)*offset,
         n+Math.sin(angle)*(depth*.5-.1)+Math.cos(angle)*offset,
         angle,width,depth+.2)
}
entry(870.415,86.82,-1.832,28,1.14)
entry(870.415,86.82,-1.832,11.34,2.01)
entry(870.415,86.82,-1.832,5.98,4.31,-6.112)
entry(870.415,86.82,-1.832,4.16,5,7.54)
entry(852.67,-69.84,2.9282,18.9,1.51)
entry(852.67,-69.84,2.9282,10.8,3.22)
for (const { n, e, sign } of laneLots) rect(e, n - 2.38, e - sign * 3.75, n + 2.38)
// 新疆手抓饭的吧台右侧是入口，留出桌子之间的通道。
// The actual party walls leave four pedestrian lanes, 3.0 or 3.2 m wide.
// Use the same storefront survey as the Blender export. A continuous row
// rectangle used to block each signed alley despite its visible opening.
for(const frontage of marketPlan){
  if(!['west','east'].includes(frontage.zone)||frontage.trade==='diner')continue
  const edge=frontage.z-5.5,mid=frontage.x+69
  rect(edge,mid-frontage.w/2,edge-frontage.orient*frontage.depth,mid+frontage.w/2)
}
rect(-21.5, 65.66, -18.19, 72.34)
rect(-18.19, 65.66, -13.5, 69.78)
rect(-18.19, 70.97, -13.5, 72.34)
rect(-156, 5, -7, 12)
rect(28, 481, 38, 491)
rect(46, 481, 56, 491)
rect(-113.4, 50, -68.7, 51.7)
for (const { e, n } of standsOutside) rect(e - 0.58, n - 1.08, e + 0.57, n + 1.08)
for (const { e, n, angle } of diagonal) {
  const c = Math.cos(angle),
    s = Math.sin(angle)
  add(
    [
      [-1.55, -0.83],
      [1.55, -0.83],
      [1.55, 1],
      [-1.55, 1],
    ].map(([x, z]) => [e + z * c - x * s, n + x * c + z * s]),
  )
}
export function outside(p: Point, margin: number) {
  const { x, z } = p
  if (x < bounds.south || x > bounds.north || z < bounds.west || z > bounds.east) return true
  for (const g of gates)
    if (Math.abs(x-g.x)<1.312+margin&&Math.abs(z-g.z)<=g.lanes+.735+margin) {
       const d=(z-g.z+g.lanes)%2-1
       return Math.abs(z-g.z)>g.lanes||d<-.502+margin||d>.831-margin
    }
  const [e, n] = en(p)
  // 只在桥面范围放开水面。每边的实体立柱与矮栏仍然挡住行人。
  let crossing = false
  if ((n < -248 && n > -350 && e > -225 && e < -14) || (e > 730 && e < 820))
    for (const bridge of [...bridges, nine]) {
      const [a, b] = bridge.pts
      const dx = b[0] - a[0],
        dy = b[1] - a[1],
        len = Math.hypot(dx, dy)
      const t = ((e - a[0]) * dx + (n - a[1]) * dy) / len
      if (t < -0.4 || t > len + 0.4) continue
      const d = Math.abs((e - a[0]) * dy - (n - a[1]) * dx) / len
      if (Math.abs(d - (bridge===nine?7.685:bridge.width / 2)) < 0.21 + margin) return true
      if (d < bridge.width / 2) crossing = true
    }
  const rows = cells.get(tile(e) * 1000 + tile(n))
  if (!rows) return false
  for (const { pts, solid, pad } of rows) {
    if (crossing && water.has(pts)) continue
    if (solid && inside(e, n, pts)) return true
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      if (dist2(e, n, pts[i], pts[j]) < (pad + margin) ** 2) return true
    }
  }
  return false
}
