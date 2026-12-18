import { Model, pi, steel, wood, dark, ivory, iron, brass } from './model'

const flame = '#ff521a',
  bamboo = '#ffc980',
  onion = '#59b436'
const sauce = '#933625',
  crust = '#e48221'
const { sin, cos } = Math

function garnish(m: Model, x: number, y: number, z: number, r: number, count = 10, c = onion) {
  for (let j = 0; j < count; j++) {
    const a = j * 2.4 + x + z,
      d = r * Math.sqrt((j + 1) / count)
    m.box(j % 4 ? c : ivory, [x + sin(a) * d, y, z + cos(a) * d], [0.012, 0.012, 0.023], [0, a, 0])
  }
}

function platter(m: Model, x: number, y: number, z: number, r: number) {
  m.drum(ivory, [x, y, z], r, 0.055, 0.65)
  m.ring('#195291', [x, y + 0.029, z], r * 0.95, 0.006)
}
function pan(m: Model, x: number, z: number, r: number) {
  m.drum(iron, [x, 0.954, z], r, 0.106, 0.87, undefined, 'paint', 32)
  m.ring(steel, [x, 1.01, z], r, 0.008, undefined, 'steel')
  for (const i of [-1, 1]) {
    m.box(iron, [x + i * (r + 0.05), 0.986, z], [0.12, 0.026, 0.068])
    m.box(dark, [x + i * (r + 0.1), 0.995, z], [0.046, 0.038, 0.13])
  }
}
function flatTop(m: Model, coal: boolean) {
  m.soft(iron, [0, 0.965, 0.65], [1.53, 0.139, 0.71])
  m.box(steel, [0, 0.957, 1.011], [1.48, 0.102, 0.026], undefined, 'steel')
  for (const x of [-0.57, -0.36, 0.36, 0.57]) {
    m.drum(iron, [x, 0.96, 1.043], 0.041, 0.039, 1, [pi / 2, 0, 0])
    m.box(flame, [x, 0.977, 1.066], [0.009, 0.03, 0.008])
  }
  if (coal) {
    m.box('#e34713', [0, 1.035, 0.65], [1.41, 0.013, 0.575], undefined, 'glow')
    for (let j = 0; j < 36; j++)
      m.box(
        j % 4 ? '#512d26' : '#ffa01f',
        [-0.655 + (j % 12) * 0.117, 1.047, 0.453 + Math.floor(j / 12) * 0.19],
        [0.113, 0.035, 0.18],
        [0.05, 0.04 * (j % 7), 0.07],
      )
    for (let j = 0; j < 8; j++)
      m.rod(steel, [-0.731, 1.079, 0.36 + j * 0.081], [0.731, 1.079, 0.36 + j * 0.081], 0.009, 'steel')
  } else {
    m.box('#46403a', [0, 1.036, 0.65], [1.48, 0.015, 0.645], undefined, 'steel')
    for (const z of [0.31, 0.99]) m.box(steel, [0, 1.069, z], [1.51, 0.084, 0.017], undefined, 'steel')
  }
}

