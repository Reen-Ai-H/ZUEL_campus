import { Model, pi, steel, wood, dark, ivory, iron, brass, type Point } from './model'
import type { Stall } from './signs'

const { cos, sin } = Math
const cord = '#33271c',
  gold = '#ffd797',
  bulb = '#fff2ba',
  red = '#f34526'

function wheel(m: Model, x: number, r: number, color: string) {
  const sign = Math.sign(x),
    front = x + 0.048 * sign
  m.ring('#26242a', [x, r, 0.66], r * 0.865, r * 0.135, [0, pi / 2, 0])
  m.ring(steel, [x, r, 0.66], r * 0.707, 0.013, [0, pi / 2, 0], 'steel')
  for (let j = 0; j < 6; j++) {
    const a = (j * pi) / 6
    m.rod(
      steel,
      [x, r + r * 0.71 * cos(a), 0.66 + r * 0.71 * sin(a)],
      [x, r - r * 0.71 * cos(a), 0.66 - r * 0.71 * sin(a)],
      0.009,
      'steel',
    )
  }
  m.drum(color, [x, r, 0.66], 0.074, 0.1, 1, [0, 0, pi / 2])
  m.drum(steel, [front, r, 0.66], 0.036, 0.043, 1, [0, 0, pi / 2], 'steel')
}

function rack(m: Model, s: Stall) {
  const tea = s.style === 'soda',
    timber = s.style === 'bamboo' || s.style === 'blossom'
  const finish = timber ? wood : tea ? ivory : steel
  for (const x of [-1.466, 1.466]) {
    m.soft(finish, [x, 0.537, -0.318], [0.432, 0.734, 1.379])
    m.box(iron, [x, 0.152, -0.318], [0.39, 0.088, 1.298])
    m.box(s.color, [x, 0.563, -0.32], [0.447, 0.456, 1.351])
    m.box(steel, [x, 0.918, -0.318], [0.455, 0.044, 1.413], undefined, 'steel')
    for (const z of [-0.76, -0.51, -0.26, -0.01, 0.24]) m.box(finish, [x, 0.51, z], [0.455, 0.31, 0.026])
    for (const z of [-0.81, 0.194]) m.drum(iron, [x, 0.083, z], 0.082, 0.211, 1, [0, 0, pi / 2])
  }
  m.box(dark, [0, 0.628, -1.197], [3.135, 0.817, 0.095])
  for (let j = 0; j < 15; j++) {
    m.box(j % 3 === 0 ? s.trim : s.color, [(j - 7) * 0.208, 0.627, -1.254], [0.2, 0.765, 0.027])
  }
  m.box(finish, [0, 1.023, -1.132], [3.22, 0.076, 0.317])
  m.decal([0, 0.657, -1.275], 1.577, 0.547, [3, 259, 693, 249], [0, pi, 0])
  // Refill bottles and tin canisters along the back ledge.
  for (let j = 0; j < 6; j++) {
    const x = j < 3 ? -1.21 + j * 0.183 : 0.838 + (j - 3) * 0.194
    const height = 0.201 + (j % 3) * 0.046
    m.drum(tea ? ivory : [s.color, '#6c3924', '#e5b035'][j % 3], [x, 1.059 + height / 2, -1.115], 0.073, height)
    m.drum(tea ? s.color : ivory, [x, 1.17, -1.115], 0.075, 0.079)
    m.drum(steel, [x, 1.073 + height, -1.115], 0.064, 0.034, 1, undefined, 'steel')
  }
  const base = tea ? '#d4ede3' : timber ? '#965024' : '#555158'
  m.soft(base, [0, 0.544, 0.672], [3.023, 0.652, 0.882])
  m.box(s.color, [0, 0.553, 1.1], [2.892, 0.542, 0.057])
  if (timber || s.style === 'grill' || s.style === 'sea') {
    for (let j = -10; j <= 10; j++)
      m.box(j % 2 ? wood : '#cd743e', [j * 0.135, 0.549, 1.129], [0.126, 0.522, 0.042])
  } else {
    for (const x of [-1.323, 1.323]) {
      for (let i = 0; i < 5; i++)
        m.box(tea ? ivory : iron, [x, 0.407 + 0.073 * i, 1.137], [0.155, 0.029, 0.022])
    }
  }
  for (const y of [0.275, 0.806]) m.box(tea ? ivory : s.trim, [0, y, 1.145], [2.979, 0.045, 0.042])
  m.soft(s.color, [0, 0.537, 1.174], [1.488, 0.515, 0.062])
  m.decal([0, 0.537, 1.211], 1.446, 0.496, [3, 259, 693, 249])
  for (const x of [-1.53, 1.53]) wheel(m, x, timber ? 0.208 : 0.307, s.trim)
  m.box(finish, [0, 0.857, 0.651], [3.282, 0.086, 0.98], undefined, timber ? 'paint' : 'steel')
  m.box(dark, [0, 0.828, 1.147], [3.203, 0.018, 0.016])
  // Countertop chalkboard faces up and slightly inwards.
  m.box(wood, [1.418, 1.14, 0.964], [0.615, 0.47, 0.043], [-0.442, -0.17, -0.07])
  m.box(dark, [1.418, 0.925, 1.038], [0.528, 0.05, 0.159])
  m.decal([1.412, 1.156, 0.988], 0.58, 0.443, [703, 259, 318, 249], [-0.442, -0.17, -0.07])
  // Stacks of takeaway paper cups and bamboo utensils.
  m.drum(steel, [-1.449, 1.02, 0.564], 0.102, 0.241, 0.89, undefined, 'steel')
  for (let i = 0; i < 9; i++) {
    const a = i * 2.399
    m.rod(
      tea ? s.trim : '#edbd78',
      [-1.449, 1.058, 0.564],
      [-1.449 + 0.097 * sin(a), 1.363 + 0.024 * (i % 3), 0.564 + 0.085 * cos(a)],
      0.011,
    )
  }
  m.drum(ivory, [-1.448, 1.024, 0.904], 0.108, 0.245, 0.7)
  for (let i = 0; i < 5; i++)
    m.ring(i === 0 ? s.color : ivory, [-1.448, 1.082 + 0.027 * i, 0.904], 0.105, 0.013)
  m.drum('#b9a791', [-1.448, 1.161, 0.904], 0.098, 0.02)
  m.ring(ivory, [-1.448, 1.167, 0.904], 0.1, 0.027)
}

