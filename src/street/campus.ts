import {courtPaving} from '../courtPaving.js'
import { lakeside, grandstand } from './lakeside'
import { campusRoads,en } from '../survey'
import {forecourts} from '../shuttleRoute.js'
import * as T from 'three'
import { at, xy, extent, inside, mainRoad, layers, dist2, type XY } from '../survey'
import { outside } from '../terrain'
import { skipLayout, Batch, canvas, texture, rand, iron, cream, type Palette } from './batch'
import { faculties } from './faculties'
import { tree } from './lane'
import { crossroad } from './crossroad'
import { entrances } from './gates'
import { Finishes, Surfaces } from './surfaces'

function stadium(b: Batch, poly: XY[]) {
  const { left, right, top, bottom } = extent(poly)
  const g = canvas(1024, 2048)
  g.fillStyle = '#628158'
  g.fillRect(0, 0, 1024, 2048)
  for (let i = 0; i < 9; i++) {
    const o = 45 + i * 14
    g.beginPath()
    g.roundRect(o, o, 1024 - 2 * o, 2048 - 2 * o, 512 - o)
    g.fillStyle = i === 0 ? '#b7644c' : '#668944'
    if (i === 0 || i === 8) g.fill()
    g.lineWidth = 2
    g.strokeStyle = '#f6dec3'
    g.stroke()
  }
  for (let i = 0; i < 12; i++) {
    g.fillStyle = i % 2 ? '#548150' : '#648d51'
    g.fillRect(211, 400 + i * 104, 602, 104)
  }
  g.lineWidth = 4
  g.strokeStyle = '#e9e8cb'
  g.strokeRect(211, 400, 602, 1248)
  g.strokeRect(320, 400, 384, 160)
  g.strokeRect(320, 1488, 384, 160)
  g.fillStyle = '#f5efd7'
  g.fillRect(211, 1022, 602, 4)
  g.beginPath()
  g.arc(512, 1024, 108, 0, Math.PI * 2)
  g.stroke()
  const c = at((left + right) / 2, (top + bottom) / 2)
  const ground = new T.Mesh(
    new T.PlaneGeometry(right - left, top - bottom),
    new T.MeshStandardMaterial({ map: texture(g) }),
  )
  ground.rotation.order = 'YXZ'
  ground.rotation.set(-Math.PI / 2, -Math.PI / 2, 0)
  ground.position.set(c.x, 0.018, c.z)
  ground.receiveShadow = true
  b.group.add(ground)
  for (const s of [-1, 1]) {
    const x = c.x + s * (top - bottom) * 0.3047
    b.box(x, 2.41, c.z, 0.114, 0.114, 7.32, cream)
    for (const t of [-1, 1]) {
      b.box(x, 1.2, c.z + t * 3.61, 0.11, 2.4, 0.11, cream)
      const xx = c.x + s * (top - bottom) * 0.42,
        z = c.z + t * (right - left) * 0.49
      b.cyl(xx, 9, z, 0.19, 18, '#70777a')
      b.box(xx, 18, z, 0.61, 1.97, 5.7, iron)
      for (let j = -3; j <= 3; j++) b.box(xx, 18, z + j * 0.77, 0.64, 1.31, 0.59, cream, 0, 0, 0, true)
    }
  }
}

