import rearSurvey from '../market/returns.json' with {type:'json'}
import { streetBanners } from '../market/banners.js'
import { arcade, counterDetail } from './arcade'
import * as T from 'three'
import { at, xy, bays, laneLots, diagonal, standsOutside, southLane, layers } from '../survey'
import { Batch, cream, iron, pick, rand, skipLayout, steel, type Palette } from './batch'
import { plant } from './shops'
import { bicycle } from './lane'

function cart(b: Batch, x: number, z: number, name: string, color: string) {
  b.box(x, 0.64, z, 1.87, 0.88, 0.8, steel)
  b.box(x, 0.62, z + 0.411, 1.78, 0.69, 0.064, color)
  b.label(x, 0.635, z + 0.452, 1.71, 0.55, name, color, cream, 2)
  b.box(x, 1.09, z, 1.97, 0.08, 0.94, cream)
  for (const sign of [-1, 1]) {
    b.wheel(x + sign * 0.68, 0.23, z + 0.38, 0.23, iron)
    for (const t of [-1, 1]) b.cyl(x + sign * 0.86, 1.67, z + t * 0.36, 0.027, 1.22, steel)
    b.cyl(x + sign * 0.35, 1.21, z, 0.28, 0.17, steel)
    b.cyl(x + sign * 0.35, 1.308, z, 0.24, 0.041, sign > 0 ? '#b44325' : '#f1c078')
  }
  b.box(x, 2.24, z, 2, 0.14, 1.21, color)
  b.label(x, 2.176, z + 0.62, 2, 0.272, name, color)
  b.box(x, 2.12, z, 1.7, 0.06, 0.13, cream, 0, 0, 0, true)
  b.pool(x, z, 3.1, 2.2)
}

