import { shopRows, upperSigns, layouts } from '../frontages'
import { Batch, rand, pick, cream, dark, iron, wood, steel, TAU } from './batch'

const wall = ['#c9b49c', '#e4d6be', '#b8c0b5', '#d8b7a0', '#a99a89', '#dbd5c8']
const glaze = ['#465b61', '#4e6568', '#36474b', '#493f39', '#3f555a']
const foliage = ['#547739', '#9baf3e', '#789645', '#426c4b', '#6c8a33']
const warm = ['#f5be6d', '#ffda8b', '#e89e51', '#f5cb98']
const red = '#c83b25'
export function plant(b: Batch, x: number, y: number, z: number, s = 1) {
  b.cyl(x, y + 0.15 * s, z, 0.18 * s, 0.3 * s, pick(['#a45239', '#9c6241', '#ced5ba']))
  b.cyl(x, y + 0.29 * s, z, 0.204 * s, 0.063 * s, '#ca8151')
  b.cyl(x, y + 0.33 * s, z, 0.17 * s, 0.026 * s, dark)
  for (let j = 0; j < 7; j++) {
    const a = (TAU * j) / 7
    b.leaf(
      x + Math.cos(a) * 0.14 * s,
      y + (0.46 + rand() * 0.22) * s,
      z + Math.sin(a) * 0.14 * s,
      0.13 * s,
      (0.2 + rand() * 0.14) * s,
      0.13 * s,
      pick(foliage),
    )
  }
}
function ac(b: Batch, x: number, y: number) {
  b.box(x, y, -7.79, 0.85, 0.54, 0.39, '#dedbd0')
  b.cyl(x - 0.125, y, -7.582, 0.21, 0.038, iron, Math.PI / 2)
  b.cyl(x - 0.125, y, -7.551, 0.064, 0.026, steel, Math.PI / 2)
  for (let j = -3; j <= 3; j++) b.box(x - 0.125 + j * 0.052, y, -7.54, 0.016, 0.4, 0.016, steel)
  for (const dx of [-0.31, 0.31]) b.box(x + dx, y - 0.301, -7.77, 0.07, 0.052, 0.48, iron)
  b.box(x + 0.263, y + 0.137, -7.582, 0.156, 0.06, 0.02, '#957b66')
  b.rod([x + 0.45, y - 0.13, -7.86], [x + 0.62, y + 0.5, -7.94], 0.038, '#c6b39c')
}
function balcony(b: Batch, x: number, y: number, w: number) {
  b.box(x, y, -7.63, w, 0.124, 0.88, '#b6a995')
  b.box(x, y + 0.1, -7.25, w, 0.12, 0.13, '#817768')
  for (const dx of [-w / 2, w / 2]) {
    b.box(x + dx, y + 0.95, -7.63, 0.04, 0.045, 0.74, iron)
    b.box(x + dx, y + 0.51, -7.23, 0.052, 0.96, 0.052, iron)
  }
  for (const h of [0.36, 0.95]) b.box(x, y + h, -7.23, w, 0.044, 0.044, iron)
  for (let h = -w / 2 + 0.19; h < w / 2 - 0.1; h += 0.2)
    b.box(x + h, y + 0.54, -7.23, 0.028, 0.8, 0.028, iron)
  plant(b, x - w * 0.31, y + 0.06, -7.53, 0.88)
  if (rand() > 0.35) {
    b.box(x, y + 1.85, -7.53, w, 0.03, 0.03, steel)
    for (let j = 0; j < 3; j++) {
      const tx = x + w * (j - 1) * 0.23
      const c = pick(['#dee5d6', '#cb7153', '#7393a6', '#757b85', '#f0ccc0', '#e0b267'])
      b.box(tx, y + 1.5, -7.53, 0.42, 0.67, 0.043, c, 0, 0, rand() * 0.12)
      if (j !== 0) b.box(tx, y + 1.72, -7.53, 0.64, 0.21, 0.048, c)
      b.box(tx, y + 1.85, -7.53, 0.039, 0.102, 0.079, wood)
    }
  } else plant(b, x + w * 0.29, y + 0.06, -7.54, 1.3)
}
function flats(b: Batch, x: number, w: number, n: number, idx: number) {
  const color = wall[idx % wall.length],
    h = 2.72 * n,
    top = 3.65 + h
  b.box(x, 3.65 + h / 2, -11.99, w, h, 7.98, color)
  b.wall(x, 3.65 + h / 2, -7.994, w - 0.01, h, color)
  b.box(x, 3.65, -11.88, w + 0.032, 0.185, 8.45, '#afa490')
  b.box(x, top, -11.92, w + 0.09, 0.16, 8.21, '#d6c8b1')
  b.box(x, top + 0.09, -12, w - 0.08, 0.044, 7.8, '#7d7b72')
  for (const sign of [-1, 1]) {
    b.box(x + sign * (w / 2 - 0.085), top + 0.29, -12, 0.16, 0.5, 8, color)
    b.box(x, top + 0.29, -12 + sign * 3.93, w, 0.5, 0.14, color)
  }
  b.cyl(x - w / 2 + 0.115, 3.65 + h / 2, -7.91, 0.065, h, '#887f70')
  if (n >= 3) {
    b.box(x + 1.1, top + 0.95, -13.1, 2.2, 1.8, 2.45, color)
    b.box(x + 1.1, top + 1.88, -13.1, 2.4, 0.11, 2.66, '#88867b')
    b.box(x + 1.1, top + 0.87, -11.85, 0.85, 1.64, 0.055, iron)
    b.cyl(x - 1.38, top + 0.84, -10.7, 0.62, 1.48, steel)
    for (const dh of [0.28, 0.75, 1.35, 1.55]) b.cyl(x - 1.38, top + dh, -10.7, 0.643, 0.058, '#747d7a')
  }
  for (let j = 0; j < n; j++) {
    const y = 3.65 + 2.72 * j
    b.box(x, y + 0.164, -7.957, w, 0.125, 0.142, '#b8afa1')
    for (const s of [-1, 1]) {
      const wx = x + s * w * 0.237,
        ww = w * 0.33
      b.box(wx, y + 1.39, -7.945, ww + 0.19, 1.79, 0.074, '#645f54')
      b.box(wx, y + 1.39, -7.889, ww + 0.08, 1.68, 0.075, steel)
      const lit = rand() < 0.32
      b.box(wx, y + 1.39, -7.842, ww, 1.57, 0.04, lit ? pick(warm) : pick(glaze), 0, 0, 0, lit)
      for (const t of [-1, 1]) {
        b.box(wx + (t * ww) / 6, y + 1.39, -7.805, 0.046, 1.59, 0.046, steel)
        if (rand() > 0.63)
          b.box(
            wx + t * ww * 0.414,
            y + 1.39,
            -7.815,
            ww * 0.161,
            1.56,
            0.035,
            pick(['#bdb197', '#dcd0b6', '#926457', '#707677']),
          )
      }
      b.box(wx, y + 1.76, -7.796, ww, 0.043, 0.04, steel)
      b.box(wx, y + 0.517, -7.85, ww + 0.32, 0.11, 0.32, '#d4c8ac')
      if ((idx + j) % 3 === 0)
        b.box(wx, y + 2.39, -7.762, ww + 0.39, 0.061, 0.61, pick(['#5d7779', '#85685a', '#a99781']), 0, 0.195)
      if (s === 1 && (idx + j) % 2 === 0) balcony(b, wx, y + 0.176, ww + 0.57)
      else if (rand() > 0.67)
        for (let k = -4; k < 5; k++) b.box(wx + k * ww * 0.11, y + 1.37, -7.744, 0.021, 1.6, 0.023, iron)
      b.box(x + s * (w / 2 + 0.007), y + 1.39, -12, 0.025, 1.53, 1.32, pick(glaze))
      b.box(x + s * (w / 2 + 0.026), y + 1.39, -12, 0.029, 1.53, 0.07, steel)
    }
    if (rand() > 0.18) ac(b, x - 0.04, y + 0.655)
  }
}

