import { Batch, cream, dark, wood, steel, iron, rand, pick, TAU } from './batch'
import { plant, drinkCase } from './shops'

const teal = '#16665d',
  red = '#a4311d',
  tile = '#e0d4bd'
function bowl(b: Batch, x: number, y: number, z: number, r = 0.16) {
  b.cyl(x, y + 0.062, z, r, 0.095, '#fff8df')
  b.cyl(x, y + 0.115, z, r * 1.07, 0.017, teal)
  b.cyl(x, y + 0.124, z, r * 0.957, 0.031, '#ffcc63')
  for (let j = 0; j < 7; j++) {
    const a = rand() * TAU,
      l = rand() * r * 0.724
    b.leaf(
      x + Math.sin(a) * l,
      y + 0.148,
      z + Math.cos(a) * l,
      0.05,
      0.028,
      0.04,
      pick(['#ef8b2c', '#815036', '#739233']),
    )
  }
}
function table(b: Batch, x: number, z: number) {
  b.pool(x, z, 1.85, 1.89, false, 0.037)
  b.box(x, 0.756, z, 1.127, 0.082, 0.841, '#d0985c')
  b.box(x, 0.706, z, 1.06, 0.069, 0.783, '#7c4930')
  for (const s of [-1, 1]) {
    for (const q of [-1, 1]) b.box(x + s * 0.432, 0.379, z + q * 0.325, 0.063, 0.692, 0.063, iron)
    const sz = z + s * 0.738
    b.cyl(x, 0.437, sz, 0.239, 0.083, red)
    b.cyl(x, 0.384, sz, 0.222, 0.034, '#592822')
    for (let j = 0; j < 3; j++) {
      const a = (TAU * j) / 3
      b.rod(
        [x + 0.19 * Math.sin(a), 0.026, sz + 0.19 * Math.cos(a)],
        [x + 0.132 * Math.sin(a), 0.391, sz + 0.132 * Math.cos(a)],
        0.029,
        iron,
      )
    }
  }
  b.box(x + 0.382, 0.88, z - 0.114, 0.206, 0.145, 0.155, teal)
  b.box(x + 0.382, 0.972, z - 0.114, 0.128, 0.077, 0.041, cream)
  b.cyl(x + 0.364, 0.894, z + 0.106, 0.071, 0.174, red)
  b.cyl(x + 0.364, 1.003, z + 0.106, 0.045, 0.062, cream)
  bowl(b, x - 0.114, 0.798, z)
  for (const t of [-1, 1]) b.box(x + 0.143, 0.816, z + 0.023 + t * 0.022, 0.364, 0.024, 0.018, dark, 0.294)
}

export function kitchen(b: Batch, back: Batch) {
  b.box(0, 0.011, -10.5, 6.99, 0.021, 5, '#847761')
  for (let i = 0; i < 14; i++)
    for (let j = 0; j < 10; j++)
      b.box(-3.25 + i * 0.5, 0.025, -8.25 - j * 0.5, 0.49, 0.01, 0.49, (j + i) % 2 ? '#dfcaa9' : '#e6d6ba')
  for (const s of [-1, 1]) {
    b.box(3.41 * s, 0.629, -10.5, 0.172, 1.26, 4.99, teal)
    b.box(3.41 * s, 1.284, -10.5, 0.184, 0.069, 4.99, wood)
  }
  back.box(0, 1.703, -12.901, 6.995, 3.405, 0.191, tile)
  back.wall(0, 1.706, -12.796, 6.664, 3.36, '#ffeacb')
  back.box(0, 0.656, -12.762, 6.66, 1.312, 0.058, teal)
  back.box(0, 1.311, -12.728, 6.66, 0.072, 0.023, wood)
  back.box(1.14, 2.385, -12.716, 3.933, 0.949, 0.126, dark)
  back.label(
    1.14,
    2.385,
    -12.647,
    3.809,
    0.868,
    '手抓饭',
    teal,
    cream,
    1,
    '羊 肉 抓 饭    ¥ 2 0      •      免 费 加 饭',
  )
  back.box(-2.376, 2.383, -12.714, 1.74, 0.966, 0.114, dark)
  back.label(-2.376, 2.382, -12.648, 1.656, 0.857, '今日供应', cream, red, 2, '大 盘 鸡    ·    酸 奶')
  drinkCase(b, -2.84, -12.267)
  b.box(-2.508, 0.483, -10.525, 1.343, 0.908, 2.382, iron)
  b.box(-2.498, 0.931, -10.525, 1.406, 0.105, 2.471, steel)
  for (let n = 0; n < 2; n++) {
    const z = -9.981 - n * 1.106,
      x = -2.471
    b.cyl(x, 1.009, z, 0.517, 0.09, dark)
    b.cyl(x, 1.093, z, 0.388, 0.076, '#ffb737', 0, 0, true)
    b.cyl(x, 1.223, z, 0.495, 0.227, iron)
    b.cyl(x, 1.358, z, 0.524, 0.066, steel)
    b.cyl(x, 1.395, z, 0.478, 0.019, '#efa842')
    for (const s of [-1, 1]) b.box(x + s * 0.55, 1.317, z, 0.141, 0.071, 0.1, dark)
    for (let k = 0; k < 52; k++) {
      const a = rand() * TAU,
        rad = Math.sqrt(rand()) * 0.436
      b.leaf(
        x + rad * Math.cos(a),
        1.42 + (1 - rad * 2) * rand() * 0.08,
        z + rad * Math.sin(a),
        0.053,
        0.05,
        0.071,
        pick(['#a3562d', '#e58723', '#ffda88', '#9e542b', '#ffbd47']),
      )
    }
    b.rod([x + 0.21, 1.399, z - 0.035], [x + 0.682, 1.736, z - 0.097], 0.029, wood)
  }
  b.box(-1.041, 0.472, -8.293, 3.67, 0.898, 0.47, teal)
  for (let j = 0; j < 31; j++) b.box(-2.789 + 0.116 * j, 0.476, -8.048, 0.048, 0.834, 0.031, '#568579')
  b.box(-1.04, 0.952, -8.289, 3.744, 0.09, 0.535, '#d5a167')
  b.box(-1.04, 0.151, -8.029, 3.67, 0.073, 0.061, '#9c6138')
  b.label(-1.057, 0.502, -8.021, 1.781, 0.474, '手抓饭', teal, cream, 1)
  b.box(-2.392, 1.19, -8.309, 0.478, 0.345, 0.061, dark, 0, -0.169)
  b.label(-2.392, 1.19, -8.241, 0.43, 0.306, '点单', red, cream)
  bowl(b, -0.754, 0.997, -8.32)
  bowl(b, -1.264, 0.997, -8.32)
  {
    b.cyl(0.504, 1.135, -8.298, 0.096, 0.271, red)
    for (let k = 0; k < 8; k++)
      b.cyl(
        0.504 + rand() * 0.098 - 0.049,
        1.348,
        -8.298 + rand() * 0.098 - 0.049,
        0.012,
        0.315,
        wood,
        rand() * 0.169,
      )
  }
  plant(b, -3.065, 0.03, -8.842, 1.12)
  plant(b, -1.376, 0.03, -12.389, 0.97)
  table(b, 2.493, -9.2)
  table(b, 2.493, -11.4)
  table(b, 0, -11.4)
  b.pool(-0.42, -10.2, 7.5, 6.1, true, 0.042)
}