function skewer(m: Model, id: string, x: number, y: number, z: number, j: number) {
  m.rod(bamboo, [x, y, z - 0.35], [x, y, z + 0.327], 0.01)
  if (id === 'bbq') {
    for (let k = 0; k < 6; k++)
      m.soft(
        k === 2 ? '#f5be75' : (j + k) % 2 ? crust : sauce,
        [x, y, z - 0.172 + 0.075 * k],
        [0.107, 0.092, 0.079],
        [0.1 * k, 0.1 * j, 0.23 * k],
      )
  } else if (id === 'tiaopi' || id === 'lengmian') {
    m.soft(j % 2 ? '#d77630' : '#e8a44b', [x, y, z], [0.145, 0.086, 0.385])
    m.oval(id === 'lengmian' ? '#c34331' : onion, [x, y, z + 0.185], [0.051, 0.036, 0.029])
    garnish(m, x, y + 0.045, z, 0.063, 6)
  } else if (id === 'jijia') {
    m.oval(sauce, [x, y, z], [0.069, 0.041, 0.176])
    for (const i of [-2, -1, 0, 1, 2]) {
      const h = z + 0.06 * i
      m.oval(crust, [x, y + 0.035, h], [0.105, 0.032, 0.029], [0, 0.09 * i, 0])
      m.rod(ivory, [x - 0.11, y + 0.036, h], [x - 0.083, y + 0.036, h], 0.014)
    }
    garnish(m, x, y + 0.069, z, 0.062, 6)
  } else if (id === 'youyu') {
    const flesh = j % 2 ? '#fca981' : '#f68a62'
    m.oval(flesh, [x, y, z + 0.056], [0.089, 0.049, 0.143])
    for (const d of [-1, 1])
      m.oval(flesh, [x + 0.053 * d, y, z + 0.145], [0.044, 0.027, 0.075], [0, -d * 0.53, 0])
    for (let k = -2; k <= 2; k++) {
      const angle = k * 0.34
      m.rod(flesh, [x, y, z - 0.045], [x + 0.038 * k, y, z - 0.185 + 0.043 * angle], 0.017)
      m.rod(
        flesh,
        [x + 0.038 * k, y, z - 0.185 + 0.043 * angle],
        [x + 0.044 * k + 0.02, y + 0.014, z - 0.228 + 0.045 * angle],
        0.012,
      )
      m.box(sauce, [x, y + 0.047, z + 0.056 + 0.031 * k], [0.108, 0.009, 0.009], [0, 0.13, 0])
    }
  } else {
    m.rod(ivory, [x, y, z], [x + 0.03, y, z - 0.19], 0.023)
    for (const i of [-1, 1]) m.oval(ivory, [x + 0.026 + i * 0.016, y, z - 0.193], [0.021, 0.022, 0.021])
    m.oval(j % 2 ? '#ca551e' : '#b44315', [x, y, z + 0.025], [0.082, 0.078, 0.148])
    m.oval(j % 2 ? '#ec8126' : '#df7029', [x, y + 0.016, z + 0.075], [0.105, 0.083, 0.119])
    for (const v of [-1, 0, 1])
      m.box(sauce, [x, y + 0.096, z + 0.069 + 0.037 * v], [0.088, 0.009, 0.012], [0, -0.29, 0])
    garnish(m, x, y + 0.103, z + 0.067, 0.053, 4, brass)
  }
}