function lantern(m: Model, x: number, z: number, h: number, lacquer: boolean) {
  m.rod(cord, [x, h + 0.286, z], [x, h + 0.465, z], 0.012)
  m.oval(lacquer ? '#fa4628' : '#ffd68a', [x, h, z], [0.173, 0.261, 0.173], undefined, 'glow')
  for (let j = -2; j <= 2; j++) {
    const r = 0.172 * Math.sqrt(1 - (0.36 * j) ** 2)
    m.ring(lacquer ? '#d02a1a' : '#df9255', [x, h + 0.094 * j, z], r, 0.01)
  }
  for (const i of [-1, 1]) m.drum(dark, [x, h + 0.245 * i, z], 0.091, 0.059)
  m.rod(brass, [x, h - 0.261, z], [x, h - 0.358, z], 0.01)
  m.drum(red, [x, h - 0.386, z], 0.021, 0.09, 1.55)
}
function festoon(m: Model, z: number, y: number, count: number) {
  const p = (i: number): Point => [(i / count - 0.5) * 2.938, y - 0.138 * sin((i / count) * pi), z]
  for (let j = 0; j <= count; j++) {
    const [x, h] = p(j)
    if (j) m.rod(cord, p(j - 1), p(j), 0.009)
    m.drum(iron, [x, h - 0.023, z], 0.028, 0.047, 1, undefined, 'paint', 7)
    m.oval(j % 2 ? bulb : gold, [x, h - 0.08, z], [0.049, 0.062, 0.049], undefined, 'glow')
  }
}

// The rear half-canopy is open above the cook's path. Each fascia is angled
// toward the overhead camera and carries the same lettering on the reverse.
function marquee(m: Model, s: Stall, y: number, width: number, z: number) {
  const angle = 0.47
  m.soft(s.trim, [0, y, z], [width + 0.086, 0.718, 0.143], [-angle, 0, 0])
  m.decal([0, y + sin(angle) * 0.078, z + cos(angle) * 0.078], width, 0.663, [3, 3, 1018, 250], [-angle, 0, 0])
  const backHeight = s.style === 'bamboo' ? 2.437 : 2.585
  for (const d of [-1, 1]) {
    m.rod(iron, [d * width * 0.377, 2.228, -0.721], [d * width * 0.377, backHeight, -1.207], 0.028)
    m.rod(iron, [d * width * 0.377, 2.228, -0.721], [d * width * 0.377, y, z - 0.051], 0.028)
  }
  m.box(dark, [0, backHeight, -1.224], [width, 0.537, 0.054], [0.135, 0, 0])
  m.decal([0, backHeight + 0.005, -1.256], width - 0.018, 0.522, [3, 3, 1018, 250], [0.135, pi, 0])
}

