import * as T from 'three'
import { at } from '../survey'
import { Batch, cream, iron, steel, type Palette } from './batch'

// 档口在北排楼的南墙。天花和蓝色入口单独成组，俯瞰摆摊时可以揭开。
export function arcade(p: Palette, root: T.Group) {
  const hall = new Batch(p, root, '易乐源 · 美食城'),
    lid = new Batch(p, root, '易乐源 · 入口雨棚')
  const origin = at(-91, 51.42)
  for (const b of [hall, lid]) {
    b.group.position.set(origin.x, 0, origin.z)
    b.group.rotation.y = -Math.PI / 2
  }
  const food = [
    '香酥藕夹',
    '武汉热干面',
    '鲜榨果汁',
    '烤冷面',
    '麻辣拌',
    '钟师傅土豆片',
    '手工冰粉',
    '烤面筋',
    '铁板鱿鱼',
  ]
  const wood = '#925836'
  for (let j = -4; j <= 4; j++) {
    const x = j * 5,
      c = j % 3 === 0 ? '#aa3c1d' : j % 3 === 1 ? '#496247' : '#51352a'
    hall.box(x, 2.05, -0.25, 5, 4.18, 1, '#dbd4bc')
    hall.box(x, 1.69, 0.28, 4.77, 1.65, 0.14, '#46504d')
    hall.box(x, 0.54, 0.88, 4.82, 1.08, 0.95, wood)
    for (let i = -13; i <= 13; i++) hall.box(x + i * 0.175, 0.49, 1.38, 0.11, 0.92, 0.06, '#c78754')
    hall.box(x, 1.08, 1, 4.95, 0.112, 1.02, '#e7dece')
    hall.box(x, 1.023, 1.4, 4.86, 0.04, 0.036, '#fff3da', 0, 0, 0, true)
    hall.box(x, 3.56, 0.32, 4.95, 1.03, 0.36, wood)
    for (let k = -17; k <= 17; k++) hall.box(x + k * 0.14, 3.54, 0.506, 0.042, 1.09, 0.045, '#462d21')
    hall.label(x, 3.52, 0.544, 4.26, 0.88, food[j + 4], c, cream, 2)
    for (let k = -2; k <= 2; k++) {
      const u = x + k * 0.876
      hall.box(u, 2.7, 0.69, 0.852, 0.681, 0.113, '#fff4cf', 0, 0, 0, true)
      hall.box(u, 2.93, 0.758, 0.72, 0.11, 0.018, c)
      hall.cyl(u - 0.18, 2.62, 0.759, 0.171, 0.04, k % 2 ? '#da8939' : '#c9492a', Math.PI / 2)
      for (let l = 0; l < 4; l++) hall.box(u + 0.182, 2.72 - l * 0.069, 0.763, 0.31, 0.022, 0.02, iron)
      if (k === 2) {
        hall.box(u, 1.32, 1, 0.387, 0.44, 0.116, iron, 0, -0.28)
        hall.box(u, 1.33, 1.072, 0.32, 0.353, 0.02, '#64bdc9', 0, -0.28)
      } else {
        hall.cyl(u, 1.22, 0.92, 0.284, 0.206, steel)
        for (let l = 0; l < 5; l++)
          hall.orb(
            u + Math.sin(l * 1.26) * 0.14,
            1.34,
            0.92 + Math.cos(l * 1.26) * 0.14,
            0.117,
            0.072,
            0.093,
            ['#d5842c', '#6e953c', '#f3de98', '#d35221'][k + 2],
          )
      }
    }
    for (const side of [-1, 1]) {
      hall.box(x + 2.414 * side, 2, 0.44, 0.133, 4.03, 0.75, '#b89765')
      hall.box(x + 1.21 * side, 1.692, 0.443, 0.86, 0.827, 0.144, steel)
      hall.box(x + 1.21 * side, 1.692, 0.521, 0.78, 0.635, 0.062, '#364248')
      hall.box(x + 1.21 * side, 1.992, 0.564, 0.75, 0.061, 0.062, '#f9b949', 0, 0, 0, true)
    }
    hall.pool(x, 1.76, 7, 6, true)
  }
  hall.box(-2, 0.043, 7.28, 41, 0.065, 11.7, '#bcb5a7')
  for (let i = 0; i < 41; i++) hall.box(i - 22.5, 0.079, 7.28, 0.013, 0.008, 11.69, '#83796a')
  for (let i = 0; i < 12; i++) hall.box(-2, 0.079, i + 1.41, 41, 0.008, 0.015, '#83796a')
  lid.box(-2, 4.32, 7, 41, 0.35, 14, '#d4c5a8')
  lid.box(-2, 4.56, 7, 41.24, 0.14, 14.19, '#627f94')
  for (let i = 0; i < 90; i++) lid.box(-22.38 + i * 0.455, 4.643, 7, 0.057, 0.096, 14.16, '#8199a2')
  for (let j = 0; j < 23; j++) lid.box(-2, 4.057, 3.87 + j * 0.231, 41, 0.16, 0.144, wood)
  for (const z of [1.69, 3.67, 9.19, 12.72]) {
    lid.box(-2, 4.085, z, 41, 0.071, 0.139, '#ffefbc', 0, 0, 0, true)
    for (let i = -10; i <= 8; i++) lid.cyl(i * 2, 4.06, z - 0.39, 0.119, 0.091, cream, 0, 0, true)
  }
  for (const k of [-1, 1]) lid.box(18.44, 2.13, 7 + k * 5.6, 0.62, 4.26, 0.611, '#e4decc')
  lid.box(18.49, 4.57, 7, 0.55, 1.73, 14.74, '#135299')
  lid.label(18.78, 4.57, 7, 12, 1.57, '易 乐 源    创 意 城', '#135299', '#ffe224', 0, '', Math.PI / 2)
  for (let j = 0; j < 3; j++)
    hall.box(19.17 + j * 0.39, 0.082 - j * 0.025, 7, 0.4, 0.172 - j * 0.05, 9.44, '#c0b9ab')
  hall.end()
  return lid.end()
}

