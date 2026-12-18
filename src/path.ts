import { blocked, length, type Plot, type Point } from './layout.ts'
import { bounds } from './survey.ts'
const width = (bounds.north - bounds.south) * 2 + 1,
  height = (bounds.east - bounds.west) * 2 + 1
const ox = -bounds.south * 2,
  oz = -bounds.west * 2
const clamp = (n: number, m: number) => Math.max(0, Math.min(m - 1, n))
const cell = (p: Point) =>
  clamp(Math.round(p.x * 2) + ox, width) + clamp(Math.round(p.z * 2) + oz, height) * width
const center = (i: number) => ({ x: ((i % width) - ox) / 2, z: (Math.floor(i / width) - oz) / 2 })
const offsets = [1, -1, width, -width, width + 1, width - 1, 1 - width, -width - 1]
// 用到的半米格才检测碰撞。摆摊后仅丢弃动态障碍缓存。
const terrain = new Uint8Array(width * height)
type Visit = { id: number; cost: number; score: number; from?: Visit }
function push(q: Visit[], v: Visit) {
  let i = q.length
  while (i > 0) {
    const parent = (i - 1) >> 1
    if (q[parent].score <= v.score) break
    q[i] = q[parent]
    i = parent
  }
  q[i] = v
}
function pop(q: Visit[]) {
  const top = q[0],
    tail = q.pop()!
  if (q.length) {
    let i = 0
    while (i * 2 + 1 < q.length) {
      let j = i * 2 + 1
      if (j + 1 < q.length && q[j + 1].score < q[j].score) j++
      if (q[j].score >= tail.score) break
      q[i] = q[j]
      i = j
    }
    q[i] = tail
  }
  return top
}
export function walkMap(plots: Plot[], furniture?: (p: Point) => boolean) {
  const zones = new Set<number>()
  for (const p of plots)
    for (let i = -1; i <= 1; i++)
      for (let j = -1; j <= 1; j++) zones.add((Math.floor(p.x / 8) + i) * 1000 + Math.floor(p.z / 8) + j)
  const dynamic = new Map<number, boolean>()
  function open(i: number) {
    if (i < 0 || i >= terrain.length) return false
    if (terrain[i] === 0) terrain[i] = blocked(center(i), [], 0.33) ? 2 : 1
    if (terrain[i] === 2) return false
    const p = center(i)
    if (furniture?.(p)) return false
    if (!zones.has(Math.floor(p.x / 8) * 1000 + Math.floor(p.z / 8))) return true
    if (!dynamic.has(i)) dynamic.set(i, !blocked(p, plots, 0.33))
    return dynamic.get(i)!
  }
  function closest(p: Point) {
    const base = cell(p)
    if (open(base)) return base
    let best = Infinity,
      chosen = -1
    for (let r = 1; r <= 400 && r / 2 < best + 1; r++) {
      for (let j = -r; j <= r; j++)
        for (const k of [
          base + j * width + r,
          base + j * width - r,
          base + r * width + j,
          base - r * width + j,
        ]) {
          if (!open(k)) continue
          const d = length(center(k), p)
          if (d < best) {
            best = d
            chosen = k
          }
        }
    }
    return chosen
  }
  function route(a: Point, b: Point, budget = 260000) {
    const start = closest(a),
      end = closest(b)
    if (start < 0 || end < 0) return []
    const queue: Visit[] = [{ id: start, cost: 0, score: 0 }],
      costs = new Map([[start, 0]])
    const ex = end % width,
      ez = Math.floor(end / width)
    while (queue.length && costs.size < budget) {
      const node = pop(queue),
        k = node.id
      if (k === end) {
        const path: Point[] = []
        for (let v: Visit | undefined = node; v; v = v.from) path.push(center(v.id))
        return path.reverse()
      }
      if (node.cost !== costs.get(k)) continue
      for (const d of offsets) {
        const j = k + d,
          diag = Math.abs(d) !== 1 && Math.abs(d) !== width
        const cost = node.cost + (diag ? Math.SQRT2 : 1)
        if ((costs.get(j) ?? Infinity) <= cost || Math.abs((k % width) - (j % width)) > 1 || !open(j))
          continue
        if (diag && (!open(k + Math.sign(d) * width) || !open(j - Math.sign(d) * width))) continue
        const dx = Math.abs((j % width) - ex),
          dz = Math.abs(Math.floor(j / width) - ez)
        costs.set(j, cost)
        push(queue, {
          id: j,
          cost,
          score: cost + 1.45 * (Math.max(dx, dz) + 0.414 * Math.min(dx, dz)),
          from: node,
        })
      }
    }
    return []
  }
  return { route, safe: (p: Point) => center(Math.max(0, closest(p))) }
}