function blossom(m: Model, s: Stall) {
  // Pleated fan and scalloped paper ribs.
  const center: Point = [0, 2.195, -0.797]
  const end = (j: number): Point => [1.703 * cos((pi * j) / 16), 2.195 + 1.063 * sin((pi * j) / 16), -1.016]
  for (let j = 0; j < 16; j++) {
    const a = end(j),
      b = end(j + 1)
    m.triangle(j % 2 ? s.trim : '#ffd8af', center, a, b)
    m.rod(wood, center, a, 0.013)
    m.rod(s.color, a, b, 0.026)
  }
  m.rod(wood, center, end(16), 0.013)
  m.rod(wood, [1.263, 2.459, -0.661], [1.268, 2.841, -0.399], 0.019)
  for (let j = 0; j < 5; j++) {
    const a = j * pi * 0.4
    m.oval('#ffd0cc', [1.268 + 0.157 * cos(a), 2.841 + 0.157 * sin(a), -0.396], [0.12, 0.12, 0.065])
  }
  m.oval('#ffa12a', [1.268, 2.841, -0.327], [0.083, 0.083, 0.049])
}
function trimRoof(m: Model, s: Stall) {
  if (s.style === 'soda') {
    m.soft(ivory, [0, 2.342, -0.793], [3.439, 0.433, 0.759])
    m.soft(s.color, [0, 2.488, -0.799], [3.491, 0.264, 0.792])
    for (let i = -8; i <= 8; i++) {
      const x = i * 0.194
      m.oval(i % 2 ? s.color : '#fff4cc', [x, 2.312, -0.399], [0.098, 0.134, 0.074])
    }
    // Oversized drink perched beside the lightbox.
    m.drum('#e8a756', [1.358, 2.764, -0.517], 0.228, 0.564, 0.747)
    for (let j = 0; j < 8; j++) {
      const a = (j * pi) / 4
      m.oval(
        dark,
        [1.358 + 0.165 * sin(a), 2.563 + 0.082 * (j % 2), -0.517 + 0.165 * cos(a)],
        [0.042, 0.047, 0.042],
      )
    }
    m.drum(ivory, [1.358, 3.039, -0.517], 0.246, 0.054)
    m.oval('#ffdd90', [1.358, 3.065, -0.517], [0.217, 0.109, 0.212])
    m.rod('#f76356', [1.354, 3.05, -0.517], [1.468, 3.273, -0.517], 0.039)
    marquee(m, s, 2.875, 2.207, -0.651)
  } else if (s.style === 'bamboo') {
    for (const i of [-1, 1]) {
      m.box('#73452b', [0.827 * i, 2.798, -0.791], [1.812, 0.117, 0.868], [0, 0, -0.376 * i])
      for (let j = 0; j < 12; j++) {
        const x = i * (0.058 + j * 0.145)
        m.rod(
          '#a8592c',
          [x, 3.19 - Math.abs(x) * 0.395, -1.209],
          [x, 3.19 - Math.abs(x) * 0.395, -0.344],
          0.076,
        )
      }
      m.rod(wood, [0, 3.123, -0.325], [i * 1.684, 2.481, -0.325], 0.057)
    }
    m.triangle(wood, [-1.625, 2.457, -0.535], [1.625, 2.457, -0.535], [0, 3.113, -0.535])
    marquee(m, s, 2.489, 2.345, -0.175)
  } else if (s.style === 'blossom') {
    blossom(m, s)
    marquee(m, s, 2.484, 2.56, -0.677)
  } else if (s.style === 'canopy' || s.style === 'grill') {
    const bbq = s.style === 'grill'
    const n = bbq ? 12 : 15
    for (let j = 0; j < n; j++) {
      const x = ((j + 0.5 - n / 2) * 3.407) / n,
        c = bbq ? (j % 2 ? s.color : '#318698') : j % 2 ? ivory : s.color
      m.box(c, [x, 2.434, -0.697], [3.408 / n, 0.061, 0.973], [0.34, 0, 0])
      m.box(c, [x, 2.19, -0.243], [3.408 / n, 0.192, 0.046])
      if (bbq) m.triangle(s.trim, [x - 0.139, 2.102, -0.244], [x, 1.957, -0.244], [x + 0.139, 2.102, -0.244])
      else m.oval(c, [x, 2.134, -0.243], [0.116, 0.129, 0.024])
    }
    marquee(m, s, 2.804, bbq ? 2.466 : 2.79, -0.671)
  } else if (s.style === 'sea') {
    m.box(wood, [0, 2.461, -0.766], [3.394, 0.101, 0.703])
    for (let j = 0; j < 5; j++) {
      const x = (j - 2) * 0.637
      m.box(j % 2 ? '#245293' : s.color, [x, 2.187, -0.372], [0.608, 0.457, 0.037], [0, 0, (j - 2) * 0.018])
      for (let i = -1; i <= 1; i++) m.oval(ivory, [x + 0.186 * i, 2.038, -0.35], [0.098, 0.045, 0.012])
    }
    marquee(m, s, 2.797, 2.311, -0.634)
    // A red squid mascot with five curled tentacles.
    if (s.id === 'youyu') {
      m.oval(s.trim, [-1.386, 2.769, -0.417], [0.252, 0.298, 0.17])
      for (let i = -2; i <= 2; i++)
        m.oval(s.trim, [-1.386 + i * 0.101, 2.496, -0.414], [0.054, 0.151, 0.053], [0, 0, 0.253 * i])
      for (const d of [-1, 1]) {
        m.oval(ivory, [-1.386 + 0.093 * d, 2.764, -0.258], [0.069, 0.077, 0.036])
        m.oval(iron, [-1.371 + 0.093 * d, 2.763, -0.229], [0.031, 0.044, 0.024])
      }
    }
  } else if (s.style === 'hotpot') {
    m.soft(dark, [0, 2.365, -0.745], [3.436, 0.175, 0.902])
    for (let j = -9; j <= 9; j++) m.rod('#295750', [0.179 * j, 2.74, -1.151], [0.179 * j, 2.427, -0.328], 0.089)
    m.box(s.trim, [0, 2.345, -0.291], [3.455, 0.049, 0.076])
    marquee(m, s, 2.929, 2.178, -0.564)
    for (let j = 0; j < 7; j++) {
      m.oval(
        j % 2 ? '#c42e14' : '#fa411b',
        [-1.302 + 0.076 * sin(j * 2.2), 1.693 + j * 0.069, -0.66],
        [0.042, 0.139, 0.038],
        [0.17, 0, 0.36 * cos(j)],
      )
    }
  } else {
    m.soft(iron, [0, 2.437, -0.782], [3.405, 0.343, 0.795])
    m.box(s.color, [0, 2.337, -0.377], [3.391, 0.118, 0.061])
    m.box(s.trim, [0, 2.396, -0.365], [3.39, 0.034, 0.061])
    for (let j = -7; j <= 7; j++) {
      m.oval(gold, [j * 0.212, 2.323, -0.341], [0.038, 0.038, 0.027], undefined, 'glow')
    }
    marquee(m, s, 2.898, 2.764, -0.612)
    // Exhaust stack.
    m.drum(iron, [-1.415, 2.819, -1.003], 0.137, 0.642, 1, undefined, 'steel')
    m.drum(steel, [-1.415, 3.124, -1.003], 0.176, 0.064, 1, undefined, 'steel')
    m.drum(iron, [-1.415, 3.197, -1.003], 0.07, 0.12, 2.79)
  }
}
export function frame(m: Model, s: Stall) {
  rack(m, s)
  const metal = ['charcoal', 'soda', 'canopy'].includes(s.style)
  const post = metal ? steel : wood
  for (const x of [-1.523, 1.523]) {
    m.box(post, [x, 1.65, -0.726], [0.085, 1.482, 0.091], undefined, metal ? 'steel' : 'paint')
    m.rod(post, [x, 1.732, -0.726], [x, 2.198, -0.025], 0.034)
    m.rod(post, [x, 2.263, -1.131], [x, 2.263, 0.518], 0.046)
    m.rod(post, [x, 0.972, -1.122], [x, 2.318, -1.122], 0.03)
    if (['bamboo', 'blossom', 'sea', 'hotpot', 'grill'].includes(s.style))
      lantern(m, x, 0.352, 1.819, !['sea', 'blossom'].includes(s.style))
    else {
      m.rod(cord, [x, 2.251, 0.36], [x, 2.056, 0.36], 0.017)
      m.drum(s.color, [x, 2.049, 0.36], 0.064, 0.164, 2.49)
      m.oval(bulb, [x, 1.961, 0.36], [0.084, 0.09, 0.084], undefined, 'glow')
    }
  }
  m.box(post, [0, 2.243, -0.718], [3.165, 0.093, 0.106])
  m.box(bulb, [0, 2.197, -0.668], [2.354, 0.035, 0.041], undefined, 'glow')
  trimRoof(m, s)
  if (!['sea', 'canopy', 'grill', 'charcoal'].includes(s.style)) festoon(m, -0.233, 2.216, 10)
  else
    for (const x of [-1.521, 1.521]) {
      for (let j = 0; j < 3; j++)
        m.oval(j % 2 ? gold : bulb, [x, 2.196, -0.178 + j * 0.198], [0.043, 0.063, 0.043], undefined, 'glow')
    }
}
