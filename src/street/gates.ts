import * as T from 'three'
import { gates } from '../survey'
import { at, xy, walls, zoneRail, layers } from '../survey'
import { Batch, type Palette, cream, steel } from './batch'

const alloy='#b6bfc1',green='#235648'
function borders(palette: Palette,root:T.Group) {
  const grids=new Map<number,Batch>()
  function sector(x:number,z:number){
    const index=Math.floor(x/89)*2048+Math.floor(z/89)
    let grid=grids.get(index)
    if(!grid){
      grid=new Batch(palette,root,'围栏 · 分区 '+index)
      grids.set(index,grid)
    }
    return grid
  }
  for (const wall of walls)
    for (let i = 1; i < wall.pts.length; i++) {
      const a = xy(wall.pts[i - 1]),
        c = xy(wall.pts[i]),
        dx = c.x - a.x,
        dz = c.z - a.z
      const len = Math.hypot(dx, dz),
        yaw = Math.atan2(dx, dz)
      const part = (fraction: number, h: number, w: number, height: number, d: number, color: string) =>
        sector(a.x+dx*fraction,a.z+dz*fraction).box(a.x + dx * fraction, h, a.z + dz * fraction, w, height, d, color, yaw)
      if (wall.kind !== 'campus') {
        part(0.5, wall.height / 2, 0.28, wall.height, len, '#a69583')
        continue
      }
      part(0.5, 0.22, 0.53, 0.44, len, '#8e887d')
      part(0.5, 0.46, 0.59, 0.09, len, '#bcb7ac')
      for (const h of [0.61, 1.89, 2.09]) part(0.5, h, 0.079, 0.077, len, green)
      const count = Math.ceil(len / 0.223)
      for (let j = 0; j < count; j++)
        part(j / count, 1.33, j % 14 ? 0.042 : 0.137, 1.82, j % 14 ? 0.043 : 0.14, green)
    }
  for (const pts of [...zoneRail, layers.barriers_overlay[2].pts]) {
    const a = xy(pts[0]),
      c = xy(pts[1]),
      dx = c.x - a.x,
      dz = c.z - a.z
    const len = Math.hypot(dx, dz),
      count = Math.ceil(len / 2),
      yaw = Math.atan2(-dz, dx)
    for (let k = 0; k < count; k++) {
      const x = a.x + (dx * k) / count,
        z = a.z + (dz * k) / count
      const b=sector(x,z)
      for (const y of [0.18, 0.8])
        b.box(x + dx / count / 2, y, z + dz / count / 2, len / count, 0.055, 0.043, cream, yaw)
      b.cyl(x, 0.46, z, 0.056, 0.92, cream)
      b.cyl(x, 0.78, z, 0.06, 0.105, '#c32921')
      for (let j = 1; j < 7; j++)
        b.box(x + (dx * j) / count / 7, 0.476, z + (dz * j) / count / 7, 0.02, 0.608, 0.02, cream)
    }
  }
  for(const b of grids.values())b.end()
}
function northGate(b: Batch) {
  const { x, z } = at(layers.gates[1].x, layers.gates[1].y),
    brick = '#9d5345'
  const arm = xy(layers.barriers_overlay[3].pts[0])
  b.box(arm.x, 0.68, arm.z + 0.39, 0.61, 1.36, 0.48, '#e59e23')
  for (let i = 0; i < 11; i++)
    b.box(
      arm.x,
      1.27 + i * 0.324,
      arm.z + 0.44 + i * 0.097,
      0.118,
      0.345,
      0.175,
      i % 2 ? cream : '#bf3730',
      -0.01,
      -0.294,
    )
  b.box(x, 9.46, z, 10, 9.12, 28, brick)
  for (const s of [-1, 1]) {
    b.box(x, 2.44, z + s * 9, 10, 4.91, 10, tile)
    b.box(x, 14.1, z, 10.62, 0.25, 28.56, cream)
    b.wall(x + s * 5.02, 9.46, z, 28, 9.1, brick, (s * Math.PI) / 2)
    for (const k of [-1, 1]) {
      b.box(x + s * 5.1, 2.45, z + k * 4.64, 0.38, 4.9, 1.18, '#a1a2a1')
      b.box(x + s * 5.1, 2.53, z + k * 9, 0.28, 4.31, 7.31, '#3c494c')
      b.label(
        x + s * 5.29,
        3.87,
        z + k * 9,
        7.7,
        1.46,
        k > 0 ? '便利超市' : '烟酒副食',
        '#a62723',
        cream,
        0,
        '',
        (s * Math.PI) / 2,
      )
    }
    for (const k of [-1, 1]) {
      for (let j = -3; j <= 3; j++) {
        const u = z + 9 * k + j * 1.017
        b.box(x + s * 5.28, 1.511, u, 0.06, 2.96, 0.061, steel)
        for (let h = 0; h < 4; h++) {
          b.box(x + s * 5.32, 0.31 + 0.53 * h, u, 0.18, 0.09, 0.985, '#896c50')
          for (let l = -2; l <= 2; l++)
            b.box(
              x + s * 5.33,
              0.55 + 0.53 * h,
              u + 0.18 * l,
              0.121,
              0.35,
              0.135,
              ['#ac3d27', '#e8bb48', '#e3dccc', '#478976'][(h + l + 3) % 4],
            )
        }
      }
      b.box(x + s * 5.36, 3.01, z + 9 * k, 0.25, 0.09, 7.16, cream, 0, 0, 0, true)
      b.pool(x + s * 6, z + 9 * k, 6, 10, true)
    }
    // 门洞内的公告栏、值班亭和顶部格栅
    b.box(x, 2.14, z + s * 3.93, 6.87, 2.31, 0.153, '#1f455a')
    b.label(
      x,
      2.91,
      z + s * 3.83,
      6.45,
      0.62,
      '政苑社区  公告栏',
      '#153f69',
      cream,
      0,
      '',
      s > 0 ? Math.PI : 0,
    )
    for (let j = -4; j <= 4; j++)
      b.box(x + j * 0.708, 1.81, z + s * 3.824, 0.538, 1.25, 0.054, j % 2 ? '#e4ddd2' : '#b14838')
    for (const y of [6.4, 12.18])
      for (let k = -4; k <= 4; k++) {
        b.box(x + s * 5.08, y, z + k * 3, 0.19, 1.97, 2.62, '#d4d7cd')
        for (let j = -1; j <= 1; j++)
          b.box(x + s * 5.19, y, z + k * 3 + j * 0.84, 0.042, 1.8, 0.75, '#50656d')
      }
    b.box(x + s * 5.45, 5.21, z, 1.2, 0.21, 10.22, '#1d4b42', 0, 0, -s * 0.25)
    for (let i = -23; i <= 23; i++)
      b.box(x + s * 5.45, 5.36, z + i * 0.22, 1.24, 0.1, 0.083, '#335e4e', 0, 0, -s * 0.25)
    b.label(x + s * 5.13, 9.21, z, 13, 2.44, '政院小区', brick, '#ffd487', 0, '', (s * Math.PI) / 2)
    b.label(x + s * 5.35, 3.42, z + 4.68, 0.91, 0.42, '136', '#225674', cream, 0, '', (s * Math.PI) / 2)
  }
  for (let k = -8; k <= 8; k++) b.box(x + k * 0.58, 4.83, z, 0.545, 0.119, 8, '#999b96')
  for (const k of [-1, 1]) b.box(x + k * 2.4, 4.69, z, 0.21, 0.038, 3.11, cream, 0, 0, 0, true)
  b.box(x - 1, 1.31, z - 3.16, 2.7, 2.62, 1.58, '#646e75')
  b.box(x - 1, 1.71, z - 3.16, 2.76, 1.08, 1.65, '#293f49')
  b.box(x - 1, 2.72, z - 3.16, 3.1, 0.19, 1.95, '#295264')
  b.label(x + 0.39, 0.6, z - 3.13, 1.42, 0.42, '值班室', '#173b65', cream, 0, '', Math.PI / 2)
  b.box(x, 0.74, z + 3, 0.86, 1.48, 0.62, '#e3a239')
  b.box(x, 2.6, z + 2.74, 0.115, 3.65, 0.193, cream, 0, -0.146)
}
const tile = '#bcb7ab'
export function entrances(palette: Palette, root: T.Group) {
  const b = new Batch(palette, root, '文泰楼前 · 校园围栏')
  borders(palette,root)
  const north=new Batch(palette,root,'北门')
  northGate(north)
  north.end()
  // The four documented pedestrian turnstiles remain intact. The cycle passage
  // alongside them is an estimate for gameplay, recorded in the survey notes.
  const p=at(-4.5,-8)
  for(const side of [-1,1]){
    const z=p.z+1.86*side
    b.box(p.x,1.61,z,.24,3.22,.23,green)
    b.box(p.x,.59,z,.36,1.18,.37,alloy)
    b.box(p.x,.85,z,.384,.14,.394,'#f5be34')
    b.box(p.x,1.17,z,.381,.07,.379,'#74efbb',0,0,0,true)
    b.label(p.x+.137*side,3.04,p.z,3.59,.58,'西苑  ·  非机动车慢行',green,cream,0,'',Math.PI/2*side)
    b.box(p.x,.027,p.z+side*1.48,9,.015,.065,'#fff1ba')
    b.box(p.x,.029,p.z+side*.91,6.3,.027,.076,'#ffc54a')
  }
  b.box(p.x,3.04,p.z,.25,.62,3.92,green)
  b.box(p.x,3.42,p.z,.64,.15,4.1,alloy)
  b.box(p.x,2.72,p.z,.23,.029,3.45,'#ffe6b9',0,0,0,true)
  for (const gate of gates) {
    const { x, z, lanes: w } = gate
    if(w===4){
      b.box(x-.996,1.491,z-w-.426,.045,1.829,.376,'#65422f')
      b.box(x-1.023,1.491,z-w-.426,.016,1.791,.353,'#fcf6e9')
      b.vertical(x-1.034,2.157,z-w-.426,.333,'清水源社区','#fcf6e9','#b52c24',-Math.PI/2)
    }
    b.pool(x+.62,z,8.6,2*w+1,true,.059)
  }
  b.end()
}