function lantern(b: Batch, x: number, z: number, h = 2.25) {
  b.cyl(x, h + 0.41, z, 0.012, 0.35, iron)
  b.halo(x, h, z + 0.11, 1.09)
  b.orb(x, h, z, 0.232, 0.292, 0.232, '#ff5025', true)
  for (const t of [-1, 1]) {
    b.cyl(x, h + t * 0.245, z, 0.139, 0.064, '#913625')
    b.cyl(x, h + t * 0.21, z, 0.175, 0.025, '#ffcf58', 0, 0, true)
  }
  b.cyl(x, h - 0.373, z, 0.036, 0.209, red)
}
export function drinkCase(b: Batch, x: number, z: number) {
  b.box(x, 1, z, 0.84, 2, 0.72, '#e6e1d8')
  b.box(x, 1.024, z + 0.365, 0.747, 1.6, 0.031, '#53707a')
  b.box(x, 1.916, z + 0.367, 0.764, 0.139, 0.04, '#fff8d7', 0, 0, 0, true)
  for (let j = 0; j < 4; j++) {
    b.box(x, 0.288 + j * 0.378, z + 0.39, 0.75, 0.031, 0.12, steel)
    for (let k = 0; k < 5; k++) {
      const px = x + (k - 2) * 0.138,
        y = 0.435 + j * 0.378
      b.cyl(px, y, z + 0.432, 0.055, 0.237, [red, '#ffca4b', '#619768', '#7bc6c8'][j])
      b.cyl(px, y + 0.127, z + 0.432, 0.033, 0.056, cream)
    }
  }
}
function shop(b: Batch, x: number, w: number, i: number) {
  const [name, bg, fg, sub, style] = shopRows[i]
  const upper = upperSigns.get(i)
  if (upper) {
    b.box(x, 4.71, -7.35, w - 0.1, 1.31, 0.51, iron)
    b.label(x, 4.71, -7.081, w - 0.17, 1.25, upper, i === 16 ? '#342650' : '#224c45', cream, 0)
  }
  if (i % 3 !== 1) {
    const ux = x - w / 2 + 0.26
    b.box(ux, 3.973, -6.775, 0.179, 0.842, 2.08, bg)
    for (const s of [-1, 1])
      b.label(ux + s * 0.1, 3.97, -6.775, 2.04, 0.79, name, bg, fg, style, '', (s * Math.PI) / 2)
  }
  b.box(x, 3.065, -7.85, w - 0.12, 0.986, 0.457, bg)
  b.box(x, 3.57, -7.79, w - 0.01, 0.081, 0.647, iron)
  b.label(x, 3.066, -7.615, w - 0.2, 0.943, name, bg, fg, style, sub)
  b.box(x, 2.547, -7.828, w - 0.35, 0.054, 0.183, '#ffde91', 0, 0, 0, true)
  if (i === 4) for (const s of [-1, 1]) lantern(b, x + s * (w / 2 - 0.438), -7.526, 2.12)
  else if (i % 2 === 0) {
    const step = (w - 0.5) / 18
    for (let j = 0; j < 18; j++) {
      const xc = x + (j - 8.5) * step,
        c = j % 2 === 0 || i % 4 === 0 ? bg : cream
      b.box(xc, 2.355, -7.489, step, 0.084, 1.145, c, 0, 0.285)
      b.box(xc, 2.105, -6.951, step, 0.167, 0.058, c)
    }
  }
  if (i === 4) return
  b.box(x, 1.827, -13.52, w, 3.65, 4.96, '#b5987a')
  b.box(x, 1.32, -10.989, w - 0.28, 2.55, 0.113, pick(['#e4b884', '#d1c4a0', '#d1986b']))
  b.box(x, 2.632, -9.53, w - 0.219, 0.194, 3.21, '#bc9e7d')
  b.box(x, 2.47, -9.53, w - 0.94, 0.056, 0.135, '#fff2ba', 0, 0, 0, true)
  for (const s of [-1, 1]) {
    b.box(x + s * (w / 2 - 0.094), 1.826, -9.5, 0.18, 3.65, 3.22, '#c7b7a1')
    b.box(x + s * (w / 2 - 0.135), 1.293, -7.976, 0.237, 2.587, 0.194, iron)
    const paneW = w * 0.33 - 0.33
    const paneX = x + s * (w * 0.17 + 0.5 * paneW)
    b.glass(paneX, 1.118, -8.065, paneW, 1.99)
    b.box(paneX, 0.128, -8.05, paneW, 0.136, 0.064, iron)
    b.box(paneX + s * 0.161, 1.825, -8.043, 0.024, 0.433, 0.014, '#b3c9c8', 0, 0, -0.432)
    b.box(paneX + s * 0.161 + 0.095, 1.79, -8.043, 0.016, 0.229, 0.014, '#b3c9c8', 0, 0, -0.432)
    b.box(x + s * w * 0.17, 1.293, -8.08, 0.065, 2.52, 0.084, dark)
    b.box(x + s * w * 0.2, 1.146, -8.034, 0.032, 0.621, 0.064, steel)
    b.box(x + s * (w / 2 - 0.163), 1.25, -7.842, 0.222, 0.69, 0.048, red)
  }
  b.box(x, 2.165, -8.065, w - 0.379, 0.074, 0.091, iron)
  b.box(x, 2.295, -8.113, w - 0.44, 0.19, 0.05, '#fbd691', 0, 0, 0, true)
  b.box(x - 0.56, 0.446, -8.72, w - 0.5 - 1.43, 0.892, 0.77, pick([wood, '#9c5238', '#5b695d']))
  b.box(x - 0.56, 0.917, -8.72, w - 1.86, 0.084, 0.85, '#e8c699')
  if (i === 6 || i === 10 || i === 16) {
    for (let j = 0; j < 3; j++) {
      b.box(x, 0.555 + j * 0.52, -10.613, w - 0.67, 0.06, 0.55, wood)
      for (let k = 0; k < 17; k++)
        b.box(
          x + (k - 8) * 0.25,
          0.751 + j * 0.52,
          -10.508,
          0.19,
          0.315,
          0.27,
          pick([red, cream, wood, '#427664', '#e6b344']),
        )
    }
    for (let k = 0; k < 3; k++) {
      b.box(x - 1.66 + k * 0.888, 1.04, -8.72, 0.82, 0.144, 0.59, wood)
      for (let j = 0; j < 8; j++)
        b.leaf(
          x - 1.94 + k * 0.888 + (j % 4) * 0.18,
          1.167,
          -8.817 + Math.floor(j / 4) * 0.236,
          0.116,
          0.125,
          0.115,
          [red, '#86ad49', '#ef9c38'][k],
        )
    }
  } else {
    b.label(x, 1.791, -10.908, 3.4, 0.764, name, bg, fg, style, sub)
    for (let j = 0; j < 3; j++) {
      const xx = x - 1.45 + j * 0.859
      b.cyl(xx, 1.069, -8.71, 0.326, 0.224, i % 2 ? steel : wood)
      b.cyl(xx, 1.198, -8.71, 0.296, 0.045, i % 2 ? iron : cream)
      if (i % 2) b.cyl(xx, 1.247, -8.71, 0.08, 0.066, dark)
      else
        for (let k = 0; k < 6; k++)
          b.leaf(
            xx + 0.174 * Math.sin(k * 1.047),
            1.276,
            -8.71 + 0.174 * Math.cos(k * 1.047),
            0.089,
            0.083,
            0.089,
            cream,
          )
    }
  }
  if (i % 3 !== 0) drinkCase(b, x + w / 2 - 0.716, -9.251)
  plant(b, x - w / 2 + 0.408, 0.008, -7.493, 1.13)
  if (i % 3 === 2) {
    b.box(x + w / 2 - 0.523, 0.513, -7.526, 0.795, 1.019, 0.096, dark, 0, -0.14)
    b.label(x + w / 2 - 0.523, 0.638, -7.392, 0.734, 0.353, '今日特价', red)
    b.box(x + w / 2 - 0.523, 0.383, -7.41, 0.522, 0.066, 0.037, cream)
  }
}
export function row(b: Batch, base: Batch, roof: Batch, front: boolean) {
  layouts.forEach(([start, end, n], idx) => {
    const x = 0.5 * (start + end),
      w = end - start,
      i = idx + (front ? 9 : 0),
      high = i === 4 ? roof : b
    flats(high, x, w, n + 1, i)
    shop(high, x, w, i)
    const hanging = ['清真旋转火锅', '住宿', '清真旋转火锅', '火锅', '茶饮', '住宿']
    if ([0, 2, 6, 10, 12, 15, 17].includes(i)) {
      const title = i === 6 ? '财大小吃街' : hanging[i % 6],
        bg = i === 0 || i === 2 ? '#16392d' : '#702724'
      const h = title.length * 0.84,
        ux = x - w * 0.35
      high.box(ux, 4.86 + h / 2, -6.51, 0.181, h + 0.21, 0.97, bg)
      for (const s of [-1, 1])
        high.vertical(ux + s * 0.096, 4.86 + h - 0.42, -6.51, 0.84, title, bg, '#ffdc76', (s * Math.PI) / 2)
      for (const y of [4.87, 4.78 + h]) high.box(ux, y, -7.28, 0.123, 0.082, 1.52, iron)
    }
    if (i !== 4) {
      base.box(x, 0.009, -12, w - 0.02, 0.018, 8, pick(['#a7947e', '#baac91', '#998b7a']))
      base.box(x, 0.205, -15.86, w, 0.413, 0.21, '#7f7468')
      base.box(start + 0.1, 0.205, -11.966, 0.19, 0.413, 7.782, '#85786d')
      base.box(end - 0.1, 0.205, -11.966, 0.19, 0.413, 7.782, '#85786d')
    }
    base.pool(x, -7.934, w * 1.32, 2.22)
    base.pool(x, -7.533, w * 1.24, 4.36, true)
  })
  for (const [x, title] of [
    [-18.3, '易乐源美食街'],
    [10.6, '政院小区'],
  ] as const) {
    b.box(x, 3.132, -8.66, 3.222, 0.655, 0.22, '#672825')
    b.label(x, 3.131, -8.537, 3.041, 0.61, front ? '政院小区' : title, '#9c3724', cream, 2)
    for (const s of [-1, 1]) {
      b.box(x + s * 1.397, 1.44, -8.661, 0.095, 2.88, 0.122, iron)
      lantern(b, x + s * 1.174, -8.642, 2.425)
    }
  }
}

