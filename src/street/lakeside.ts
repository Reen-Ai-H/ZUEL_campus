import { at, bridges, layers, xy } from '../survey'
import { Batch, cream, iron, steel } from './batch'
import { tree } from './lane'

// 只沿调查中的过水路段建桥，桥面和两边栏杆的宽度与通行判断共用。
export function lakeside(b: Batch) {
  for (const bridge of bridges) {
    const a = xy(bridge.pts[0]),
      d = xy(bridge.pts[1])
    const length = Math.hypot(d.x - a.x, d.z - a.z),
      dx = (d.x - a.x) / length,
      dz = (d.z - a.z) / length
    const angle = Math.atan2(-dz, dx)
    for (const side of [-1, 1]) {
      const start = { x: a.x - dz * side * bridge.width * 0.5, z: a.z + dx * side * bridge.width * 0.5 }
      const place = (distance: number, y: number, l: number, h: number, w: number, c: string) =>
        b.box(start.x + dx * distance, y, start.z + dz * distance, l, h, w, c, angle)
      place(length * 0.5, 0.066, length, 0.173, 0.56, '#b1aba1')
      place(length * 0.5, 1.02, length, 0.179, 0.36, '#e4dfcf')
      place(length * 0.5, 0.41, length, 0.13, 0.19, '#dbd4bc')
      const spans = Math.ceil(length / 2.53)
      for (let j = 0; j <= spans; j++) {
        const offset = (j * length) / spans
        place(offset, 0.65, 0.302, 1.3, 0.319, '#d6cfc3')
        place(offset, 1.325, 0.39, 0.141, 0.39, cream)
        if (j < spans) {
          for (let k = 1; k < 6; k++)
            place(offset + (length * k) / spans / 6, 0.705, 0.08, 0.59, 0.112, '#c9c2b6')
          if (j % 5 === 1) {
            const x = start.x + dx * offset,
              z = start.z + dz * offset
            b.cyl(x, 2.49, z, 0.075, 2.51, iron)
            b.orb(x, 3.86, z, 0.241, 0.31, 0.241, '#ffe5a6', true)
            b.halo(x, 3.88, z, 1.49)
          }
        }
      }
      const ex = start.x + dx * 1.47,
        ez = start.z + dz * 1.47
      b.box(ex, 1.12, ez, 2.44, 0.721, 0.48, '#968a7a', angle)
      b.label(
        ex + dz * 0.26 * side,
        1.13,
        ez - dx * 0.26 * side,
        2.34,
        0.59,
        bridge.name,
        '#968a7a',
        '#852320',
        0,
        '',
        angle + (side === 1 ? Math.PI : 0),
      )
    }
  }
  for (const poi of layers.pois) {
    const { x, z } = at(poi.x, poi.y)
    if (/石刻|石碑/.test(poi.name)) {
      const word = poi.name.slice(0, -2)
      b.box(x, 0.28, z, 0.98, 0.58, 4.47, '#85776c')
      b.box(x, 1.36, z, 0.67, 1.79, 3.97, '#bead91')
      for (let i = 0; i < word.length; i++)
        b.label(
          x + 0.354,
          1.36,
          z + (i - (word.length - 1) * 0.5) * 0.88,
          3.68,
          1.01,
          word[i],
          '#bead91',
          '#8c1d19',
          0,
          '',
          Math.PI / 2,
        )
    } else if (poi.name === '中国环境法之树') {
      tree(b, x, z, 2.71, false)
      b.box(x + 1.22, 0.651, z, 0.27, 1.31, 2.26, '#896441')
      b.label(x + 1.37, 0.79, z, 2.19, 0.48, poi.name, '#193f2e', cream, 0, '', Math.PI / 2)
    } else if (poi.name === '校园巴士环湖站') {
      for (const side of [-1, 1]) b.cyl(x + side * 3, 1.42, z, 0.087, 2.84, steel)
      b.box(x, 2.94, z, 7, 0.18, 2.92, '#36757a', 0, 0.122)
      b.box(x, 1.72, z, 6.17, 1.96, 0.129, steel)
      b.label(x, 2.19, z + 0.073, 5.76, 0.773, poi.name, '#21423d', cream)
      b.box(x, 0.544, z + 0.61, 4.72, 0.155, 0.71, '#864630')
    } else if (poi.name === '中南财经政法大学北门') {
      // 北门照片中的红褐色校名墙，独立于西苑两处行人门。
      const east = z + 19.84
      b.box(x, 1.62, east, 1.4, 3.24, 19.6, '#7e3029')
      b.box(x, 3.24, east, 1.69, 0.124, 19.88, '#6a312b')
      b.box(x, 0.365, east, 2.1, 0.73, 20.51, '#572c2a')
      b.label(
        x + 0.719,
        1.86,
        east,
        17.64,
        2.33,
        '中 南 财 经 政 法 大 学',
        '#76271e',
        '#ffce66',
        0,
        '',
        Math.PI / 2,
      )
      for (let i = 0; i < 36; i++) {
        const v = east + (i - 17.5) * 0.565
        b.leaf(x + 1.33, 0.55, v, 0.836, 0.602, 0.731, '#445a30')
        b.leaf(x + 1.6, 0.91, v, 0.37, 0.23, 0.329, i % 3 ? '#b63b4e' : '#edaaaa')
      }
      for (let j = -1; j <= 1; j += 2) {
        b.box(x, 1.62, z + j * 8.71, 2.43, 3.24, 1.47, '#aba089')
        b.box(x, 3.27, z + j * 8.71, 2.67, 0.2, 1.76, '#ccc2a6')
        for (let k = 0; k < 17; k++)
          b.rod([x, 0.119, z + j * (8 - k * 0.189)], [x, 1.22, z + j * (8 - (k + 2) * 0.189)], 0.038, steel)
      }
    }
  }
}

export function grandstand(b: Batch) {
  const center = at(119, -391)
  for (const side of [-1, 1]) {
    for (let k = 0; k < 8; k++) {
      const z = center.z + side * (52.5 + k * 0.88)
      b.box(center.x, k * 0.3 + 0.17, z, 94, k * 0.6 + 0.34, 0.92, k % 2 ? '#819293' : '#c2c1b7')
      for (let j = 0; j < 6; j++)
        b.box(center.x + (j - 2.5) * 15.44, k * 0.6 + 0.423, z, 14, 0.2, 0.714, j % 3 ? '#328a91' : '#c77b42')
    }
    for (let i = -3; i <= 3; i++)
      b.box(center.x + i * 15, 4.11, center.z + side * 59, 0.56, 8.22, 0.56, steel)
    b.box(center.x, 8.42, center.z + side * 55.7, 96, 0.24, 10.39, '#eee4d7', 0, side * 0.098)
  }
  const point = at(118, -309)
  for (const k of [-8, 0, 8]) b.cyl(point.x, 6.12, point.z + k, 0.28, 12.24, steel)
  b.box(point.x, 10.5, point.z, 0.93, 8.82, 20, '#b8babc')
  b.box(point.x - 0.51, 10.5, point.z, 0.26, 8.15, 19.35, '#253338')
  b.label(
    point.x - 0.658,
    10.6,
    point.z,
    17.5,
    3.56,
    '中南财经政法大学  ·  南湖体育场',
    '#172b33',
    '#f2d591',
    0,
    '',
    -Math.PI / 2,
  )
}
