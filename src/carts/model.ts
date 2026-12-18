import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

export type Point = [number, number, number]
type Surface = 'paint' | 'steel' | 'glow' | 'print'
const cube = new T.BoxGeometry()
const soft = new RoundedBoxGeometry(1, 1, 1, 1, 0.1)
const ball = new T.SphereGeometry(1, 10, 7)
const bead = new T.SphereGeometry(1, 6, 4)
const plane = new T.PlaneGeometry()
const shapes = new Map<string, T.BufferGeometry>()
function reusable(key: string, create: () => T.BufferGeometry) {
  let shape = shapes.get(key)
  if (!shape) {
    shape = create()
    shapes.set(key, shape)
  }
  return shape
}
export const pi = Math.PI
export const steel = '#c9cfce',
  iron = '#34343b',
  ivory = '#fff2d5',
  dark = '#392424',
  wood = '#b96735',
  brass = '#eead57'
const position = new T.Vector3()
const normal = new T.Vector3()
const zero: Point = [0, 0, 0]
const up = new T.Vector3(0, 1, 0)
class Batch {
  positions: number[] = []
  normals: number[] = []
  colors: number[] = []
  indices: number[] = []
  uvs: number[] = []
}

// Bake the small static pieces, including their normals and per-face colour, into
// a single indexed mesh per finish. The counter stays a single pickable group.
export class Model {
  batches: Record<Surface, Batch> = {
    paint: new Batch(),
    steel: new Batch(),
    glow: new Batch(),
    print: new Batch(),
  }
  private add(
    geo: T.BufferGeometry,
    c: string,
    p: Point,
    s: Point,
    r: Point | T.Quaternion = zero,
    surface: Surface = 'paint',
    uv?: number[],
  ) {
    const b = this.batches[surface],
      color = new T.Color(c)
    const offset = b.positions.length / 3
    const rot = r instanceof T.Quaternion ? r : new T.Quaternion().setFromEuler(new T.Euler(...r))
    const mat = new T.Matrix4().compose(new T.Vector3(...p), rot, new T.Vector3(...s))
    const nm = new T.Matrix3().getNormalMatrix(mat)
    const a = geo.attributes
    for (let n = 0; n < a.position.count; n++) {
      position.fromBufferAttribute(a.position, n).applyMatrix4(mat)
      normal.fromBufferAttribute(a.normal, n).applyNormalMatrix(nm)
      b.positions.push(position.x, position.y, position.z)
      b.normals.push(normal.x, normal.y, normal.z)
      b.colors.push(color.r, color.g, color.b)
      if (uv) b.uvs.push((uv[0] + a.uv.getX(n) * uv[2]) / 1024, 1 - (uv[1] + (1 - a.uv.getY(n)) * uv[3]) / 512)
    }
    if (geo.index) for (const i of geo.index.array) b.indices.push(offset + i)
    else for (let i = 0; i < a.position.count; i++) b.indices.push(offset + i)
  }
  box(c: string, p: Point, s: Point, r: Point = zero, m: Surface = 'paint') {
    this.add(cube, c, p, s, r, m)
  }
  soft(c: string, p: Point, s: Point, r: Point = zero, m: Surface = 'paint') {
    this.add(soft, c, p, s, r, m)
  }
  oval(c: string, p: Point, s: Point, r: Point = zero, m: Surface = 'paint') {
    this.add(Math.max(...s) < 0.077 ? bead : ball, c, p, s, r, m)
  }
  drum(
    c: string,
    p: Point,
    radius: number,
    h: number,
    base = 1,
    r: Point = zero,
    m: Surface = 'paint',
    sides = radius < 0.095 ? 10 : 16,
  ) {
    this.add(
      reusable('c' + sides + ':' + base, () => new T.CylinderGeometry(1, base, 1, sides)),
      c,
      p,
      [radius, h, radius],
      r,
      m,
    )
  }
  ring(c: string, p: Point, radius: number, tube: number, r: Point = [pi / 2, 0, 0], m: Surface = 'paint') {
    const ratio = +(tube / radius).toFixed(3)
    const sides = radius < 0.16 ? 12 : 18
    this.add(
      reusable('t' + ratio + ':' + sides, () => new T.TorusGeometry(1, ratio, 5, sides)),
      c,
      p,
      [radius, radius, radius],
      r,
      m,
    )
  }
  rod(c: string, a: Point, b: Point, r: number, m: Surface = 'paint') {
    const dir = new T.Vector3(...b).sub(new T.Vector3(...a)),
      len = dir.length()
    this.add(
      reusable('rod', () => new T.CylinderGeometry(1, 1, 1, 8)),
      c,
      [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2],
      [r, len, r],
      new T.Quaternion().setFromUnitVectors(up, dir.normalize()),
      m,
    )
  }
  decal(p: Point, w: number, h: number, uv: number[], r: Point = zero) {
    this.add(plane, '#ffffff', p, [w, h, 1], r, 'print', uv)
  }
  triangle(c: string, a: Point, b: Point, d: Point) {
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute([...a, ...b, ...d], 3))
    g.computeVertexNormals()
    this.add(g, c, zero, [1, 1, 1])
  }
  finish(texture: T.CanvasTexture) {
    const group = new T.Group()
    for (const key of Object.keys(this.batches) as Surface[]) {
      const b = this.batches[key]
      if (!b.indices.length) continue
      const geo = new T.BufferGeometry()
      geo.setAttribute('position', new T.Float32BufferAttribute(b.positions, 3))
      geo.setAttribute('normal', new T.Float32BufferAttribute(b.normals, 3))
      geo.setAttribute('color', new T.Float32BufferAttribute(b.colors, 3))
      if (b.uvs.length) geo.setAttribute('uv', new T.Float32BufferAttribute(b.uvs, 2))
      geo.setIndex(b.indices)
      const mat =
        key === 'glow'
          ? new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false })
          : key === 'print'
            ? new T.MeshStandardMaterial({
                map: texture,
                emissiveMap: texture,
                emissive: 0xffffff,
                emissiveIntensity: 0.5,
                roughness: 0.85,
              })
            : new T.MeshStandardMaterial({
                vertexColors: true,
                roughness: key === 'steel' ? 0.32 : 0.77,
                metalness: key === 'steel' ? 0.45 : 0.02,
                side: key === 'paint' ? T.DoubleSide : T.FrontSide,
              })
      const mesh = new T.Mesh(geo, mat)
      mesh.name = 'cart-' + key
      mesh.castShadow = key === 'paint'
      mesh.receiveShadow = key !== 'glow'
      group.add(mesh)
    }
    return group
  }
}