function grill(m: Model, id: string) {
  const coal = ['jitui', 'bbq', 'tiaopi'].includes(id)
  flatTop(m, coal)
  const n = id === 'bbq' ? 9 : 6
  for (let j = 0; j < n; j++)
    skewer(m, id, (j - (n - 1) * 0.5) * (1.37 / n), coal ? 1.133 : 1.093, 0.64 + 0.027 * (j % 2), j)
  for (let i = 0; i < 2; i++) {
    platter(m, -1.046, 0.926, 0.47 + 0.36 * i, 0.165)
    skewer(m, id, -1.046, 1.007, 0.51 + 0.317 * i, i)
  }
  // Basting brush resting on a bowl of chilli oil.
  m.drum('#97553d', [0.95, 0.981, 0.835], 0.134, 0.16, 0.7)
  m.drum(sauce, [0.95, 1.066, 0.835], 0.12, 0.012)
  m.rod(bamboo, [0.95, 1.07, 0.835], [1.022, 1.3, 0.86], 0.018)
  m.box('#f09d48', [0.967, 1.098, 0.833], [0.074, 0.07, 0.026], [0, 0, -0.31])
}
function steamers(m: Model, x: number, z: number, n: number, flower: boolean) {
  for (let j = 0; j < n; j++) {
    const h = 0.968 + 0.137 * j
    m.drum('#d48d45', [x, h, z], 0.241, 0.137, 1, undefined, 'paint', 24)
    for (const y of [h - 0.051, h + 0.057]) m.ring(bamboo, [x, y, z], 0.239, 0.009)
    m.box(wood, [x + 0.025 * j, h, z + 0.238], [0.054, 0.112, 0.009])
  }
  const h = 0.9 + n * 0.137
  m.drum('#8c5128', [x, h, z], 0.222, 0.008)
  for (let j = 0; j < 6; j++) {
    const a = pi * j * 0.4,
      r = j === 5 ? 0 : 0.135
    bun(m, x + r * sin(a), h + 0.047, z + r * cos(a), flower)
  }
}
function bun(m: Model, x: number, y: number, z: number, flower = false) {
  if (flower) {
    m.drum(crust, [x, y, z], 0.061, 0.117, 0.62)
    for (let i = 0; i < 5; i++) {
      m.oval(
        '#ffce76',
        [x + 0.044 * cos(i * pi * 0.4), y + 0.059, z + 0.044 * sin(i * pi * 0.4)],
        [0.03, 0.026, 0.03],
      )
    }
    m.oval('#832531', [x, y + 0.067, z], [0.037, 0.024, 0.037])
    for (const i of [-1, 1]) m.oval(ivory, [x + 0.014 * i, y + 0.089, z + 0.012 * i], [0.015, 0.016, 0.015])
  } else {
    m.drum(crust, [x, y - 0.026, z], 0.067, 0.037, 0.82)
    m.oval('#ffe5b2', [x, y + 0.016, z], [0.074, 0.056, 0.074])
    m.oval(ivory, [x, y + 0.061, z], [0.036, 0.024, 0.033])
    garnish(m, x, y + 0.085, z, 0.029, 4)
  }
}
function griddle(m: Model, id: string) {
  const sweet = id === 'meihuagao',
    buns = id === 'shengjian'
  pan(m, 0, 0.653, 0.378)
  if (sweet || buns || id === 'danroubao') {
    if (id === 'danroubao') {
      for (const x of [-0.918, 0.918]) {
        platter(m, x, 0.932, 0.65, 0.221)
        m.drum(brass, [x, 1.014, 0.65], 0.146, 0.127)
        m.drum('#8e3816', [x, 1.086, 0.65], 0.15, 0.047)
        m.box('#ffda42', [x, 1.132, 0.65], [0.253, 0.028, 0.25], [0, x, 0])
        m.oval('#df872f', [x, 1.166, 0.65], [0.147, 0.064, 0.147])
        garnish(m, x, 1.229, 0.65, 0.069, 8, ivory)
      }
    } else {
      steamers(m, -0.948, 0.637, 3, sweet)
      steamers(m, 0.945, 0.638, 1, sweet)
    }
    for (let i = 0; i < 13; i++) {
      const a = i < 9 ? (i * pi * 2) / 9 : ((i - 9) * pi) / 2,
        r = i < 9 ? 0.267 : 0.11
      const x = sin(a) * r,
        z = 0.653 + cos(a) * r
      if (sweet) m.ring(brass, [x, 1.037, z], 0.075, 0.013, undefined, 'steel')
      if (id === 'danroubao') {
        m.drum(brass, [x, 1.051, z], 0.077, 0.077)
        m.box('#fcd04d', [x, 1.099, z], [0.131, 0.018, 0.129], [0, a, 0])
        m.oval('#e98e32', [x, 1.114, z], [0.077, 0.039, 0.077])
      } else bun(m, x, 1.055, z, sweet)
    }
    return
  }
  const pancake = id === 'jianbing'
  m.drum(pancake ? '#fed57d' : '#db7029', [0, 1.021, 0.653], 0.343, 0.022, 1, undefined, 'paint', 32)
  if (pancake) {
    m.oval(ivory, [-0.089, 1.04, 0.663], [0.164, 0.013, 0.15])
    m.oval('#ff9f12', [-0.085, 1.06, 0.67], [0.085, 0.044, 0.076])
    m.box(bamboo, [0.213, 1.051, 0.7], [0.039, 0.04, 0.344], [0, 0.3, 0])
    m.rod(wood, [0.216, 1.063, 0.7], [0.337, 1.139, 0.283], 0.015)
  }
  garnish(m, 0, 1.043, 0.653, 0.315, 42)
  m.box(wood, [-0.901, 0.926, 0.649], [0.68, 0.049, 0.55])
  for (let i = 0; i < 3; i++) {
    const x = -1.1 + i * 0.195
    m.soft('#f4b151', [x, 1.018, 0.65], [0.176, 0.137, 0.457], [0, -0.12, 0])
    m.box(ivory, [x, 1.024, 0.62], [0.183, 0.142, 0.177], [0, -0.12, 0])
    m.oval(onion, [x - 0.018, 1.023, 0.869], [0.067, 0.057, 0.036])
  }
  m.box('#b0875d', [0.882, 0.958, 0.493], [0.468, 0.1, 0.324])
  for (let i = 0; i < 6; i++)
    m.oval(
      i % 3 ? ivory : '#d49d6b',
      [0.749 + (i % 3) * 0.136, 1.052, 0.419 + Math.floor(i / 3) * 0.143],
      [0.057, 0.084, 0.059],
    )
  for (let i = 0; i < 2; i++) {
    const x = 0.762 + 0.27 * i
    m.drum(steel, [x, 0.981, 0.845], 0.118, 0.155, 0.81, undefined, 'steel')
    m.drum(i ? onion : sauce, [x, 1.062, 0.845], 0.102, 0.012)
    if (i) garnish(m, x, 1.078, 0.845, 0.084, 11, '#8fd740')
  }
}