const colors = ['#8b2117', '#244638', '#af321b', '#be4523', '#1f4b63', '#694122', '#d06519', '#633b30']
const snacks = ['现烤苕皮', '鲜榨果汁', '烤冷面', '串串香', '鸡蛋汉堡', '手工冰粉', '烤面筋', '铁板鱿鱼']
function frontage(
  b: Batch,
  x: number,
  z: number,
  w: number,
  name: string,
  color: string,
  level: number,
  index: number,
) {
  const hotel = name.includes('汉驿旅店'),
    tea = name === '真茶屋'
  const h = level * 3.07 + 3.74
  const paint = hotel ? '#c7ab80' : pick(['#ddd4c3', '#b8aa94', '#c8c4bb', '#dfd9ce', '#b6987f'])
  if(tea){
    b.box(x,h/2+1.845,z-3,w,h-3.69,6,paint)
    b.box(x,1.845,z-4.53,w,3.69,2.97,paint)
    b.wall(x,h*.5+1.845,z+.014,w,h-3.69,paint)
  }else{
    b.box(x, h / 2, z - 3, w, h, 6, paint)
    b.wall(x, h * 0.5, z + 0.014, w, h, paint)
  }
  b.box(x, h + 0.13, z - 3, w + 0.03, 0.255, 6.4, '#d5c9b5')
  b.box(x, h + 0.28, z - 3, w - 0.19, 0.07, 5.8, '#8d897e')
  for (let j = 0; j < level; j++) {
    const y = 5.22 + 3.07 * j
    b.box(x, y - 1.41, z + 0.053, w, 0.146, 0.22, '#a69983')
    for (const side of [-1, 1]) {
      const u = x + w * 0.234 * side
      b.box(u, y, z + 0.065, w * 0.323, 1.79, 0.095, iron)
      const lit = rand() < 0.19
      b.box(
        u,
        y,
        z + 0.13,
        w * 0.299,
        1.64,
        0.051,
        lit ? '#ffc67b' : pick(['#4e6668', '#345364', '#667278', '#2c3e46']),
        0,
        0,
        0,
        lit,
      )
      for (let k = -1; k <= 1; k++) b.box(u + k * w * 0.099, y, z + 0.18, 0.04, 1.65, 0.051, steel)
      b.box(u, y + 0.386, z + 0.171, w * 0.31, 0.07, 0.05, steel)
      b.box(u, y - 0.896, z + 0.127, w * 0.34, 0.124, 0.48, cream)
      if (index % 4 === 0 && side === 1) {
        b.cyl(u, y - 1.22, z + 0.09, 1.14, 0.154, paint)
        for (let k = -6; k <= 6; k++) {
          const a = k * 0.236
          const vx = u + Math.sin(a) * 1.08,
            vz = z + 0.09 + Math.cos(a) * 1.08
          b.cyl(vx, y - 0.773, vz, 0.043, 0.85, cream)
          b.box(vx, y - 0.32, vz, 0.294, 0.079, 0.083, cream, a)
        }
      }
    }
    if (index % 2) {
      b.box(x, y - 0.49, z + 0.245, 0.81, 0.583, 0.37, '#dcd9c9')
      b.cyl(x - 0.091, y - 0.48, z + 0.443, 0.221, 0.04, iron, Math.PI / 2)
      b.rod([x + 0.42, y - 0.48, z + 0.26], [x + 0.61, y - 1.04, z + 0.095], 0.036, steel)
    }
  }
  if (index % 3 === 0) {
    b.box(x, h + 1.836, z - 3, w + 0.19, 0.155, 6.51, '#416b8e', 0, -0.065)
    for (const dx of [-1, 1])
      for (const dz of [0.4, 5.65]) b.box(x + dx * w * 0.431, h + 0.981, z - dz, 0.074, 1.79, 0.072, iron)
  }
  if(tea){
    // Reserve the glazed centre of the frontage for the real door.
    cart(b, x - 2.21, z + 1.37, '南昌拌粉', '#922d24')
    cart(b, x + 2.21, z + 1.37, '旺财爪爪', '#b75925')
    b.pool(x,z+.72,w*1.51,6.18,true)
    return
  }
  for (let j = -2; j <= 2; j++) {
    const u = x + w * 0.187 * j
    b.box(u, 1.32, z + 0.061, w * 0.182, 2.62, 0.083, iron)
    b.box(
      u,
      1.32,
      z + 0.114,
      w * 0.164,
      2.45,
      0.037,
      j === 0 ? '#221b18' : pick(['#665044', '#625d52', '#435353', '#875b40']),
    )
    b.glass(u, 1.32, z + 0.149, w * 0.161, 2.34)
    b.box(u, 2.12, z + 0.16, w * 0.162, 0.047, 0.057, steel)
    if (j !== 0) {
      for (let k = 0; k < 3; k++) b.box(u, 1.65 - 0.18 * k, z + 0.178, w * 0.108, 0.076, 0.024, cream)
      b.box(u, 0.573, z + 0.177, w * 0.154, 0.46, 0.029, color)
    }
  }
  if (!hotel) counterDetail(b, x, z, w, index, color)
  const title = hotel ? '汉驿连锁旅店' : name
  b.box(x, 3.1, z + 0.28, w - 0.07, 1.13, 0.573, color)
  b.label(
    x,
    3.1,
    z + 0.576,
    w - 0.12,
    1.06,
    title,
    color,
    cream,
    0,
    hotel ? 'H A N Y I   H O T E L' : '',
  )
  for (const y of [2.52, 3.69])
    b.box(x, y, z + 0.567, w - 0.1, 0.051, 0.075, '#fff0b2', 0, 0, 0, true)
  b.pool(x, z + 0.711, w * 1.54, 5.7, true)
  if (hotel) {
    b.cyl(x - w * 0.373, 11.37, z, 1, 11.31, '#bd9061')
    for (let i = 0; i < 14; i++) b.cyl(x - w * 0.373, 5.7 + i * 0.81, z, 1.034, 0.033, '#5b4028')
    b.box(x, 4.57, z + 1.16, w, 1.71, 0.71, '#202327')
    b.label(x, 4.57, z + 1.537, w - 0.12, 1.531, 'D&K 台球  2F', '#1e2429', '#f2ece1')
    for (let k = 0; k < 6; k++)
      b.box(
        x,
        0.06 + k * 0.094,
        z + 1.08 - k * 0.156,
        4.37,
        0.108,
        2.17 - k * 0.313,
        k % 2 ? '#365440' : '#416d4b',
      )
    for (const s of [-1, 1]) plant(b, x + 2.48 * s, 0, z + 0.711, 1.34)
  } else if (index % 3 === 0 || name.includes('杨国福')) {
    const c = name.includes('杨国福') ? '#216340' : color
    b.box(x, 2.35, z + 0.95, w - 0.31, 0.09, 1.36, c, 0, 0.2)
    b.box(x, 2.1, z + 1.58, w - 0.31, 0.27, 0.079, c)
  }
  if (index % 5 === 2 && !hotel) {
    b.box(x, 4.43, z + 1.1, 0.177, 1.05, 2.2, color)
    for (const a of [-1, 1])
      b.label(x + a * 0.098, 4.43, z + 1.1, 2.15, 0.94, name, color, cream, 0, '', (a * Math.PI) / 2)
  }
}

