import * as T from 'three'
import {wornGround} from '../surfaces.js'
import {approachLighting} from '../courtLight.js'
import { canvas, texture, rand, pick } from './batch'
import { addGrade,outline, xy, type XY } from '../survey'

function repeat(g: CanvasRenderingContext2D) {
  const t = texture(g)
  t.wrapS = t.wrapT = T.RepeatWrapping
  return t
}
function grain(g: CanvasRenderingContext2D, strength: number) {
  const a = g.getImageData(0, 0, g.canvas.width, g.canvas.height)
  for (let i = 0; i < a.data.length; i += 4) {
    const v = (rand() - 0.5) * strength
    for (let j = 0; j < 3; j++) a.data[i + j] += v
  }
  g.putImageData(a, 0, 0)
}
function paving(mode: string) {
  const g = canvas(512, 512)
  g.fillStyle = '#e5e4df'
  g.fillRect(0, 0, 512, 512)
  if (mode === 'stone' || mode === 'roof') {
    const roof = mode === 'roof'
    const w = roof ? 12 : 64,
      h = roof ? 512 : 32
    for (let y = 0; y < 512; y += h)
      for (let x = -w; x < 512; x += w) {
        const left = x + (roof ? 0 : ((y / h) % 2) * 32)
        g.fillStyle = 'rgba(67,56,45,' + 0.08 * rand() + ')'
        g.fillRect(left, y, w, h)
        g.fillStyle = '#554b454d'
        g.fillRect(left, y, roof ? 3 : 1, h)
        g.fillRect(left, y, w, 1)
        g.fillStyle = '#fff9e799'
        g.fillRect(left + 2, y + 1, roof ? 2 : w, roof ? h : 1)
      }
  }
  if (mode === 'asphalt') {
    for (let j = 0; j < 26; j++) {
      g.strokeStyle = '#241e1b36'
      g.lineWidth = 0.6 + rand()
      let x = rand() * 512,
        y = rand() * 512
      g.beginPath()
      g.moveTo(x, y)
      for (let i = 0; i < 9; i++) {
        x += rand() * 13 - 3
        y += rand() * 13 - 5
        g.lineTo(x, y)
      }
      g.stroke()
    }
  }
  for (let i = 0; i < 330; i++) {
    const x = rand() * 512,
      y = rand() * 512,
      r = rand() * 38 + 3
    const a = g.createRadialGradient(x, y, 0, x, y, r)
    a.addColorStop(0, '#37291216')
    a.addColorStop(1, '#51360f00')
    g.fillStyle = a
    g.fillRect(x - r, y - r, 2 * r, 2 * r)
  }
  grain(g, mode === 'grass' ? 88 : mode === 'asphalt' ? 54 : 24)
  const map = repeat(g)
  if(['asphalt','grass','stone'].includes(mode)) return approachLighting(wornGround(map,mode))
  return new T.MeshStandardMaterial({
    map,
    vertexColors: true,
    bumpMap: map,
    bumpScale: mode === 'grass' ? 0.06 : 0.022,
    roughness: mode === 'asphalt' ? 0.54 : 0.84,
  })
}
function facade(mode: string) {
  // 四间一组，窗台阴影、窗帘、瓷砖、排水痕及窗格反射在同一张重复贴图内。
  const g = canvas(1024, 1024),
    glow = canvas(1024, 1024)
  g.fillStyle = '#c4beb1'
  g.fillRect(0, 0, 1024, 1024)
  glow.fillStyle = 'black'
  glow.fillRect(0, 0, 1024, 1024)
  for (let y = 0; y < 1024; y += 8)
    for (let x = 0; x < 1024; x += 16) {
      const v = 226 + rand() * 26
      g.fillStyle = 'rgb(' + v + ',' + v + ',' + (v - 3) + ')'
      g.fillRect(x, y, 15.2, 7.25)
    }
  for (let j = 0; j < 16; j++) {
    const x = (j % 4) * 256,
      y = Math.floor(j / 4) * 256
    const wide = mode === 'ribbon',
      l = x + (wide ? 3 : 38),
      w = wide ? 250 : 180,
      top = y + 43
    g.fillStyle = '#4e3d2f55'
    g.fillRect(x, y, 256, 5)
    const shade = g.createLinearGradient(0, y, 0, y + 67)
    shade.addColorStop(0, '#2e241f6e')
    shade.addColorStop(1, '#422e2300')
    g.fillStyle = shade
    g.fillRect(x, y, 256, 67)
    for (let k = 0; k < 31; k++) {
      g.fillStyle = '#523c2110'
      g.fillRect(x + rand() * 254, y + rand() * 256, rand() * 5, rand() * 63)
    }
    g.fillStyle = '#504e4a'
    g.fillRect(l - 5, top - 6, w + 10, 155)
    const pan = g.createLinearGradient(0, top, 0, top + 144)
    pan.addColorStop(0, '#202e37')
    pan.addColorStop(0.38, pick(['#506879', '#617584', '#455b68', '#8499a0']))
    pan.addColorStop(0.66, '#35474a')
    pan.addColorStop(1, '#172c2f')
    g.fillStyle = pan
    g.fillRect(l, top, w, 144)
    for (let i = 0; i < 4; i++) {
      const left = l + (i * w) / 4
      if (rand() < 0.35) {
        g.fillStyle = pick(['#d6ccad93', '#958978b8', '#464b43ad'])
        g.fillRect(left, top, w * 0.21, 144)
      }
      if (rand() < 0.24) {
        glow.fillStyle = pick(['#ffcf81', '#dca065', '#a59077'])
        glow.fillRect(left + 3, top + 4, w / 4 - 7, 30)
        glow.fillRect(left + 3, top + 42, w / 4 - 7, 99)
      }
      g.fillStyle = '#babab2'
      g.fillRect(left, top, 3, 144)
    }
    g.fillStyle = '#c7c9c5'
    g.fillRect(l, top + 36, w, 3)
    g.fillStyle = '#4838266b'
    g.fillRect(l - 7, top + 151, w + 14, 8)
    g.fillStyle = '#fff8ed'
    g.fillRect(l - 8, top + 145, w + 16, 7)
    if (mode === 'dorm') {
      g.fillStyle = '#615444'
      g.fillRect(x + 13, y + 155, 230, 70)
      g.fillStyle = '#c8bfb2'
      g.fillRect(x + 11, y + 197, 234, 26)
      for (let r = 0; r < 25; r++) g.fillRect(x + 14 + 9 * r, y + 152, 3, 49)
      g.fillRect(x + 10, y + 152, 235, 5)
    }
  }
  grain(g, 16)
  const map = repeat(g)
  return new T.MeshStandardMaterial({
    map,
    side: T.DoubleSide,
    vertexColors: true,
    emissiveMap: repeat(glow),
    emissive: 0xffffff,
    emissiveIntensity: 0.12,
    roughness: 0.61,
  })
}
// 有方向的细浪让低角度日照在水面上形成断续高光。纹理循环平移，地图轮廓与岸线保持不动。
function lake() {
  const g = canvas(512, 512)
  g.fillStyle = '#548a96'
  g.fillRect(0, 0, 512, 512)
  for (let j = 0; j < 4200; j++) {
    const x = rand() * 512,
      y = rand() * 512,
      w = rand() * 33 + 6
    g.strokeStyle = j % 3 ? '#315a661d' : '#c0e7ea38'
    g.lineWidth = rand() * 1.7 + 0.5
    for (const u of x + w > 512 ? [x, x - 512] : [x]) {
      g.beginPath()
      g.moveTo(u, y)
      g.quadraticCurveTo(u + w * 0.6, y + rand() * 6 - 3, u + w, y - 2)
      g.stroke()
    }
  }
  const map = repeat(g)
  return new T.MeshStandardMaterial({name:'南湖 · 水域',map,roughness:.26})
}
export class Finishes {
  grass = paving('grass')
  road = paving('asphalt')
  stone = paving('stone')
  roof = paving('roof')
  house = facade('house')
  ribbon = facade('ribbon')
  dorm = facade('dorm')
  water = lake()
  update(night: boolean, t: number) {
    this.water.map!.offset.set(t * 0.003, t * 0.005)
    for (const mat of [this.house, this.ribbon, this.dorm]) mat.emissiveIntensity = night ? 1.35 : 0.13
  }
}
type Stream = { positions: number[]; uv: number[]; colors: number[]; indices: number[] }
// 同材质的实测多边形共用一个网格，避免为每条路或每扇窗发起一次绘制。
export class Surfaces {
  private data = new Map<T.Material, Stream>()
  private get(mat: T.Material) {
    if (!this.data.has(mat)) this.data.set(mat, { positions: [], uv: [], colors: [], indices: [] })
    return this.data.get(mat)!
  }
  area(poly: XY[], y: number, mat: T.Material, tint: string, unit = 7) {
    if(mat.name!=='南湖 · 水域')addGrade(poly,y)
    const ring = outline(poly)
    if (ring.length < 3) return
    const a = this.get(mat),
      base = a.positions.length / 3,
      c = new T.Color(tint)
    const contour = ring.map((p) => new T.Vector2(p[0], p[1]))
    const triangles = T.ShapeUtils.triangulateShape(contour, [])
    for (const p of ring) {
      const { x, z } = xy(p)
      a.positions.push(x, y, z)
      a.uv.push(z / unit, x / unit)
      a.colors.push(c.r, c.g, c.b)
    }
    for (const [i, j, k] of triangles) a.indices.push(base + i, base + j, base + k)
  }
  wall(p: XY, q: XY, h: number, levels: number, mat: T.Material, tint: string) {
    const a = this.get(mat),
      base = a.positions.length / 3,
      c = new T.Color(tint)
    const start = xy(p),
      end = xy(q)
    const u = Math.max(1, Math.round(Math.hypot(start.x - end.x, start.z - end.z) / 3.68)) / 4
    a.positions.push(start.x, -0.13, start.z, end.x, -0.13, end.z, end.x, h, end.z, start.x, h, start.z)
    a.uv.push(0, 0, u, 0, u, levels / 4, 0, levels / 4)
    for (const light of [0.59, 0.59, 1, 1]) a.colors.push(c.r * light, c.g * light, c.b * light)
    a.indices.push(base, base + 1, base + 2, base + 2, base + 3, base)
  }
  road(pts: XY[], width: number, y: number, mat: T.Material, tint: string) {
    // 斜接转角，锐角处限制外伸宽度
    const normal = (i: number) => {
      const a = pts[Math.max(0, i - 1)],
        b = pts[Math.min(pts.length - 1, i + 1)]
      return new T.Vector2(a[1] - b[1], b[0] - a[0]).normalize().multiplyScalar(width / 2)
    }
    const sides = pts.map(([e, n], i) => {
      const v = normal(i)
      return [
        [e + v.x, n + v.y],
        [e - v.x, n - v.y],
      ]
    })
    for (let i = 1; i < pts.length; i++) this.area([...sides[i - 1], sides[i][1], sides[i][0]], y, mat, tint)
  }
  end(parent: T.Object3D, cast = true) {
    for (const [mat, a] of this.data) {
      const g = new T.BufferGeometry()
      g.setIndex(a.indices)
      g.setAttribute('position', new T.Float32BufferAttribute(a.positions, 3))
      g.setAttribute('color', new T.Float32BufferAttribute(a.colors, 3))
      g.setAttribute('uv', new T.Float32BufferAttribute(a.uv, 2))
      g.computeVertexNormals()
      const mesh = new T.Mesh(g, mat)
      mesh.castShadow = cast && a.positions.some((val,i)=>i%3===1 && val>.111)
      mesh.receiveShadow = true
      parent.add(mesh)
    }
    this.data.clear()
  }
}