function drink(m: Model, x: number, z: number, mango: boolean) {
  const c = mango ? '#ffb423' : '#d89c66'
  m.drum(c, [x, 1.045, z], 0.106, 0.292, 0.74)
  for (let j = 0; j < 9; j++) {
    const a = (pi * j * 2) / 9
    m.oval(
      mango ? '#fa8520' : dark,
      [x + 0.077 * sin(a), 0.943 + 0.03 * (j % 2), z + 0.077 * cos(a)],
      [0.019, 0.021, 0.019],
    )
  }
  m.drum(mango ? ivory : '#eece9b', [x, 1.139, z], 0.103, 0.092, 0.95)
  m.drum('#eefff1', [x, 1.192, z], 0.117, 0.026)
  m.oval(mango ? '#ffda5b' : ivory, [x, 1.209, z], [0.098, 0.06, 0.098])
  m.rod(mango ? '#1d907b' : '#e85956', [x, 1.205, z], [x + 0.047, 1.384, z], 0.014)
}
function tea(m: Model, c: string) {
  for (let j = 0; j < 4; j++) drink(m, -0.403 + j * 0.266, 0.865, j % 2 === 0)
  for (let j = 0; j < 2; j++) {
    const x = -1.027 + 0.385 * j
    m.soft(c, [x, 1.004, 0.587], [0.352, 0.207, 0.416])
    m.box(iron, [x, 1.008, 0.8], [0.207, 0.095, 0.022])
    for (const i of [-1, 0, 1])
      m.oval(i ? ivory : '#68efad', [x + 0.06 * i, 1.01, 0.817], [0.017, 0.017, 0.011])
    m.drum(j ? '#ffd94d' : '#e7b18f', [x, 1.29, 0.587], 0.157, 0.374, 0.68)
    m.ring(ivory, [x + 0.131, 1.316, 0.587], 0.106, 0.022, [0, 0, 0])
    m.drum(iron, [x, 1.489, 0.587], 0.168, 0.042)
    m.drum(c, [x, 1.533, 0.587], 0.076, 0.044)
  }
  m.box(wood, [0.897, 0.957, 0.666], [0.609, 0.107, 0.539])
  for (let j = 0; j < 9; j++) {
    const x = 0.706 + (j % 3) * 0.187,
      z = 0.495 + Math.floor(j / 3) * 0.162
    m.oval(j % 3 ? '#ffa412' : '#ffd52a', [x, 1.084, z], [0.11, 0.094, 0.082], [0, -0.3, 0.42])
    m.oval('#3e9143', [x + 0.052, 1.168, z], [0.048, 0.013, 0.024], [0, 0.2, 0.5])
  }
}
function pot(m: Model, id: string) {
  const rice = id === 'shouzhuafan',
    lotus = id === 'oufen',
    potato = id === 'tudoupian'
  const broth = rice ? '#ffca65' : lotus ? '#f2b96c' : '#bc3515'
  m.drum(steel, [0, 1.061, 0.646], 0.392, 0.314, 0.84, undefined, 'steel', 32)
  m.ring(ivory, [0, 1.216, 0.646], 0.395, 0.016, undefined, 'steel')
  m.drum(broth, [0, 1.219, 0.646], 0.377, 0.012, 1, undefined, 'paint', 32)
  for (const d of [-1, 1]) m.ring(iron, [d * 0.41, 1.155, 0.646], 0.082, 0.021, [0, 0, 0])
  for (let j = 0; j < 31; j++) {
    const a = j * 2.39,
      r = 0.33 * Math.sqrt(j / 31),
      x = sin(a) * r,
      z = 0.646 + r * cos(a)
    if (lotus) m.oval(j % 3 ? '#f5e650' : sauce, [x, 1.234, z], [0.021, 0.014, 0.021])
    else if (id === 'choudoufu') m.box(iron, [x, 1.236, z], [0.089, 0.06, 0.09], [0.1, a, 0.12])
    else if (potato) m.drum('#ffc43e', [x, 1.236, z], 0.071, 0.022, 1, [0.1, a, 0.13])
    else if (rice || id === 'eyichi')
      m.box(j % 3 ? '#f78b31' : '#8c431e', [x, 1.234, z], [0.092, 0.04, j % 3 ? 0.029 : 0.077], [0, a, 0.12])
    else if (j % 3) m.oval(j % 2 ? onion : '#e97823', [x, 1.234, z], [0.078, 0.03, 0.039], [0.17, a, 0.23])
    else m.box(ivory, [x, 1.243, z], [0.081, 0.063, 0.081], [0.14, a, 0.21])
  }
  m.rod(steel, [0.158, 1.223, 0.473], [0.375, 1.562, 0.382], 0.015, 'steel')
  m.rod(wood, [0.336, 1.501, 0.398], [0.415, 1.621, 0.367], 0.021)
  for (let j = 0; j < 2; j++) {
    const z = 0.468 + j * 0.38
    m.drum(ivory, [-0.914, 1.008, z], 0.184, 0.213, 0.54)
    m.ring('#255588', [-0.914, 1.107, z], 0.179, 0.007)
    m.drum(broth, [-0.914, 1.112, z], 0.171, 0.008)
    garnish(m, -0.914, 1.125, z, 0.126, 16, lotus ? brass : onion)
    m.soft(steel, [0.909, 0.971, z], [0.559, 0.145, 0.347], undefined, 'steel')
    for (let i = 0; i < 8; i++) {
      const x = 0.716 + (i % 4) * 0.13,
        d = z - 0.071 + 0.137 * Math.floor(i / 4)
      if (j || lotus)
        m.box(lotus ? '#fbcd54' : ivory, [x, 1.082, d], [0.111, 0.112, 0.117], [0, 0.13, 0.04 * i])
      else m.oval(i % 2 ? '#a7d656' : '#60b332', [x, 1.122, d], [0.078, 0.167, 0.07], [0.36, i, 0.32])
    }
  }
}
// Side benches stay outside the chef's reach envelope (|x| < 1.2).
function supplies(m: Model, id: string, color: string) {
  const tea = id === 'tea',
    sweets = id === 'meihuagao' || id === 'oufen'
  if (tea || sweets) {
    for (const i of [-1, 1]) {
      const x = i * 1.467
      m.drum(tea ? '#765242' : '#ead4ae', [x, 1.1, -0.344], 0.112, 0.32, 0.88)
      m.drum(color, [x, 1.258, -0.344], 0.122, 0.044)
      m.drum(ivory, [x, 1.081, -0.344], 0.11, 0.113, 0.961)
      m.drum(steel, [x, 1.308, -0.344], 0.035, 0.062, 1, undefined, 'steel')
      m.rod(steel, [x, 1.343, -0.344], [x - i * 0.121, 1.325, -0.344], 0.019, 'steel')
    }
  } else if (['bbq', 'jitui', 'youyu', 'jijia', 'tiaopi'].includes(id)) {
    m.drum('#ad7951', [-1.467, 1.079, -0.299], 0.131, 0.279, 0.86)
    for (let j = 0; j < 8; j++) {
      const x = -1.467 + 0.1 * cos(j * 2.4),
        z = -0.299 + 0.082 * sin(j * 2.4)
      const y = 1.296 + (j % 3) * 0.056
      m.rod(bamboo, [-1.467, 1.163, -0.299], [x, y + 0.157, z], 0.008)
      m.oval(j % 3 ? crust : sauce, [x, y, z], [0.038, 0.077, 0.041], [0.18, 0, 0.26 * cos(j)])
    }
    for (let j = 0; j < 2; j++) {
      const x = 1.465 + 0.075 * (j ? 1 : -1)
      m.drum(j ? '#d54024' : brass, [x, 1.079, -0.334], 0.063, 0.278)
      m.drum(ivory, [x, 1.212, -0.334], 0.071, 0.038)
      m.drum('#ebc69b', [x, 1.27, -0.334], 0.014, 0.079, 2.3)
    }
  } else {
    for (const i of [-1, 1]) {
      for (let j = 0; j < 4; j++) {
        m.drum(j === 3 ? '#ead6af' : ivory, [i * 1.463, 0.994 + j * 0.038, -0.314], 0.148, 0.105, 0.621)
        m.ring(j === 3 ? color : ivory, [i * 1.463, 1.046 + j * 0.038, -0.314], 0.146, 0.007)
      }
    }
  }
  // A folded check tea towel, hanging over the edge of the side cabinet.
  m.box(ivory, [-1.543, 0.958, 0.128], [0.331, 0.04, 0.301])
  m.box(ivory, [-1.697, 0.776, 0.128], [0.035, 0.362, 0.3])
  for (const z of [0.033, 0.067, 0.198, 0.232]) {
    m.box(color, [-1.543, 0.981, z], [0.335, 0.009, 0.012])
    m.box(color, [-1.717, 0.781, z], [0.008, 0.365, 0.012])
  }
  // Compact card reader with angled screen.
  m.soft(iron, [1.461, 1.01, 0.133], [0.314, 0.129, 0.273])
  m.box(dark, [1.461, 1.126, 0.12], [0.287, 0.212, 0.034], [-0.5, 0, 0])
  m.box('#9dcdb5', [1.461, 1.139, 0.143], [0.243, 0.166, 0.013], [-0.5, 0, 0])
}
export function kitchen(m: Model, id: string, color: string) {
  supplies(m, id, color)
  if (id === 'tea') tea(m, color)
  else if (['jitui', 'jijia', 'bbq', 'youyu', 'tiaopi', 'lengmian'].includes(id)) grill(m, id)
  else if (['meihuagao', 'shengjian', 'danroubao', 'jianbing', 'jiangxiangbing'].includes(id)) griddle(m, id)
  else pot(m, id)
}
