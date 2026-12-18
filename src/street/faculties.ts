import rearSurvey from '../market/returns.json' with {type:'json'}
const builtRear=new Set([...rearSurvey.west,...rearSurvey.east].map(v=>v.id))
import * as T from 'three'
import { at, campusBuildings as buildings, extent, inside, outline, xy } from '../survey'
import { Batch, type Palette, pick, steel } from './batch'
import { Finishes, Surfaces } from './surfaces'
import {courtBike} from '../wentai.ts'
import court from '../wentaiGround.json' with {type:'json'}
import { bicycle, tree } from './lane'

const tile = '#ded9cc',
  band = '#f6f2e5',
  mullion = '#385257',
  glass = '#2b555f'
const tones = ['#315961', '#284652', '#55777a', '#3b626c', '#304b53']
function entrance(
  palette: Palette,
  root: T.Group,
  x: number,
  z: number,
  a: number,
  title: string,
  sub: string,
  h: number,
  w: number,
) {
  const b = new Batch(palette, root, title)
  b.group.position.set(x, 0, z)
  b.group.rotation.y = a
  // The dining hall sits directly beside the east-west cycle lanes.
  const tight = title === '晓湖园'
  if(tight)b.group.scale.z=.32
  b.box(0, h / 2, 0.42, w, h, 0.9, glass)
  for (let i = -4; i <= 4; i++) b.box((i * w) / 9, h / 2, 0.909, 0.091, h, 0.102, steel)
  for (let i = 0; i < h; i += 1.5) b.box(0, i, 0.918, w, 0.093, 0.12, mullion)
  for (const sign of [-1, 1]) {
    b.box(sign * (w / 2 + 0.22), h / 2, 0.49, 0.49, h, 1.15, band)
    b.box(sign * (w / 2 - 0.28), 2, 3, 0.32, 4, 0.33, tile)
    b.box(sign * (w / 2 - 0.28), 0.32, 3, 0.47, 0.64, 0.47, '#938a7f')
    b.box(sign * w * 0.155, 1.65, 1.05, w * 0.295, 2.32, 0.18, '#20383e')
    b.box(sign * 0.14, 1.54, 1.16, 0.047, 0.8, 0.046, '#ffa455')
  }
  b.box(0, h + 0.085, 0.59, w + 1.47, 0.27, 1.85, band)
  b.box(0, 4, 2, w + 1.91, 0.33, 3.36, tile)
  b.box(0, 3.8, 2, w + 1.52, 0.044, 0.157, '#ffebbc', 0, 0, 0, true)
  b.box(0, 3.53, 3.67, w + 0.56, 0.91, 0.21, '#603d32')
  b.label(0, 3.53, 3.785, w + 0.49, 0.846, title, '#603d32', '#ffe39c', 1, sub)
  for (let i = 0; i < 5; i++) b.box(0, 0.06 + i * 0.1, 2, w + 0.3, 0.116, 6.44 - i * 0.74, '#b4afa6')
  b.pool(0, 3, w + 3, 6, true)
  for (const s of [-1, 1]) {
    for (let j = 0; j < 3; j++) {
      const v = s * (w * 0.5 + 2.1 + j * 2.6)
      b.box(v, 0.28, 4.4, 2.41, 0.56, 2.6, '#a69f93')
      b.leaf(v, 0.93, 4.4, 1.66, 0.92, 1.52, pick(['#4e7244', '#67843f', '#7c943e']))
      if (j === 1&&!tight) tree(b, v, 4.5, 1.24, false)
      if(tight)(b.group.userData.solids??=[]).push({x:v,z:4.4,r:.48})
    }
    for (let i = 0; i < 11; i++)
      b.leaf(
        s * (w * 0.5 + 1.36 + i * 0.56),
        0.71,
        5.64,
        0.396,
        0.323,
        0.345,
        pick(['#b94933', '#eba77a', '#f4d3a6']),
      )
  }
  b.end()
}