/** Furnish the low cutaway on the camera side instead of exposing an empty slab. */
export function cutaways(b: Batch, front: boolean) {
  layouts.forEach(([a, d], idx) => {
    if (!front && idx === 4) return
    const cx = (a + d) / 2,
      w = d - a
    const [name, bg, fg] = shopRows[idx + (front ? 9 : 0)]
    b.box(cx, 0.035, -15.94, w - 0.4, 0.035, 0.18, iron)
    for (let j = 0; j < 13; j++) b.box(cx, 0.027, -8.34 - j * 0.587, w - 0.37, 0.007, 0.017, '#887460')
    for (let j = 1; j < 10; j++)
      b.box(a + 0.2 + j * (w - 0.4) * 0.1, 0.026, -11.86, 0.016, 0.007, 7.7, '#887460')
    b.box(cx, 0.122, -8.086, w - 0.29, 0.198, 0.165, '#726758')
    b.box(cx, 0.233, -8.086, w - 0.29, 0.056, 0.178, '#9c8972')
    for (const s of [-1, 1]) {
      b.box(cx + s * (w / 2 - 0.175), 0.352, -8.108, 0.263, 0.704, 0.237, iron)
      b.box(cx + s * (w / 2 - 0.175), 0.704, -8.108, 0.278, 0.071, 0.256, steel)
    }
    const k = cx - 0.613
    b.box(k, 0.436, -8.814, w - 2, 0.803, 0.791, bg)
    b.box(k, 0.862, -8.814, w - 1.9, 0.077, 0.847, '#daaf78')
    b.box(k, 0.426, -9.22, w - 2.142, 0.655, 0.036, '#9e623c')
    b.label(k, 0.477, -9.25, 2.25, 0.478, name, bg, fg, 0, '', Math.PI)
    b.pool(k, -9.098, w - 0.45, 1.466, false, 0.03)
    b.box(k + 0.859, 0.946, -8.819, 0.764, 0.089, 0.544, steel)
    b.box(k + 0.859, 0.999, -8.819, 0.687, 0.026, 0.493, iron)
    for (let j = 0; j < 4; j++)
      b.cyl(k - 0.922 + 0.205 * j, 0.992, -8.86, 0.082, 0.18, [cream, steel, '#b5341d', cream][j])
    b.cyl(k - 0.149, 0.965, -8.816, 0.168, 0.139, cream)
    b.cyl(k - 0.149, 1.04, -8.816, 0.137, 0.019, wood)
    plant(b, d - 0.496, 0.025, -8.506, 1.23)
    plant(b, a + 0.443, 0.004, -7.476, 0.995)
    b.box(cx, 0.396, -15.322, w - 0.637, 0.748, 0.742, '#6e5040')
    b.box(cx, 0.791, -15.322, w - 0.59, 0.058, 0.787, wood)
    b.box(cx + 0.392, 0.866, -15.322, 0.738, 0.137, 0.56, steel)
    for (let j = 0; j < 3; j++) b.cyl(cx - 0.589 - j * 0.49, 0.934, -15.333, 0.203, 0.222, steel)
    for (const s of [-1, 1]) {
      for (const z of [-10.99, -13.308]) {
        const x = cx + s * w * 0.211
        b.pool(x, z, 2.133, 1.826, false, 0.029)
        b.box(x, 0.402, z, 0.213, 0.775, 0.203, iron)
        b.box(x, 0.815, z, 1.141, 0.091, 0.806, '#d4a267')
        b.box(x + 0.411, 0.939, z, 0.2, 0.167, 0.165, cream)
        for (const t of [-1, 1]) {
          b.cyl(x, 0.215, z + t * 0.683, 0.152, 0.372, dark)
          b.cyl(x, 0.417, z + t * 0.683, 0.23, 0.078, bg)
        }
      }
    }
  })
}
