import {entryGrade} from './wentai.ts'
import east from './east.json' with { type: 'json' }
import source from './atlas.json' with { type: 'json' }
import type { Point } from './layout.ts'
export const layers = source.layers
export type XY = number[]
// 查看器 [东,北] 转 Three.js [北,高,东]。旧存档仍以王牌区手抓饭店前为原点。
export const at = (e: number, n: number): Point => ({ x: n - 69, z: e + 5.5 })
export const xy = ([e, n]: XY) => at(e, n)
export const en = ({ x, z }: Point) => [z - 5.5, x + 69]
export const bridges = layers.roads.filter((r) => r.name === '青云桥' || r.name === '白水桥')
export const mainRoad = layers.roads.find((r) => r.id === 'w111177946')!.pts
export function eastAt(n: number) {
  const i = mainRoad.findIndex((p) => p[1] >= n)
  if (i < 1) return i === 0 ? 0 : 44
  const [e0, n0] = mainRoad[i - 1],
    [e1, n1] = mainRoad[i]
  return e0 + ((n - n0) * (e1 - e0)) / (n1 - n0)
}
export const gates = [
  { name: '西北1门', area: '小吃街', ...at(layers.gates[0].x, layers.gates[0].y), lanes: 4 },
  { name: '西北1门', area: '环湖公寓', ...at(-204, -8), lanes: 2 },
] as const
export type Gate = (typeof gates)[number]
export const channels = (g: Gate) => Array.from({ length: g.lanes }, (_, i) => g.z - g.lanes + 1 + i * 2)
const [w, s, e, n] = source.meta.bbox
export const bounds = { south: at(w, s).x, north: at(e, n).x, west: at(w, s).z, east: at(e + 450, n).z }
export const outline = (poly: XY[]) => {
  const [a, b] = poly[0],
    last = poly[poly.length - 1]
  return last[0] === a && last[1] === b ? poly.slice(0, -1) : poly
}
// 文泰楼是同一 OSM 关系拆出的四条边，其中一条只有两个点，必须按首尾拼回。
const tai = layers.buildings.filter((b) => b.id.startsWith('r3325494'))
// 只收进推测排屋的支巷边缘。南段东侧投影店名落在连续排屋里，须给人行巷留下净宽。
function laneEdge(h: (typeof layers.rowhouses)[number]) {
  // The row ends are inferred, not surveyed doorways. Allow a usable service
  // lane between kitchen exhausts, drainpipes and the apartment windows.
  // Keep the far corners, coordinates, collision and render outline together.
  const serviceLimit:Record<string,number>={rh0001:-24.36,rh0004:-24.23,rh0052:11.65,rh0053:13.34,rh0058:13.43,rh0064:13.38,rh0072:13.26}
  const stop=serviceLimit[h.id]
  if(stop!==undefined)return {...h,poly:h.poly.map(([e,n]):XY=>[stop<0?Math.min(stop,e):Math.max(stop,e),n])}
  if (h.side !== 'E' || h.row > 5 || h.row < 1) return h
  const middle = h.poly.reduce((sum, [e, n]) => sum + e - eastAt(n), 0) / h.poly.length
  return {
    ...h,
    poly: h.poly.map(([e, n]) => [
      middle < 45 ? Math.min(e, eastAt(n) + 40.8) : Math.max(e, eastAt(n) + 49.2),
      n,
    ]),
  }
}
export const buildings = [
  ...layers.buildings.filter((b) => !tai.includes(b)),
  { ...tai[0], poly: tai.flatMap((b) => b.poly.slice(0, -1)) },
  ...layers.rowhouses.map(laneEdge),
]
export const campusBuildings = [...buildings, ...east.buildings]
export const nine = { ...east.roads.find((r) => r.name.includes('九孔桥'))!, width: 16 }
export const campusRoads = [
  ...layers.roads,
  ...east.roads.filter((r) => r.id !== nine.id),
  {
    ...nine,
    name: '文波广场',
    pts: [
      [818.9, 19.8],
      [851.85, 20],
      [851.85, 38.06],
    ],
  },
]
// Keep the driving surface, foot placement and contact patches on the same
// elevations as the actual road and plaza meshes. Register once per world.
interface Grade {poly:XY[];y:number;left:number;right:number;bottom:number;top:number}
const grades=new Map<number,Grade[]>()
const gradeBin=(m:number)=>Math.floor(m/13)
export function resetGrades(){grades.clear()}
export function addGrade(poly:XY[],y:number){
 if(y<=-.24||y>.05||poly.length<3)return
 const a={...extent(poly),y,poly}
 for(let i=gradeBin(Math.max(-722,a.left));i<=gradeBin(Math.min(1180,a.right));i++)
  for(let j=gradeBin(Math.max(-502,a.bottom));j<=gradeBin(Math.min(680,a.top));j++){
   const k=i*2048+j
   if(!grades.has(k))grades.set(k,[])
   grades.get(k)!.push(a)
  }
}
function streetY(e:number,n:number){
 if(!grades.size||Math.abs(e+5.5)<8&&Math.abs(n-69)<32)return 0
 // Feet and tyre contacts follow the measured slab tops.
 const z=e+5.5,x=n-69,depth=Math.abs(z)
 if(depth>=8&&depth<15.98){
   const sx=z<0?x:-x
   if(Math.abs(sx+18.3)<1.504||Math.abs(sx-10.6)<1.604)return .0145
 }
 if(x>-38.157&&x< -9.523&&z< -16.001&&z> -48.073)
   return Math.abs(x+20.31)<2.648&&z< -16.927?-.0005:-.008
 const candidates=grades.get(gradeBin(e)*2048+gradeBin(n))
 let y=-.24
 if(candidates)for(const s of candidates)
   if(s.y>y&&e>=s.left&&e<=s.right&&n>=s.bottom&&n<=s.top&&inside(e,n,s.poly))y=s.y
 return y
}
export function deck(p: Point) {
  const [e, n] = en(p)
  const sill=entryGrade(e,n)
  if(sill!==undefined)return sill
  return e >= 731.4 && e <= 818.9 && Math.abs(n - 20) <= 8.4
    ? 0.08 + 4.12 * Math.sin((Math.PI * (e - 731.4)) / 87.5) + (Math.abs(n-20.16+.0041*(e-731.4))>6.26?.072:0)
    : streetY(e,n)
}
export const trades = layers.shops.filter((s) => !s.name.includes('(POI)'))
export const walls = [
  // Leave a lane at the race turn and the west connector (provisional pending site footage).
  ...layers.barriers.flatMap((b) =>
    b.pts[1]?.[0] === 884.78
      ? [
          { ...b, pts: [...b.pts.slice(0, 2), [822, -227.74]] },
          { ...b, pts: [[811, -228.66], ...b.pts.slice(2)] },
        ]
      : [b],
  ),
  {
    kind: 'campus',
    height: 2.2,
    pts: [
      [-207.4, -8],
      [-206, -8],
    ],
  },
  {
    kind: 'campus',
    height: 2.2,
    pts: [
      [-202, -8],
      [-199, -8],
      [-104, -8],
      [-71, -8],
      [-6.35, -8],
    ],
  },
  {kind:'campus',height:2.2,pts:[
      [-2.65, -8],
      [-2, -8],
      [-2, -6],
    ],
  },
  { kind: 'campus', height: 2.2, pts: [[6, -6], ...layers.barriers_overlay[1].pts.slice(1)] },
]
export const zoneRail: XY[][] = []
for (let start = 10; start < 375; start += 14) {
  const end = Math.min(start + 10, 375)
  if (start < 100 && end > 37) continue // 留出存档内摆摊、取餐与穿行空间
  zoneRail.push([
    [eastAt(start), start],
    [eastAt(end), end],
  ])
}
export function inside(e: number, n: number, poly: XY[]) {
  let hit = false
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [x, y] = poly[i],
      [u, v] = poly[j]
    if (y > n !== v > n && e < ((u - x) * (n - y)) / (v - y) + x) hit = !hit
  }
  return hit
}
export function dist2(e: number, n: number, a: XY, b: XY) {
  const dx = b[0] - a[0],
    dy = b[1] - a[1]
  const f = Math.max(0, Math.min(1, ((e - a[0]) * dx + (n - a[1]) * dy) / (dx * dx + dy * dy || 1)))
  return (e - a[0] - f * dx) ** 2 + (n - a[1] - f * dy) ** 2
}
export function extent(poly: XY[]) {
  const xs = poly.map((p) => p[0]),
    ys = poly.map((p) => p[1])
  return { left: Math.min(...xs), right: Math.max(...xs), bottom: Math.min(...ys), top: Math.max(...ys) }
}
// 临街连续铺面按相邻门牌分段，避开街口。调查点重合时将第二块招牌移至楼上。
export interface Bay {
  side: number
  u: number
  v: number
  doors: typeof trades
  face: number
}
export const bays: Bay[] = []
for (const side of [-1, 1]) {
  for (const [a, b] of [
    [12, 37.9],
    [100.2, 128],
    [134, 146],
    [151, 174],
    [181, 199],
    [204, 222],
    [229, 248],
    [254, 274],
    [279, 297],
    [303, 325],
    [330, 350],
    [356, 375],
    [381, 401],
    [406, 427],
    [431, 450],
    [454, 479],
  ]) {
    const count = Math.round((b - a) / 6.4)
    for (let i = 0; i < count; i++) {
      const u = a + (i * (b - a)) / count,
        v = a + ((i + 1) * (b - a)) / count
      bays.push({ u, v, side, doors: [], face: eastAt((u + v) / 2) + 6.45 * side })
    }
  }
}
for (const shop of trades.filter((s) => s.side.length === 1 && (s.y < 38 || s.y > 100))) {
  const target = bays
    .filter((b) => b.side === (shop.side === 'W' ? -1 : 1))
    .sort((a, b) => Math.abs((a.u + a.v) / 2 - shop.y) - Math.abs((b.u + b.v) / 2 - shop.y))[0]
  target.doors.push(shop)
}
export const sideShops = trades.filter((s) => s.side.startsWith('lane'))
export const southLane = [
  '461炸鸡',
  '嘉琳餐饮店',
  '椒椒铜炉火锅鸡',
  '柳州肥姨妈',
  '红油热干面',
  '兰州清真鼎穆斯牛肉面',
  '古茗',
  '中式木薯糖水',
  '益禾堂',
  '邓师傅梅花糕',
  '猪仙人排骨',
  '這很重慶',
  'BIXU上岸',
  '方记炸鸡架',
  '现烤苕皮',
]
// 坐标均为查看器里的米。新增可摆区域避开转闸、围栏和横街行车道。
export const markets = [
  { name: '王牌区', center: at(-5.5, 69), w: 56, d: 13.2 },
  { name: '围墙北巷', center: at(-93, 2), w: 4.4, d: 124 },
  { name: '易乐源', center: at(-91, 45), w: 10, d: 38 },
  { name: '江湖区', center: at(44, 36), w: 9, d: 18 },
]
export function marketAt(p: Point, halfWidth = 0, halfDepth = 0) {
  return markets.find(
    (m) =>
      Math.abs(p.x - m.center.x) + halfWidth <= m.w / 2 && Math.abs(p.z - m.center.z) + halfDepth <= m.d / 2,
  )
}
// 支巷在调查表中是投影点。让门头贴近可见的建筑外沿，避免把字牌埋在排屋里。
export const laneLots: { e: number; n: number; sign: number; doors: typeof trades }[] = []
const houses = buildings.map((b) => ({ ...extent(b.poly), poly: b.poly }))
function usable(e: number, n: number, sign: number) {
  if (n < 14.5 || Math.abs(e - eastAt(n)) < 24) return false
  if (laneLots.some((b) => Math.abs(b.n - n) < 4.84 && Math.abs(b.e - e) < 9.1)) return false
  return !houses.some((b) => {
    const { left, right, bottom, top } = b
    if (n < bottom - 2.4 || n > top + 2.4 || e < left - 7 || e > right + 7) return false
    return [0, 2, 4.7, 6.5].some((d) => [-2.17, 0, 2.17].some((v) => inside(e + sign * d, n + v, b.poly)))
  })
}
for (const shop of sideShops) {
  const sign = shop.side === 'lane-W' ? 1 : -1
  const near = laneLots.find(
    (b) => b.sign === sign && (Math.abs(b.n - shop.y) < 5 || Math.abs(b.doors[0].y - shop.y) < 4.8),
  )
  if (near) {
    near.doors.push(shop)
    continue
  }
  let e = shop.x - 2.8 * sign,
    n = shop.y
  search: for (let radius = 0; radius < 76; radius++)
    for (let dn = -radius; dn <= radius; dn++)
      for (const direction of [sign, -sign]) {
        const x = shop.x - 2.8 * sign + (radius - Math.abs(dn)) * direction
        if (usable(x, shop.y + dn, sign)) {
          e = x
          n = shop.y + dn
          break search
        }
      }
  laneLots.push({ e, n, sign, doors: [shop] })
}
// 斜街两侧摊位共用中心和朝向。摊车长边与路缘平行，短边朝向中间通道。
export const diagonal = Array.from({ length: 36 }, (_, i) => {
  const side = i < 18 ? 1 : -1,
    e = 16 + (i % 18) * 4.35
  return { e, n: e * 0.55 + side * 3.12, angle: Math.atan2(0.55, 1) + (side * Math.PI) / 2 }
})
export const standsOutside = [
  { e: 0.66, n: 20, dish: '芝士火鸡面 · 烤冷面' },
  { e: 1.06, n: 24, dish: '铁板鱿鱼' },
]