function tower(b: Batch, x: number, z: number, r: number, h: number, slant: number) {
  const count = 24
  for (let i = 0; i < count; i++) {
    const a = (i * 2 * Math.PI) / count,
      dx = Math.sin(a),
      dz = Math.cos(a)
    b.box(x + r * dx, h / 2, z + r * dz, r * 0.265, h, 0.18, pick(tones), a)
    b.box(x + (r + 0.14) * dx, h / 2, z + (r + 0.14) * dz, 0.074, h, 0.081, steel, a)
    for (let f = 1; f < h; f += 2.91)
      b.box(x + (r + 0.125) * dx, f, z + (r + 0.125) * dz, r * 0.27, 0.21, 0.17, mullion, a)
  }
  const lid = new T.Mesh(
    new T.CylinderGeometry(r + 0.64, r + 0.5, 0.68, 40),
    new T.MeshStandardMaterial({ color: band }),
  )
  lid.position.set(x, h + 0.32, z)
  lid.rotation.z = slant
  lid.castShadow = true
  b.group.add(lid)
}

function pavilion(b: Batch, x: number, y: number, z: number, r: number, h: number, count = 8) {
  const cap = new T.Mesh(
    new T.ConeGeometry(r, h, count),
    new T.MeshStandardMaterial({ color: '#426b72', metalness: 0.32, roughness: 0.21 }),
  )
  cap.position.set(x, y + h / 2, z)
  cap.castShadow = true
  b.group.add(cap)
  for (let i = 0; i < count; i++) {
    const a = (i * Math.PI * 2) / count
    b.rod([x, y + h + 0.09, z], [x + Math.sin(a) * r, y, z + Math.cos(a) * r], 0.091, steel)
  }
}
function edge(
  b: Batch,
  a: { x: number; z: number },
  c: { x: number; z: number },
  height: number,
  d: number,
  w: number,
  color: string,
) {
  b.box(
    (a.x + c.x) / 2,
    height,
    (a.z + c.z) / 2,
    Math.hypot(a.x - c.x, a.z - c.z) + 0.08,
    d,
    w,
    color,
    Math.atan2(a.z - c.z, c.x - a.x),
  )
}
export function faculties(p: Palette, root: T.Group, f: Finishes) {
  const blocks = new Map<string, { surfaces: Surfaces; b: Batch }>()
  for (const building of buildings) {
    if(builtRear.has(building.id))continue
    const poly = outline(building.poly)
    const { left, right, top, bottom } = extent(poly)
    const e = (left + right) / 2,
      n = (top + bottom) / 2
    // The first residential rows can sit between the orbit camera and a shop.
    // Split them from the campus batches so the shop cut does not expose the
    // insides of a rear wall. Keep the normal collision outlines in survey.ts.
    const rear = 'roof' in building && top > 27 && bottom < 111 && left < 34 && right > -45
    const key = rear ? '西苑后巷' + building.side : Math.floor(e / 175) + ',' + Math.floor(n / 175)
    if (!blocks.has(key))
      blocks.set(key, { surfaces: new Surfaces(), b: new Batch(p, root, '建筑街坊 ' + key) })
    const { surfaces, b } = blocks.get(key)!
    const name = 'name' in building ? building.name : ''
    if (name==='文泰楼'||name==='文波楼'||name==='文澜楼')continue
    const dorm = /环湖\d|中区\d|宿舍/.test(name)
    const row = 'roof' in building
    const modern = /图书馆|中原楼|文济楼|文瀚楼|文澴楼|学院|文泉楼|文波楼|文澜楼/.test(name)
    const levels = Number(building.levels) || 5,
      h = levels * (row ? 3.03 : 3.48) + 0.7
    const wall = modern ? f.ribbon : dorm ? f.dorm : f.house
    const color = row
      ? building.skin
      : dorm
        ? '#eacbaf'
        : modern
          ? '#faf9ef'
          : pick(['#dcd2bf', '#f4e4d3', '#f0eae2', '#e6e2d5'])
    const concrete = ['#bab4a4', '#b0a692', '#a3a5a1', '#948b80', '#9e9e96', '#b8b7ac'][
      Math.floor(Math.abs(e * 3 + n * 7)) % 6
    ]
    const roof =
      row && building.roof === 'red_tile'
        ? '#a95e48'
        : row && building.roof.includes('blue')
          ? '#5684aa'
          : concrete
    surfaces.area(poly, h, f.roof, roof, 11)
    for (let i = 0; i < poly.length; i++) {
      const a = poly[i],
        c = poly[(i + 1) % poly.length]
      surfaces.wall(a, c, h, levels, wall, color)
      const start = xy(a),
        end = xy(c)
      edge(b, start, end, h + 0.17, 0.42, 0.42, '#e4ded0')
      if (modern || name === '文泰楼' || name.includes('食堂')) {
        for (let k = 1; k <= levels; k++) edge(b, start, end, (k * h) / levels - 0.19, 0.34, 0.88, '#f1eee3')
        const length = Math.hypot(a[0] - c[0], a[1] - c[1]),
          count = Math.round(length / 4.5)
        for (let k = 0; k < count; k++) {
          const x = start.x + ((end.x - start.x) * k) / count,
            z = start.z + ((end.z - start.z) * k) / count
          b.box(x, h / 2, z, 0.49, h, 0.51, band)
          if (name.includes('图书馆')) b.box(x, h + 1.37, z, 0.134, 2.74, 0.134, steel)
        }
        if (name.includes('图书馆')) {
          for (const y of [h + 1.51, h + 2.72]) edge(b, start, end, y, 0.118, 0.151, band)
        }
      }
    }
    if (row && inside(e, n, poly) && right - left > 5 && top - bottom > 4) {
      const c = at(e, n)
      if (building.roof === 'flat') {
        b.box(c.x, h + 0.78, c.z, 2.49, 1.56, 2.56, '#d3c5ad')
        b.box(c.x, h + 1.6, c.z, 2.73, 0.181, 2.77, '#82796a')
        b.box(c.x - 1.26, h + 0.76, c.z, 0.09, 1.38, 0.88, '#4b5357')
        if (right - left > 8) {
          b.cyl(c.x, h + 0.61, c.z + 2.31, 0.65, 1.221, '#98a3a3')
          for (const k of [0.12, 0.54, 1.18]) b.cyl(c.x, h + k, c.z + 2.31, 0.687, 0.076, steel)
        }
      } else {
        const w = Math.min(7, top - bottom - 0.91),
          d = Math.min(8, right - left - 1.31)
        for (const sign of [-1, 1]) {
          b.box(c.x, h + 0.71, c.z + sign * d * 0.25, w, 0.13, d * 0.519, roof, 0, sign * 0.26)
          for (let j = -1; j <= 1; j++)
            b.box(c.x + j * w * 0.453, h + 0.201, c.z + sign * d * 0.452, 0.064, 0.469, 0.064, steel)
        }
      }
    }
    if (!row && right - left > 23 && top - bottom > 12) {
      for (let dx = left + 8; dx < right - 5; dx += 16)
        for (let dy = bottom + 7; dy < top - 4; dy += 17) {
          if (!inside(dx, dy, poly) || !inside(dx + 3, dy + 3, poly) || !inside(dx - 3, dy - 3, poly))
            continue
          if (name.includes('图书馆') && Math.abs(dx - 79) < 21) continue
          if (name === '中原楼' && dy < -190) continue
          const q = at(dx, dy)
          b.box(q.x, h + 0.28, q.z, 4.22, 0.54, 5.11, '#aba79b')
          b.box(q.x, h + 0.56, q.z, 4.33, 0.14, 5.24, '#ddd6c8')
          for (let i = -1; i <= 1; i++) b.box(q.x, h + 0.646, q.z + 1.59 * i, 3.89, 0.091, 1.44, '#738386')
        }
    }
    if (!row && name && right - left > 26 && top - bottom > 10 && poly.length <= 8) {
      for (let j = -1; j <= 1; j++) {
        const c = at(e + j * 3, n)
        b.box(c.x, h + 0.61, c.z, 2, 1.22, 2.68, '#b7b3a7')
        b.cyl(c.x, h + 1.23, c.z, 0.78, 0.08, mullion)
      }
    }
  }
  for (const { surfaces, b } of blocks.values()) {
    surfaces.end(b.group)
    b.end()
  }
  const b = new Batch(p, root, '校园地标')
  const lobby = (e: number, n: number, a: number, title: string, sub: string, h: number, w: number) => {
    const v = at(e, n)
    entrance(p, root, v.x, v.z, a, title, sub, h, w)
  }
  const north = Math.PI / 2
  const lib = at(79, -100)
  b.cyl(lib.x, 22.07, lib.z, 16.6, 1.74, glass)
  b.cyl(lib.x, 22.94, lib.z, 17.2, 0.29, band)
  pavilion(b, lib.x, 23, lib.z, 17, 6.72)
  for (const [e, n] of [
    [40, -78],
    [117, -78],
    [41, -124],
    [116, -124],
  ]) {
    const corner = at(e, n)
    pavilion(b, corner.x, 21.64, corner.z, 5, 2.4, 4)
  }
  lobby(79, -75.14, north, '图书馆', '中 南 财 经 政 法 大 学', 19, 15)
  const portal = at(79, -74.02)
  for (let i = 0; i < 10; i++) {
    b.box(portal.x + 4.9 - i * 0.4, i * 0.104, portal.z, 9.8 - i * 0.8, 0.146, 26 - i * 0.32, '#b9b6b0')
    if (i % 2 === 0)
      for (const s of [-1, 1]) {
        b.box(portal.x + 9.2 - i * 0.8, 0.42 + i * 0.103, portal.z + s * 11.9, 1.78, 0.71, 3.18, '#b6aea1')
        b.leaf(portal.x + 9.2 - i * 0.8, 0.92 + i * 0.103, portal.z + s * 11.9, 1.15, 0.52, 1.83, '#48603a')
      }
  }
  b.cyl(portal.x + 0.18, 10.94, portal.z, 3.82, 0.27, steel, 0, north)
  for (let k = 0; k < 12; k++) {
    const a = (k * Math.PI) / 6
    b.rod(
      [portal.x + 0.39, 10.94, portal.z],
      [portal.x + 0.39, 10.94 + 3.5 * Math.sin(a), portal.z + 3.5 * Math.cos(a)],
      0.074,
      band,
    )
  }
  for (let i = 0; i < 3; i++)
    b.label(
      portal.x + 0.29,
      17.99,
      portal.z + 4 * (i - 1),
      8.5,
      2.72,
      '图书馆'[i],
      glass,
      '#ffce6d',
      0,
      '',
      north,
    )
  for (const s of [-1, 1])
    for (let i = 0; i < 5; i++) tree(b, portal.x + 12 + i * 3.8, portal.z + s * (17 + i * 4), 1.38, false)
  for (const x of [-31, -58])
    for (let i = 0; i < 14; i++) {
      const bay=courtBike((x===-31 ? 1 : 0)+(i>=8 ? 2 : 0), i>=8 ? i-8 : i)
      const pos=at(bay.e,bay.n)
      bicycle(b, pos.x, pos.z, pick(['#429da0', '#478491', '#eba222']))
      b.group.userData.parking.at(-1).yaw=bay.yaw
      if (i % 4 === 0) {
        // Leave the east approach clear. The two camphors sit by the portal.
        const [e,n]=court.verges[i/2+(x===-31?0:1)]
        const verge = at(+e,+n)
        tree(b, verge.x, verge.z, i===4 ? 1.25 : 1.46, false)
        b.group.userData.saplings.at(-1).courtModel=true
      }
    }
  const zyl = at(-151, -205)
  tower(b, zyl.x, zyl.z, 9.8, 26.56, 0)
  for (let i = 0; i < 40; i++) {
    const a = (i * Math.PI) / 20
    b.box(zyl.x + Math.sin(a) * 9.6, 27.9, zyl.z + Math.cos(a) * 9.6, 3, 0.184, 0.23, band, a - Math.PI / 2)
  }
  lobby(-151, -215, -north, '中原楼', 'ZHONG YUAN', 7, 12)
  pavilion(b, zyl.x - 11, 7.5, zyl.z, 4.7, 2.7, 4)
  const plaza = at(-151, -242)
  for (let i = 0; i < 24; i++) {
    const a = (i * Math.PI) / 12
    b.box(plaza.x + Math.cos(a) * 12, 0.033, plaza.z + Math.sin(a) * 12, 16, 0.013, 0.134, '#ae8869', -a)
  }
  b.cyl(plaza.x, 0.33, plaza.z, 5.5, 0.66, '#c9b49f')
  for (let j = 0; j < 32; j++)
    b.leaf(
      plaza.x + Math.sin(j) * 4.5,
      0.88,
      plaza.z + Math.cos(j) * 4.5,
      0.92,
      0.61,
      0.88,
      j % 2 ? '#bc5d3f' : '#6a823f',
    )
  lobby(201, 26, -north, '晓湖园', '五 食 堂', 7.2, 11)
  lobby(246, -165, -north, '云湖园', '四 食 堂', 7.2, 11)
  // 食堂街面从轮廓南侧起算，四食堂呈 L 形，主入口位于东翼。
  for (const [e, n, w, name] of [
    [201, 26, 44, '晓湖园'],
    [246, -165, 18, '云湖园'],
  ] as const) {
    const v = at(e, n)
    b.box(v.x - 1.84, 7.72, v.z, 0.42, 1.33, w, '#d5cab5')
    b.label(v.x - 2.08, 7.72, v.z, 7.22, 1.21, name, '#756146', '#ffdf71', 0, '', -north)
    for (const side of [-1, 1]) {
      for (let j = 6.9; j < w * 0.5; j += 3.44) {
        const z = v.z + side * j
        for (const y of [1.82, 5.41]) {
          b.box(v.x - 0.5, y, z, 0.14, 3.18, 3.26, '#38636a')
          for (let k = -1; k <= 1; k++) b.box(v.x - 0.61, y, z + k * 0.99, 0.11, 3.24, 0.069, steel)
          b.box(v.x - 0.63, y + 0.86, z, 0.119, 0.059, 3.19, band)
        }
        for (let k = 0; k < 5; k++) b.box(v.x - 0.749, 6.49 + k * 0.088, z, 0.191, 0.057, 3.25, '#8d9293')
      }
    }
  }
  lobby(-454, 147, 0, '文济楼', '中 韩 新 媒 体 学 院', 15.3, 10)
  lobby(-385, -50, -north, '文澴楼', '文 澜 学 院', 17.58, 18)
  lobby(-455, 290, 0, '文瀚楼', '公 共 管 理 学 院', 17.41, 13)
  lobby(502, -33.63, -north, '南湖会堂', 'N A N H U', 13.98, 21)
  lobby(-80, -395.61, -north, '文泉楼', 'WEN QUAN', 17.56, 12)
  for (const [i, n] of [-30, -68, -106, -146].entries()) {
    lobby(i < 2 ? -215 : -226, n, 0, '环湖公寓', i + 1 + ' 栋', 6.3, 7)
  }
  for (const s of [-1, 1]) {
    const v = at(-458, s > 0 ? 169 : 124)
    b.box(v.x, 19.07, v.z, 13, 2.35, 13, '#b57868', 0.7 * s)
    b.box(v.x, 20.51, v.z, 14.2, 0.39, 14.4, '#edbaa7', 0.7 * s, 0, 0.12 * s)
  }
  for (const [cx, cz, w] of [
    [201, 26, 42],
    [247, -165, 18],
    [502, -34, 60],
    [-385, -50, 65],
  ]) {
    const p = at(cx, cz)
    for (let k = -w / 2; k <= w / 2; k += 4) {
      if (Math.abs(k) < 8) continue
      b.box(p.x - 0.57, 4, p.z + k, 0.88, 8, 0.51, tile)
      b.box(p.x - 0.84, 7.62, p.z + k, 1.83, 0.37, 4.43, band)
    }
    for (let k = -6; k <= 6; k++) {
      const q = at(cx + k * 3.63, cz - 11)
      if (Math.abs(k) > 2) bicycle(b, q.x, q.z, pick(['#428e98', '#2c606a', '#eba529']))
    }
  }
  b.vertical(lib.x + 23.1, 19.13, lib.z - 42, 2.38, '逸夫楼', '#e8e1d4', '#ad6418', north)
  b.label(zyl.x - 10.08, 20.3, zyl.z, 11.83, 2.7, '中原楼', glass, '#ffda83', 0, '', -north)
  const wh = at(-472, 330)
  tower(b, wh.x, wh.z, 7.5, 23.6, -0.083)
  b.end()
  const east = blocks.get('西苑后巷E')?.b.group
  const west = blocks.get('西苑后巷W')?.b.group
  return (westVisible:boolean, eastVisible:boolean) => {
    if (east) east.visible = eastVisible
    if (west) west.visible = westVisible
  }
}