function wires(b: Batch) {
  for (const pole of layers.poles) {
    if(pole.y===42||pole.y===72)continue // Rebuilt with the Xiyuan kerb kit.
    const { x, z } = at(pole.x, pole.y)
    b.cyl(x, pole.h / 2, z, 0.115, pole.h, '#7d766a')
    for (const h of [1, 1.32, 1.64]) b.cyl(x, h, z, 0.122, 0.156, '#e6aa30')
    for (const h of [pole.h - 0.33, pole.h - 1.44]) {
      b.box(x, h, z, 1.75, 0.13, 0.1, iron)
      for (let j = -2; j <= 2; j++) b.cyl(x + j * 0.36, h + 0.138, z, 0.057, 0.266, '#afaca1')
    }
  }
  // 电杆旁的灰色箱体、瓷瓶和垂线是北段识别特征。
  for (const pole of layers.poles.filter((o) => [102, 192, 282, 372].includes(o.y))) {
    const { x, z } = at(pole.x, pole.y)
    b.box(x, 5.19, z + 0.49, 1.76, 1.35, 0.864, '#606d68')
    for (let i = -6; i <= 6; i++) b.box(x + i * 0.124, 5.21, z + 0.966, 0.067, 1.193, 0.136, '#88938c')
    for (const k of [-1, 0, 1]) {
      b.cyl(x + 0.67 * k, 6.05, z + 0.52, 0.081, 0.42, '#cad2b9')
      b.rod([x + 0.67 * k, 6.24, z + 0.52], [x + 0.52 * k, 7.91, z + 0.11], 0.03, iron)
    }
    b.box(x, 4.37, z + 0.99, 0.107, 0.112, 1.97, steel)
    b.box(x, 4.35, z + 1.97, 0.396, 0.226, 0.24, cream, 0, 0, 0.14)
  }
  for (const cable of layers.cables) {
    if(cable.pts[0][1]===42||cable.pts[0][1]===72)continue
    const a = xy(cable.pts[0]),
      c = xy(cable.pts[1])
    for (const k of [0, 1, 2]) {
      const point = (f: number): [number, number, number] => [
        a.x + (c.x - a.x) * f + 0.071 * k,
        8.16 - k * 0.43 - 4 * cable.sag * f * (1 - f),
        a.z + (c.z - a.z) * f + 0.079 * k,
      ]
      for (let j = 0; j < 11; j++) b.rod(point(j / 11), point((j + 1) / 11), k ? 0.019 : 0.043, '#20211e')
    }
  }
}
export function crossroad(p: Palette, root: T.Group) {
  const b = new Batch(p, root, '西苑横街 · 苕皮')
  b.group.rotation.y = -Math.PI / 2
  const corner = at(0, 5)
  b.group.position.set(corner.x, 0, corner.z)
  for (let i = 0; i < southLane.length; i++) {
    const name = southLane[i]
    frontage(b, -152 + i * 10, 0, 9.97, name, name === '真茶屋' ? '#583c2c' : colors[i % 8], i < 5 ? 2 : 3, i)
    if (i % 3 === 1) bicycle(b, -152 + i * 10, 2.22, '#327f91')
  }
  // 街角双面开店，朝主街也能看见灯箱。
  b.wall(-6.978, 6.48, -3, 6, 12.93, '#cec2ae', Math.PI / 2)
  for (let j = 0; j < 3; j++) {
    b.box(-6.87, 5.2 + j * 3.07, -3, 0.177, 1.74, 4.27, '#475b5f')
    for (let k = -3; k <= 3; k++) b.box(-6.771, 5.2 + j * 3.07, -3 + k * 0.62, 0.063, 1.74, 0.053, steel)
    b.box(-6.66, 4.28 + j * 3.07, -3, 0.77, 0.126, 4.68, cream)
  }
  b.box(-6.85, 1.36, -3, 0.34, 2.72, 5.7, '#47322a')
  b.box(-6.75, 3.14, -3, 0.52, 1.11, 6, '#563729')
  b.label(-6.474, 3.14, -3, 5.9, 1, '现烤苕皮', '#912829', cream, 1, '炭 火 现 烤', Math.PI / 2)
  for (let k = 0; k < 5; k++) {
    b.box(-6.57, 1.22, -0.62 - k * 1.163, 0.12, 2.32, 1.04, '#3a4641')
    b.label(
      -6.487,
      1.45,
      -0.62 - k * 1.163,
      0.84,
      0.55,
      ['酸豆角', '香辣', '烤肠', '里脊', '招牌'][k],
      '#eba860',
      '#492c20',
      0,
      '',
      Math.PI / 2,
    )
  }
  b.box(-6.32, 2.44, -3, 1.32, 0.085, 5.9, '#9d4828', 0, 0, -0.27)
  b.box(-5.66, 2.21, -3, 0.09, 0.16, 5.92, '#d68a51')
  b.pool(-5.6, -3, 5, 7, true)
  b.end()
  const districts = new Map<string, Batch>()
  for (const [i, { u, v, side, face, doors }] of bays.entries()) {
    if(u<128){
      // Materialised in tools/xiyuan.py. The old random stream also lays out
      // the rest of campus, outside the art replacement.
      skipLayout(side<0?[13,19,22,16,20,25,16,20][i]:[15,108,24,14,17,21,17,20][i-51])
      continue
    }
    const key = side + '/' + Math.floor(u / 65)
    if (!districts.has(key)) {
      const section = new Batch(p, root, '政院临街铺面 ' + key)
      if (side === 1) section.group.rotation.y = Math.PI
      districts.set(key, section)
    }
    const section = districts.get(key)!,
      x = -side * ((u + v) / 2 - 69),
      z = -side * (face + 5.5)
    const name =
      u === 12 && side < 0
        ? '真茶屋'
        : (doors[0]?.name ?? (u < 20 && side > 0 ? '杨国福麻辣烫' : snacks[i % 8]))
    frontage(
      section,
      x,
      z,
      v - u + 0.015,
      name,
      name === '真茶屋' ? '#563729' : name.includes('汉驿') ? '#875329' : colors[i % 8],
      name.includes('汉驿') ? 5 : 3 + (i % 3),
      i,
    )
    if (side < 0 && u < 222 && v > 204 && u < 212) {
      for (const j of [0, 1]) {
        section.box(x, 6.8 + j * 2.47, z + 0.38, 6.5, 1.56, 0.64, '#231b22')
        section.label(
          x,
          6.8 + j * 2.47,
          z + 0.72,
          6.45,
          1.49,
          j ? '欢唱量贩 KTV' : '学生专享  欢唱时光',
          j ? '#ab1729' : '#ffc92f',
          j ? cream : '#4b2920',
          2,
        )
      }
    }
    if (i % 4 === 3 && u > 100) {
      const t = ['住宿', '火锅', '旅店', '餐厅', '商店'][i % 5]
      const bg = ['#255768', '#922325', '#236340'][i % 3]
      section.box(x, 5.65, z + 1.58, 0.208, 3.29, 1.05, bg)
      for (const k of [-1, 1]) {
        section.vertical(x + k * 0.109, 6.16, z + 1.58, 0.96, t, bg, '#fff4a1', (k * Math.PI) / 2)
        section.box(x, 5.65 + k * 1.52, z + 1, 0.154, 0.103, 1.981, iron)
      }
    }
    for (const [j, shop] of doors.slice(1).entries()) {
      const y = 4.82 + j * 2.66
      section.box(x, y, z + 0.45, v - u - 0.13, 1.22, 0.46, iron)
      section.label(x, y, z + 0.692, v - u - 0.21, 1.15, shop.name, colors[(i + 3) % 8])
    }
  }
  for (const batch of districts.values()) batch.end()
  const props = new Batch(p, root, '分巷门牌、杆线、斜路夜市')
  // The two corner storefronts are now part of the south building model.
  skipLayout(10)
  for (const [i, lot] of laneLots.entries()) {
    if(rearSurvey.stores.some(o=>o.idx===i)){skipLayout(1);continue}
    const { e, n, sign, doors } = lot
    const { x, z } = at(e, n)
    const h = 3.82 + (doors.length - 1) * 1.68
    props.box(x, h * 0.5, z - 1.875 * sign, 4.74, h, 3.75, pick(['#cab398', '#bdb2a2', '#ab9884']))
    props.box(x, h + 0.045, z - 1.71 * sign, 4.89, 0.133, 4.19, i % 3 ? '#5b676c' : '#476189')
    for (let j = -2; j <= 2; j++) {
      props.box(x + j * 0.846, 1.22, z + 0.052 * sign, 0.811, 2.43, 0.12, iron)
      props.box(x + j * 0.846, 1.2, z + 0.137 * sign, 0.734, 2.28, 0.074, j === 0 ? '#3d3730' : '#546164')
      props.box(x + j * 0.846, 1.96, z + 0.18 * sign, 0.72, 0.075, 0.073, steel)
    }
    for (const [k, shop] of doors.entries()) {
      const y = 3.1 + k * 1.68
      props.box(x, y, z + 0.183 * sign, 4.68, 1.12, 0.412, colors[(i + k) % 8])
      props.label(
        x,
        y,
        z + 0.404 * sign,
        4.59,
        1.04,
        shop.name,
        colors[(i + k) % 8],
        cream,
        0,
        '',
        sign > 0 ? 0 : Math.PI,
      )
    }
    props.box(x, 2.45, z + 0.37 * sign, 4.48, 0.06, 0.23, cream, 0, 0, 0, true)
    props.pool(x, z + sign, 6, 4, true)
  }
  const canopy = arcade(p, root)
  for (const { e, n, dish } of standsOutside) {
    const c = at(e, n),
      food = new Batch(p, root, dish)
    food.group.position.set(c.x, 0, c.z)
    food.group.rotation.y = Math.PI
    cart(food, 0, 0, dish, '#ac3d1d')
    food.box(0, 2.43, 0, 2.11, 0.509, 1.24, '#f7ae31')
    food.label(0, 2.44, 0.627, 2, 0.482, dish, '#ffbe38', '#862216', 1)
    food.cyl(0.74, 0.403, 0.71, 0.184, 0.823, '#36615a')
    food.cyl(0.74, 0.83, 0.71, 0.121, 0.09, steel)
    food.box(-0.54, 0.33, 0.77, 0.742, 0.66, 0.415, '#b9793e')
    food.end()
  }
  for (let i = 0; i < 13; i++) {
    const e = 13 + i * 6.5,
      n = 0.55 * e
    const c = at(e, n)
    props.box(c.x, 0.01, c.z, 0.121, 0.012, 4.35, '#e5ac33', Math.atan(0.55))
  }
  const flags = streetBanners(root)
  wires(props)
  props.end()
  for (const [i, { e, n, angle }] of diagonal.entries()) {
    const c = at(e, n)
    const q = new Batch(p, root, '江湖区 ' + i)
    q.group.position.set(c.x, 0, c.z)
    q.group.rotation.y = angle
    cart(q, 0, 0, snacks[i % 8], colors[i % 8])
    for (let k = 0; k < 3; k++) q.box(-0.627 + k * 0.613, 1.933, 0.61, 0.529, 0.27, 0.039, cream)
    q.box(0, 2.39, 0, 3.39, 0.094, 2.23, i % 3 ? '#be2722' : '#284678', 0, -0.11)
    q.box(0, 2.341, 0.98, 3.41, 0.203, 0.087, i % 3 ? '#c22518' : '#2065ab')
    q.label(0, 0.284, 0.47, 1.8, 0.19, '便 民 服 务 点', '#aa2618', cream)
    q.cyl(-0.94, 0.37, 0.13, 0.175, 0.67, '#428884')
    q.box(0.66, 0.35, 0.89, 0.51, 0.163, 0.48, '#bb3822')
    for (let k = 0; k < 4; k++)
      q.cyl(
        0.66 + ((k % 2) - 0.5) * 0.38,
        0.17,
        0.89 + (Math.floor(k / 2) - 0.5) * 0.32,
        0.045,
        0.34,
        '#a3291f',
      )
    q.box(0, 0.244, -0.78, 1.35, 0.46, 0.54, '#aa7743')
    for (const s of [-1, 1]) {
      q.box(1.51 * s, 1.18, -0.806, 0.049, 2.36, 0.051, steel)
      q.box(1.51 * s, 1.18, 0.915, 0.049, 2.36, 0.051, steel)
      q.cyl(s * 1.08, 1.83, 0.772, 0.091, 0.16, '#ffba52', 0, 0, true)
      q.halo(s * 1.08, 1.815, 0.91, 1)
      const a = s * 1.173
      for (let k = 0; k < 3; k++)
        q.box(a, 0.196 + k * 0.264, -0.02, 0.397, 0.221, 0.61, k === 1 ? '#bd6033' : cream)
    }
    q.pool(0, 0.65, 4, 6, true)
    q.end()
  }
  return { flags, canopy }
}