// 以餐厅、维修店及旅店为不同类型的门面增加实物细节，避免一路都是封闭的玻璃窗。
export function counterDetail(b: Batch, x: number, z: number, w: number, index: number, color: string) {
  if (index % 4 === 0) {
    for (const sign of [-1, 1]) {
      const u = x + sign * w * 0.32
      b.box(u, 1.24, z + 0.52, 1.19, 2.44, 0.73, '#d3d3ca')
      b.box(u, 1.26, z + 0.91, 1.03, 2.19, 0.048, iron)
      for (let j = 0; j < 4; j++) {
        const y = 0.28 + j * 0.497
        b.box(u, y, z + 1, 1.02, 0.04, 0.24, steel)
        for (let k = -2; k <= 2; k++)
          b.cyl(
            u + 0.183 * k,
            y + 0.174,
            z + 1,
            0.066,
            0.301,
            ['#e64423', '#569564', '#f3a949', '#c3c6b8'][j],
          )
      }
      b.box(u, 2.304, z + 1, 1.05, 0.064, 0.141, cream, 0, 0, 0, true)
    }
  } else if (index % 4 !== 1) {
    const u = x + w * 0.237
    b.box(u, 0.516, z + 0.495, w * 0.38, 1.032, 0.872, color)
    b.box(u, 1.061, z + 0.59, w * 0.407, 0.094, 0.96, steel)
    b.box(u, 0.52, z + 0.951, w * 0.313, 0.637, 0.03, '#f5d792')
    for (let j = -2; j <= 2; j++) b.box(u + j * 0.288, 0.52, z + 0.976, 0.142, 0.522, 0.024, color)
    for (const side of [-1, 1]) {
      b.box(u + side * w * 0.18, 1.61, z + 0.683, 0.047, 1.045, 0.067, steel)
      b.cyl(u + side * w * 0.085, 1.222, z + 0.68, 0.321, 0.23, steel)
      for (let k = -2; k <= 2; k++) {
        b.rod(
          [u + side * w * 0.085 + k * 0.095, 1.38, z + 0.63],
          [u + side * w * 0.085 + k * 0.108, 1.67, z + 0.922],
          0.015,
          '#efbd78',
        )
        b.orb(
          u + side * w * 0.085 + k * 0.095,
          1.43,
          z + 0.678,
          0.056,
          0.09,
          0.069,
          k % 2 ? '#e78a27' : '#bf4833',
        )
      }
    }
    b.box(u, 2.149, z + 0.666, w * 0.412, 0.18, 0.76, color)
    b.box(u, 2.05, z + 0.905, w * 0.395, 0.057, 0.08, '#ffe5a6', 0, 0, 0, true)
  }
  if (index % 3 !== 2) {
    const u = x - w * 0.413
    b.box(u, 0.614, z + 1.06, 0.648, 1.211, 0.102, iron, 0, -0.154)
    b.box(u, 0.651, z + 1.124, 0.547, 1.1, 0.055, index % 2 ? color : '#ce3621', 0, -0.154)
    for (let j = 0; j < 5; j++)
      b.box(u, 0.953 - j * 0.148, z + 1.104 + j * 0.025, 0.43, 0.048, 0.027, cream, 0, -0.154)
  }
}
