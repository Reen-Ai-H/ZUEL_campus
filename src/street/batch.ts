import * as T from 'three'

export const TAU = 2 * Math.PI
let seed = 2821
export function rand() {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
  return seed / 4294967296
}
export const pick = <A>(a: A[]) => a[Math.floor(rand() * a.length)]

export const cream = '#fff1c8',
  iron = '#364148',
  wood = '#bc7846',
  dark = '#302824',
  steel = '#aeb8b1'
const cube = new T.BoxGeometry(),
  flat = new T.PlaneGeometry(),
  ball = new T.IcosahedronGeometry(1, 0),
  tube = new T.CylinderGeometry(1, 1, 1, 5, 1, true),
  pipe = new T.CylinderGeometry(1, 1, 1, 8),
  rim = new T.TorusGeometry(1, 0.07, 4, 16),
  orb = new T.SphereGeometry(1, 9, 6)
type C = string | number
type V = [number, number, number]
const pos = new T.Vector3(),
  nor = new T.Vector3(),
  rgb = new T.Color(),
  rot = new T.Quaternion(),
  eu = new T.Euler(),
  sy = new T.Vector3(0, 1, 0)
const m = new T.Matrix4(),
  scale = new T.Vector3(),
  normalMat = new T.Matrix3()
export function canvas(w: number, h: number) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  return c.getContext('2d')!
}
export function texture(g: CanvasRenderingContext2D) {
  const t = new T.CanvasTexture(g.canvas)
  t.anisotropy = 4
  t.colorSpace = T.SRGBColorSpace
  return t
}
// Jump the deterministic stream left by the former mesh generator. This
// keeps all existing market and roadside placements stable across versions.
export function skipLayout(n:number){
  let a=1664525,b=1013904223
  while(n){
    if(n&1)seed=(Math.imul(seed,a)+b)>>>0
    b=(Math.imul(b,a)+b)>>>0
    a=Math.imul(a,a)>>>0
    n>>>=1
  }
}
const signAtlas = { width: 4096, height: 3072, columns: 12, cellWidth: 340, cellHeight: 68 }
export class Palette {
  glass = new T.MeshStandardMaterial({
    color: 0xb7dee3,
    roughness: 0.23,
    transparent: true,
    opacity: 0.19,
    depthWrite: false,
  })
  paint = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.82 })
  lit = new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false })
  atlas = canvas(signAtlas.width, signAtlas.height)
  signs = new T.MeshStandardMaterial({
    map: texture(this.atlas),
    emissive: 0xffffff,
    roughness: 0.68,
    emissiveIntensity: 0.42,
  })
  shade: T.MeshBasicMaterial
  light: T.MeshBasicMaterial
  wall: T.MeshStandardMaterial
  labels = new Map<string, number>()
  constructor() {
    skipLayout(345*6)
    this.signs.emissiveMap = this.signs.map
    const a = canvas(128, 128),
      grad = a.createRadialGradient(64, 64, 0, 64, 64, 64)
    grad.addColorStop(0, 'white')
    grad.addColorStop(0.52, 'rgba(255,255,255,.45)')
    grad.addColorStop(1, 'rgba(255,255,255,0)')
    a.fillStyle = grad
    a.fillRect(0, 0, 128, 128)
    this.shade = new T.MeshBasicMaterial({
      map: texture(a),
      color: 0x341e19,
      transparent: true,
      depthWrite: false,
      opacity: 0.44,
    })
    this.light = new T.MeshBasicMaterial({
      map: this.shade.map,
      color: 0xffb458,
      transparent: true,
      depthWrite: false,
      opacity: 0.22,
      blending: T.AdditiveBlending,
    })
    const w = canvas(512, 512)
    w.fillStyle = '#c8c4be'
    w.fillRect(0, 0, 512, 512)
    for (let j = 0; j < 32; j++)
      for (let i = 0; i < 16; i++) {
        const v = 240 + rand() * 15
        w.fillStyle = 'rgb(' + v + ',' + v + ',' + v + ')'
        w.fillRect(32 * i, 16 * j, 31, 15)
      }
    for (let i = 0; i < 80; i++) {
      const x = rand() * 512,
        y = rand() * 512
      w.fillStyle = 'rgba(72,52,33,.09)'
      w.fillRect(x, y, 1 + rand() * 7, 20 + rand() * 135)
    }
    const map = texture(w)
    map.wrapS = map.wrapT = T.RepeatWrapping
    this.wall = new T.MeshStandardMaterial({
      map,
      vertexColors: true,
      bumpMap: map,
      bumpScale: 0.023,
      roughness: 0.67,
    })
  }
  label(title: string, bg: string, fg: string, style: number, sub: string, ratio = 5) {
    const { width, height, columns, cellWidth, cellHeight } = signAtlas
    const id = [title, bg, fg, style, sub, Math.round(ratio)].join()
    let i = this.labels.get(id)
    if (i === undefined) {
      i = this.labels.size
      if (i >= columns * Math.floor(height / cellHeight)) throw Error('Street sign atlas full')
      this.labels.set(id, i)
      const g = this.atlas
      g.save()
      g.translate((i % columns) * cellWidth, Math.floor(i / columns) * cellHeight)
      g.scale(cellWidth / 512, cellHeight / 102)
      g.fillStyle = bg
      g.fillRect(0, 0, 512, 102)
      const glow = g.createLinearGradient(0, 0, 0, 102)
      glow.addColorStop(0, 'rgba(255,247,194,.12)')
      glow.addColorStop(0.9, 'rgba(0,0,0,.10)')
      g.fillStyle = glow
      g.fillRect(0, 0, 512, 102)
      g.strokeStyle = fg
      g.fillStyle = fg
      if (style === 1 || style === 2) {
        g.lineWidth = 2
        g.strokeRect(8, 7, 496, 88)
      }
      if (style === 1)
        for (const x of [28, 484])
          for (const y of [23, 51, 79]) {
            g.save()
            g.translate(x, y)
            g.rotate(0.785)
            g.fillRect(-7, -7, 14, 14)
            g.restore()
          }
      g.textAlign = 'center'
      g.textBaseline = 'middle'
      if (sub) {
        g.font = 'bold 23px "Microsoft YaHei", sans-serif'
        g.fillText(sub, 256, 81, 418)
      }
      const family =
        style === 1 ? '"STXingkai","KaiTi"' : style === 2 ? '"KaiTi","SimSun"' : '"Microsoft YaHei","SimHei"'
      g.font = '900 ' + (sub ? 62 : 74) + 'px ' + family + ', sans-serif'
      g.shadowColor = 'rgba(54,13,5,.48)'
      g.shadowOffsetY = 2
      g.shadowBlur = 2
      const step = Math.min((style === 1 ? 405 : 461) / title.length, 450 / Math.max(ratio, 1))
      g.translate(256, sub ? 42 : 55)
      g.scale(Math.min(4.8, 5 / Math.max(1, ratio)), 1)
      Array.from(title).forEach((c, j) =>
        g.fillText(c, ((step * ratio) / 5) * (j - (title.length - 1) / 2), 0, (step * 0.95 * ratio) / 5),
      )
      g.restore()
    }
    return [
      ((i % columns) * cellWidth + 2) / width,
      1 - ((Math.floor(i / columns) + 1) * cellHeight - 2) / height,
      (cellWidth - 4) / width,
      (cellHeight - 4) / height,
    ]
  }
}
type Stream = { p: number[]; n: number[]; c: number[]; uv: number[]; i: number[] }
/** Static primitives are transformed directly into indexed streams, one draw per material per cutaway layer. */
export class Batch {
  group = new T.Group()
  streams = new Map<T.Material, Stream>()
  constructor(
    public palette: Palette,
    parent: T.Object3D,
    name: string,
  ) {
    this.group.name = name
    parent.add(this.group)
  }
  private add(
    geo: T.BufferGeometry,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    color: C,
    mat: T.Material,
    rotation: T.Quaternion,
    uv?: number[],
  ) {
    let a = this.streams.get(mat)
    if (!a) this.streams.set(mat, (a = { p: [], n: [], c: [], uv: [], i: [] }))
    m.compose(pos.set(x, y, z), rotation, scale.set(w, h, d))
    normalMat.getNormalMatrix(m)
    rgb.set(color)
    const { position, normal, uv: tex } = geo.attributes,
      base = a.p.length / 3
    for (let j = 0; j < position.count; j++) {
      pos.fromBufferAttribute(position, j).applyMatrix4(m)
      nor.fromBufferAttribute(normal, j).applyNormalMatrix(normalMat)
      const l = mat === this.palette.paint || mat === this.palette.wall ? (position.getY(j) < 0 ? 0.8 : 1) : 1
      a.p.push(pos.x, pos.y, pos.z)
      a.n.push(nor.x, nor.y, nor.z)
      a.c.push(rgb.r * l, rgb.g * l, rgb.b * l)
      if (uv) a.uv.push(uv[0] + tex.getX(j) * uv[2], uv[1] + tex.getY(j) * uv[3])
      else a.uv.push(tex.getX(j), tex.getY(j))
    }
    if (geo.index) for (let j = 0; j < geo.index.count; j++) a.i.push(base + geo.index.getX(j))
    else for (let j = 0; j < position.count; j++) a.i.push(base + j)
  }
  box(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    c: C,
    ry = 0,
    rx = 0,
    rz = 0,
    lit = false,
  ) {
    this.add(
      cube,
      x,
      y,
      z,
      w,
      h,
      d,
      c,
      lit ? this.palette.lit : this.palette.paint,
      rot.setFromEuler(eu.set(rx, ry, rz, 'YXZ')),
    )
  }
  glass(x: number, y: number, z: number, w: number, h: number) {
    this.add(flat, x, y, z, w, h, 1, 0xffffff, this.palette.glass, rot.identity())
  }
  wall(x: number, y: number, z: number, w: number, h: number, c: C, ry = 0) {
    this.add(flat, x, y, z, w, h, 1, c, this.palette.wall, rot.setFromAxisAngle(sy, ry), [0, 0, w / 4, h / 4])
  }
  cyl(x: number, y: number, z: number, r: number, h: number, c: C, rx = 0, rz = 0, lit = false) {
    this.add(
      pipe,
      x,
      y,
      z,
      r,
      h,
      r,
      c,
      lit ? this.palette.lit : this.palette.paint,
      rot.setFromEuler(eu.set(rx, 0, rz)),
    )
  }
  rod(from: V, to: V, r: number, c: C) {
    const [x, y, z] = from,
      [u, v, w] = to
    const h = pos.set(u - x, v - y, w - z).length()
    this.add(
      tube,
      (x + u) * 0.5,
      (y + v) * 0.5,
      (z + w) * 0.5,
      r,
      h,
      r,
      c,
      this.palette.paint,
      rot.setFromUnitVectors(sy, pos.normalize()),
    )
  }
  leaf(x: number, y: number, z: number, w: number, h: number, d: number, c: C) {
    this.add(
      ball,
      x,
      y,
      z,
      w,
      h,
      d,
      c,
      this.palette.paint,
      rot.setFromEuler(eu.set(rand() * 0.4, rand() * TAU, rand() * 0.4)),
    )
  }
  orb(x: number, y: number, z: number, w: number, h: number, d: number, c: C, lit = false) {
    this.add(orb, x, y, z, w, h, d, c, lit ? this.palette.lit : this.palette.paint, rot.identity())
  }
  wheel(x: number, y: number, z: number, r: number, c: C) {
    this.add(rim, x, y, z, r, r, r, c, this.palette.paint, rot.identity())
  }
  label(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    title: string,
    bg: string,
    fg = cream,
    style = 0,
    sub = '',
    ry = 0,
  ) {
    this.add(
      flat,
      x,
      y,
      z,
      w,
      h,
      1,
      0xffffff,
      this.palette.signs,
      rot.setFromAxisAngle(sy, ry),
      this.palette.label(title, bg, fg, style, sub, w / h),
    )
  }
  vertical(
    x: number,
    top: number,
    z: number,
    step: number,
    title: string,
    bg: string,
    fg: string,
    angle: number,
  ) {
    // 每个字使用独立的方形裁片，避免把横排字挤成长条
    for (const [i, ch] of Array.from(title).entries()) {
      const [u, v, w, h] = this.palette.label(ch, bg, fg, 0, '')
      this.add(
        flat,
        x,
        top - i * step,
        z,
        step,
        step,
        1,
        0xffffff,
        this.palette.signs,
        rot.setFromAxisAngle(sy, angle),
        [u + w * 0.4, v, w * 0.2, h],
      )
    }
  }
  halo(x: number, y: number, z: number, r: number) {
    for (const side of [-1, 1])
      this.add(
        flat,
        x,
        y,
        z,
        r,
        r,
        1,
        0xffffff,
        this.palette.light,
        rot.setFromEuler(eu.set(-0.61, side === 1 ? 0 : Math.PI, 0, 'YXZ')),
      )
  }
  pool(x: number, z: number, w: number, d: number, light = false, y = 0.017) {
    this.add(
      flat,
      x,
      y,
      z,
      w,
      d,
      1,
      0xffffff,
      light ? this.palette.light : this.palette.shade,
      rot.setFromEuler(eu.set(-Math.PI / 2, 0, 0)),
    )
  }
  end() {
    for (const [mat, a] of this.streams) {
      const g = new T.BufferGeometry()
      g.setAttribute('position', new T.Float32BufferAttribute(a.p, 3))
      g.setAttribute('normal', new T.Float32BufferAttribute(a.n, 3))
      g.setAttribute('color', new T.Float32BufferAttribute(a.c, 3))
      g.setAttribute('uv', new T.Float32BufferAttribute(a.uv, 2))
      g.setIndex(a.i)
      const o = new T.Mesh(g, mat)
      o.castShadow = mat === this.palette.paint
      o.receiveShadow = o.castShadow || mat === this.palette.wall
      o.renderOrder = mat === this.palette.light ? 3 : mat === this.palette.shade ? 2 : 0
      this.group.add(o)
    }
    this.streams.clear()
    return this.group
  }
}