function grove(root: T.Group) {
  skipLayout(300)
  const corridors = layers.roads.flatMap((r) =>
    r.pts.slice(1).map((p, i) => ({ a: r.pts[i], b: p, w: r.width / 2 + 0.89 })),
  )
  const clearings = layers.areas
    .filter((a) =>
      ['track', 'pitch', 'sports_centre', 'plaza', 'parking', 'swimming_pool', 'bicycle_parking'].includes(
        a.kind,
      ),
    )
    .map((a) => ({ ...extent(a.poly), poly: a.poly }))
  const grow = (e: number, n: number, scale: number, check = true) => {
    const pt = at(e, n)
    if (
      outside(pt, 1.44) ||
      clearings.some((a) => e > a.left - 1 && e < a.right + 1 && n > a.bottom - 1 && n < a.top + 1)
    )
      return
    if (Math.abs(e + 151) < 13 && n > -239 && n < -200) return
    // 门前铺装和自行车广场在调查图中没有单独的绿地边界，给食堂和会堂入口留出视线。
    if (Math.abs(e - 246) < 15 && n > -191 && n < -164) return
    if (Math.abs(e - 201) < 15 && n > 1 && n < 27) return
    if (Math.abs(e - 502) < 25 && n > -84 && n < -33) return
    if (check && corridors.some((s) => dist2(e, n, s.a, s.b) < s.w * s.w)) return
    rand()
    const tall=scale*(.86+rand()*.32)
    ;(root.userData.saplings??=[]).push({...pt,s:scale,tall})
    ;(root.userData.solids??=[]).push({...pt,r:.18*scale})
  }
  for (const a of layers.areas) {
    if (!['forest', 'wood', 'park', 'garden', 'grass', 'meadow', 'university'].includes(a.kind)) continue
    const box = extent(a.poly)
    const spacing = a.kind === 'university' ? 33 : a.kind === 'forest' || a.kind === 'wood' ? 8.8 : 13.7
    for (let e = Math.max(-701, box.left); e < Math.min(700, box.right); e += spacing)
      for (let n = Math.max(-450, box.bottom); n < Math.min(649, box.top); n += spacing) {
        const x = e + rand() * spacing,
          y = n + rand() * spacing
        if (inside(x, y, a.poly) && (y < 0 || x < -195 || x > 140)) grow(x, y, 1.21 + rand() * 1.23)
      }
  }
  for (const t of layers.trees)
    for (let j = 1; j < t.pts.length; j++) {
      const [a, b] = t.pts[j - 1],
        [c, d] = t.pts[j]
      for (let r = 0; r < 1; r += t.spacing / Math.hypot(c - a, d - b))
        grow(a + r * (c - a), b + r * (d - b), 1.51 + rand() * 0.4, false)
    }
  for (let e = -191; e < 0; e += 8.8)
    for (const n of [-22, -10]) if (e < -65 || e > -57) grow(n===-10&&e>-8?-9.4:e, n, 1.82, false)
  for (let n = -434; n < -31; n += 9.3) for (const e of [-2, 13]) grow(e, n, 1.81)
  for (let e = 21; e < 102; e += 10.4) grow(e, e * 0.55 - 9.1, 1.55, false)
  for (let e = 25; e < 99; e += 13.1) grow(e, e * 0.55 + 8.9, 1.27, false)
  for (let e = -148; e < -15; e += 10.4) grow(e, -5.8, 1.41, false)
  for (let n = 108; n < 470; n += 11)
    for (const sign of [-1, 1]) {
      grow(n * 0.104 + sign * (52 + rand() * 48), n, 1.3 + rand() * 0.8)
      grow(n * 0.104 + sign * (118 + rand() * 28), n, 1.82)
    }
  skipLayout(9)
}
export function campus(p: Palette, root: T.Group) {
  const b = new Batch(p, root, '南湖路网、湖岸和运动场')
  lakeside(b)
  const f = new Finishes(),
    s = new Surfaces()
  s.area(
    [
      [-2500, -1900],
      [2500, -1900],
      [2500, 2400],
      [-2500, 2400],
    ],
    -0.24,
    f.grass,
    '#86955e',
    13,
  )
  const colors: Record<string, string> = {
    grass: '#7b9c60',
    wood: '#67804b',
    garden: '#95a866',
    forest: '#586d43',
    park: '#709457',
    pitch: '#55927d',
    residential: '#bcae96',
    parking: '#9e9d94',
    plaza: '#dfd3be',
    retail: '#c6ad8c',
    swimming_pool: '#469baf',
    flowerbed: '#6e9549',
  }
  for (const area of layers.areas) {
    const k = area.kind
    if (k === 'sports_centre' && area.name === '新体') {
      stadium(b, [
        [67, -486],
        [171, -486],
        [171, -296],
        [67, -296],
      ])
      grandstand(b)
      continue
    }
    if (k === 'track') {
      stadium(b, area.poly)
      continue
    }
    const grass = ['grass', 'forest', 'wood', 'park', 'meadow', 'university', 'garden', 'flowerbed'].includes(
      k,
    )
    const y =
      k === 'university'
        ? -0.213
        : k === 'residential'
          ? -0.185
          : grass
            ? -0.139
            : k === 'pitch'
              ? -0.062
              : -0.114
    s.area(
      area.poly,
      y + rand() * 0.009,
      grass ? f.grass : f.stone,
      colors[k] ?? (grass ? '#8d9d66' : '#b0aa98'),
      grass ? 12 : 7,
    )
    if (k === 'pitch' && area.poly.length <= 7) {
      const ring = area.poly
      for (let i = 1; i < ring.length; i++) s.road([ring[i - 1], ring[i]], 0.22, -0.035, f.stone, '#e4e0b5')
    }
  }
  for (const water of layers.water) s.area(water.poly, -0.079, f.water, 'white', 30)
  // Dedicated bus turnbacks inside the existing open forecourts.
  for(const a of forecourts){
    const [e,n]=en(a)
    for(const r of [a.radius+.72,a.radius]){
      const edge=Array.from({length:48},(_,i)=>[e+Math.cos(i*Math.PI/24)*r,n+Math.sin(i*Math.PI/24)*r])
      if(r>a.radius)s.area(edge,-.051,f.stone,'#b6aea1')
      else s.area(edge,-.031,f.road,'#77797d')
    }
  }
  s.road([[23.7,-4.761],[30.6,-3.92],[35.57,-4.851],[40.98,-3.722],[46.6,-.604]],5.122,-.032,f.road,'#74777a')
  s.road([[-550.66,32.77],[-547.29,33.79],[-542.39,37.294],[-538.73,39.804],[-533.46,40.766]],5.63,-.032,f.road,'#74777a')
  for (const road of campusRoads) {
    const foot = road.width < 3.4
    const y = foot ? -0.049 : -0.028
    s.road(road.pts, road.width + (foot ? 0.46 : 2.89), y - 0.029, f.stone, foot ? '#c3b496' : '#b6aea1')
    s.road(road.pts, road.width, y, foot ? f.stone : f.road, foot ? '#d7c8b0' : '#74777a')
    if (road.kind === 'primary' || road.name === '厚德路') {
      for (let i = 1; i < road.pts.length; i++) {
        const a = xy(road.pts[i - 1]),
          c = xy(road.pts[i]),
          dx = c.x - a.x,
          dz = c.z - a.z
        const length = Math.hypot(dx, dz)
        for (let j = 2; j < length; j += 7)
          b.box(
            a.x + (dx * j) / length,
            0.002,
            a.z + (dz * j) / length,
            3,
            0.012,
            0.13,
            '#f3db9e',
            -Math.atan2(dz, dx),
          )
      }
    }
  }
  s.road(mainRoad, 14.2, -0.019, f.stone, '#a8a19a')
  s.road(mainRoad, 8, -0.009, f.road, '#747677')
  s.road(
    [
      [-205, -1],
      [-60, -1],
      [0, 0],
      [137, 75],
    ],
    11.5,
    -0.018,
    f.road,
    '#84817b',
  )
  s.road(
    [
      [-204, -18],
      [-204, 3],
    ],
    6,
    -0.007,
    f.stone,
    '#c2b8a7',
  )
  s.road(
    [
      [2, -16],
      [2, 4],
    ],
    11,
    -0.006,
    f.stone,
    '#afa99d',
  )
  s.area(
    [
      [-175, -246],
      [-128, -246],
      [-128, -208],
      [-175, -208],
    ],
    -0.061,
    f.stone,
    '#ded0b6',
  )
  s.area(
    [
      [-68.5, -70],
      [-6, -70],
      [-6, -25],
      [-68.5, -25],
    ],
    -0.069,
    courtPaving(),
    '#ffffff',
    4.8,
  )
  s.area(
    [
      [179, 5],
      [229, 5],
      [229, 26],
      [179, 26],
    ],
    -0.072,
    f.stone,
    '#c9beab',
  )
  s.area(
    [
      [233, -181],
      [264, -181],
      [264, -165],
      [233, -165],
    ],
    -0.069,
    f.stone,
    '#cdbda9',
  )
  s.area(
    [
      [-414, -72],
      [-359, -72],
      [-359, -49],
      [-414, -49],
    ],
    -0.066,
    f.stone,
    '#cbbfb4',
  )
  s.area(
    [
      [-111, 38],
      [-73, 38],
      [-73, 50],
      [-111, 50],
    ],
    -0.042,
    f.stone,
    '#cdc0ad',
  )
  s.area(
    [
      [-143, 38],
      [-6, 38],
      [-6, 60],
      [-143, 72],
    ],
    -0.076,
    f.stone,
    '#b5aaa1',
  )
  for (const side of [-1, 1]) {
    s.road(
      mainRoad.map(([e, n]) => [e + side * 45, n]),
      6,
      -0.051,
      f.road,
      '#a6a19c',
    )
  }
  const c = at(79, -16)
  for (let i = 0; i < 3; i++)
    b.cyl(c.x, -0.038 + i * 0.03, c.z, 11 - i * 0.83, 0.084, i % 2 ? '#ae9175' : '#d7c8b0')
  for (let i = 0; i < 5; i++) {
    const a = i * 1.2566,
      x = c.x + Math.sin(a) * 2.4,
      z = c.z + Math.cos(a) * 2.4
    b.cyl(x, 0.39, z, 0.72, 0.78, '#8c7a65')
    b.orb(x, 1.46, z, 0.65, 0.48, 0.44, '#635a40')
    b.orb(x + 0.49, 1.94, z, 0.29, 0.4, 0.26, '#766343')
    for (const sign of [-1, 1]) {
      b.rod([x + 0.4, 2.11, z], [x + 0.17, 2.41, z + sign * 0.25], 0.084, '#85775c')
      for (const t of [-1, 1])
        b.rod([x + t * 0.34, 1.35, z + sign * 0.21], [x + t * 0.41, 0.76, z + sign * 0.19], 0.063, '#574730')
    }
  }
  for (const [start, end, n] of [
    [-190, -8, -12],
    [20, 144, -40],
  ]) {
    for (let e = start; e < end; e += 23) {
      // Follow the bend and leave both riding lanes clear.
      const mid = -39.99 + (e-4.19)*1.86/(161.6-4.19)
      const { x, z } = at(e, n===-40?mid+4.68:n)
      const posts = b.group.userData.solids ??= []
      posts.push({x,z,r:.132})
      b.cyl(x,.083,z,.149,.293,'#404847')
      b.cyl(x,.375,z,.097,.39,'#2e4241')
      b.cyl(x, 3.1, z, 0.072, 6.2, '#344241')
      for(const y of [.52,.597,5.53])b.cyl(x,y,z,.081,.035,'#bcb5a5')
      b.box(x+.071,.89,z,.018,.235,.063,iron)
      b.rod([x,5.877,z],[x-.784,6.21,z],.018,'#454e4d')
      b.rod([x, 5.6, z], [x - 0.8, 6.23, z], 0.061, iron)
      b.box(x - 0.91, 6.27, z, 1.01, 0.14, 0.32, iron)
      b.box(x - 0.91, 6.17, z, 0.876, 0.09, 0.262, '#ffda8d', 0, 0, 0, true)
      b.pool(x - 1, z, 9, 10, true)
    }
  }
  for(let i=0;i<6;i++){
    const e=10.3+i*.643
    const { x, z }=at(e,-39.99+(e-4.19)*1.86/(161.6-4.19))
    b.box(x,-.018,z,7.65,.007,.344,'#e6dfcf',.0118)
  }
  for(let i=0;i<20;i++){
    const e=17.3+i*7.22
    const {x,z}=at(e,-39.99+(e-4.19)*1.86/(161.6-4.19))
    for(const side of [-1,1]){
      b.box(x+side*3.945,-.023,z,.064,.007,7.16,'#b7b4a6',.0118)
      if(i%2!==0)continue
      b.box(x+side*3.721,-.018,z,.311,.009,.554,'#474545',.0118)
      for(let j=-5;j<=5;j++)b.box(x+side*3.721,-.011,z+j*.047,.248,.009,.024,'#26262a',.0118)
    }
  }
  for (const e of [23, 33, 44, 54, 104, 114, 124, 134])
    for (const n of [-28, -15, -4]) {
      // Keep the carriageway and the eastern shuttle turnaround clear.
      const p=at(e,n===-4&&e<47?-10:n)
      tree(b,p.x,p.z,1.5,false)
    }
  b.end()
  s.end(root, false)
  grove(root)
  const showRear = faculties(p, root, f)
  const { flags, canopy } = crossroad(p, root)
  entrances(p, root)
  return (
    night: boolean,
    eye: T.Vector3,
    cutaway: boolean,
    overhead: boolean,
    t: number,
    westVisible: boolean,
    eastVisible: boolean,
  ) => {
    showRear(westVisible, eastVisible)
    flags.group.visible = !cutaway
    flags.step(t,eye)
    canopy.visible = !overhead || eye.y > 42 || Math.abs(eye.z + 85.5) > 28 || Math.abs(eye.x + 24) > 24

    f.update(night, t)
  }
}
