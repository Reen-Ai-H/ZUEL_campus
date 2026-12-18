import { at, deck, layers } from './survey.ts'
const road = (name, e) => layers.roads.find((r) => r.name === name && Math.abs(r.pts[0][0] - e) < 0.1).pts
export const avenue = [
  [-26, -40],
  [4.19, -39.99],
  [161.6, -38.13],
  ...road('中南大道', 162.94),
  [818.9, 19.8],
  [851.85, 20],
  [851.85, 38.06],
  [852.4, 60],
]
// Parametrize in metres so a long straight and a short turn travel at the same speed.
export const course = [
  [-14.8,-39.996],
  ...avenue.slice(1, -3),
  [850, 20],
  [852, -2],
  [856, -44],
  [847.2, -70],
  [840.4,-105],
  [826, -170],
  [816, -234],
  ...road('中原大道', -24.67).slice(0, 24).reverse(),
  [-91.26, -268.75],
  ...road('中原大道', -214.94).slice(0, -1).reverse(),
  [-223.26, -280.05],
  [-265, -285],
  [-301.23, -289.63],
  ...road('中原大道', -301.23).slice(1),
  ...road('中原大道', -570.49).slice(0, -1).reverse(),
  [-549, 42],
  [-471, 42],
  [-403, 41],
  [-335, 38],
  [-295, 33],
  [-262, 24],
  [-238, 14],
  [-217, 0],
  [-209, -8.95],
  [-204, -15.59],
  [-27, -15.45],
  [-26, -40],
  [-14.8,-39.996],
]
// Round corners with quadratic transitions contained within the roadway.
function track(path) {
  const pts = [],
    dist = []
  let total = 0
  function add(p) {
    const { x, z } = at(...p),
      q = pts.at(-1)
    if (q) total += Math.hypot(x - q.x, z - q.z)
    pts.push({ x, z })
    dist.push(total)
  }
  path.forEach((p, i) => {
    if (!i || i === path.length - 1) return add(p)
    const near = (b) => {
      const f = Math.min(0.4, 8 / Math.hypot(b[0] - p[0], b[1] - p[1]))
      return p.map((x, k) => x + (b[k] - x) * f)
    }
    const a = near(path[i - 1]),
      b = near(path[i + 1])
    for (let j = 0; j <= 6; j++) {
      const t = j / 6
      add(p.map((x, k) => a[k] * (1 - t) ** 2 + 2 * x * t * (1 - t) + b[k] * t * t))
    }
  })
  function loc(d) {
    let lo = 0,
      hi = dist.length - 1
    while (hi - lo > 1) {
      const m = (lo + hi) >> 1
      if (dist[m] < d) lo = m
      else hi = m
    }
    const a = pts[lo],
      b = pts[hi],
      f = Math.min(1, Math.max(0, (d - dist[lo]) / (dist[hi] - dist[lo] || 1)))
    return { x: a.x + f * (b.x - a.x), z: a.z + f * (b.z - a.z) }
  }
  return Object.assign(
    (d, lane = 0) => {
      const p = loc(d),
        a = loc(d - 2),
        b = loc(d + 2),
        angle = Math.atan2(b.x - a.x, b.z - a.z)
      p.x += Math.cos(angle) * lane
      p.z -= Math.sin(angle) * lane
      return { ...p, y: deck(p), angle }
    },
    { lengthM: total },
  )
}
export const position = track(course),
  commute = track(avenue)
export const stops = [
  [190, '明理路'],
  [512, '南湖会堂'],
  [818, '九孔桥'],
  [1090, '文澜楼'],
  [1675, '中原大道'],
  [2040, '青云桥'],
  [2640, '南湖弯道'],
  [position.lengthM - 248, '环湖公寓'],
  [position.lengthM, '文泰楼'],
]
export const bumps = [133, 364, 748, 1020, 1540, 1900, 2530, position.lengthM - 318]
export const risk = (speed) => Math.max(0, Math.min(0.93, (speed - 6) * 0.105))
