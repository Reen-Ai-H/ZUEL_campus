import {shuttles} from './shuttle.js'
import {passage} from './portals.js'
import {supper} from './platter.js'
import {clubRoom} from './club.js'
import {skyway} from './skyway.js'
import {routeDecor} from './raceArt.js'
import {vehicles} from './vehicles.js'
import { backline,lakePrint } from './backline.js'
import { stagecraft } from './stagecraft.js'
import { tree } from './street/lane'
import { Batch, Palette } from './street/batch'
import * as T from 'three'
import { person,pedal, commuteAvatars } from './people'
import { outside } from './terrain.ts'
import { deck, at, bays } from './survey.ts'
import { landmarks } from './landmarkAssets.js'
import {courtBike} from './wentai.ts'
import courtPlan from './wentaiGround.json' with {type:'json'}
import {courtMargins} from './courtMargins.js'
import {departure,populateCourt} from './afterClass.js'
import {campusCats} from './campusCats.js'
import {garden} from './courtTrees.js'
import {entryLettering,shelterPrint} from './campusPrint.js'
import {circulation} from './commuters.js'
import { position, bumps } from './course.js'
let people = [],
  shared
const dark = 0x212034,
  steel = 0xbfb8af,
  white = 0xffecd7
const v = (...a) => new T.Vector3(...a)
function group(o, x = 0, y = 0, z = 0, rot = 0) {
  const obj = new T.Group()
  o.add(obj)
  obj.position.set(x, y, z)
  obj.rotation.y = rot
  return obj
}
function mesh(o, geo, x, y, z, c, shine = false) {
  const mat = c.isMaterial
    ? c
    : shine
      ? new T.MeshBasicMaterial({ color: c, toneMapped: false })
      : new T.MeshStandardMaterial({ color: c, roughness: 0.72 })
  const a = new T.Mesh(geo, mat)
  a.userData.solid = !c.isMaterial
  a.castShadow = !shine
  a.receiveShadow = true
  o.add(a)
  a.position.set(x, y, z)
  return a
}
const box = (o, x, y, z, w, h, d, c, lit = false) => mesh(o, new T.BoxGeometry(w, h, d), x, y, z, c, lit)
const orb = (o, x, y, z, r, c, lit = false) => mesh(o, new T.SphereGeometry(r, 14, 8), x, y, z, c, lit)
function pole(o, a, b, r, c) {
  const start = v(...a),
    end = v(...b),
    d = end.clone().sub(start)
  const obj = mesh(
    o,
    new T.CylinderGeometry(r, r, d.length(), 9),
    ...start.clone().lerp(end, 0.5).toArray(),
    c,
  )
  obj.quaternion.setFromUnitVectors(v(0, 1, 0), d.normalize())
  return obj
}
function guest(o, x, z, i, rot, walk = 0, y = 0, work = false) {
  const g = person(i)
  o.add(g.body)
  g.body.position.set(x, y, z)
  g.body.rotation.y = rot
  g.pose(i * 0.7, walk, work)
  if(y===0&&o.parent&&o.position.length()>8){ y=deck(g.body.getWorldPosition(new T.Vector3()));g.body.position.y=y }
  people.push({ g, x, z, y, i, walk, work, rot })
  return g.body
}
function plaza(r) {
  r.userData.parking=[]
  for (const s of [-1,1])for(let i=0;i<5;i++){
   const b=courtBike(s<0?4:5,i)
   r.userData.parking.push({x:b.n+45,z:b.e+26,yaw:b.yaw,red:s<0?i!==2:i===1})
  }
  populateCourt(r,guest)
}
function fairy(o, a, b, dip, count) {
  let old = a
  for (let j = 1; j <= count; j++) {
    const t = j / count
    const point = a.map((q, k) => q + (b[k] - q) * t - (k === 1 ? Math.sin(Math.PI * t) * dip : 0))
    pole(o, old, point, 0.012, dark)
    old = point
    orb(o, point[0], point[1] - 0.075, point[2], 0.067, j % 3 === 0 ? 0xffbc45 : 0xfff5bd, true)
  }
}
function light(o, x, y, z, col, str, range) {
  let l = new T.PointLight(col, str, range, 1.7)
  o.add(l)
  l.position.set(x, y, z)
  return l
}
function camp(o, x, z, angle, color) {
  const b = group(o, x, 0, z, angle)
  for (let k of [-1, 1]) {
    box(b, k * 0.785, 0.926, 0, 2.44, 0.068, 3.24, color).rotation.z = -k * 0.873
    pole(b, [k * 1.58, 0, 1.676], [0, 1.97, 1.676], 0.038, 0x765033)
    pole(b, [k * 2.21, 0, 2.1], [0, 1.85, 1.627], 0.011, white)
  }
  box(b, 0, 0.043, -0.21, 3.14, 0.075, 2.9, 0x9b6041)
  box(b, 0, 0.057, 2.13, 3.59, 0.043, 2.4, 0xc65937)
  for (let i = -4; i <= 4; i++) box(b, i * 0.4, 0.083, 2.13, 0.042, 0.013, 2.4, white)
  for (let i = -3; i <= 3; i++) box(b, 0, 0.084, 2.13 + i * 0.36, 3.59, 0.015, 0.041, white)
  guest(b, 0.7, 2.12, 6, -0.44)
  guest(b, -0.89, 2.41, 9, 1.12)
  box(b, -0.18, 0.241, 1.88, 0.51, 0.46, 0.37, 0xf8b242)
  orb(b, -0.18, 0.65, 1.88, 0.14, 0xffce87, true)
  light(b, 0, 1, 1.26, 0xffad42, 4.6, 5)
}
function show(r, mode) {
  if (mode === 'lake') {
    camp(r, -5.6, -6.6, 0.64, 0xffca65)
    camp(r, 6.37, -9.12, -0.91, 0x73b8aa)
    camp(r, -12.14, -11.6, 0.4, white)
    for (let k of [-1, 1]) pole(r, [k * 7, 0, -6], [k * 7, 3.43, -6], 0.04, dark)
    fairy(r, [-7, 3.43, -6], [7, 3.43, -6], 0.87, 22)
    for (let i = 0; i < 4; i++) guest(r, 1.48 + i * 1.66, -1.89 + i * 0.19, 4 + i, -1.9, 0.96)
    guest(r, -1.38, -1.06, 6, 0.67, 0.22)
    return
  }
  let g = group(r, 0, 0, -8.65)
  g.name='露天舞台'
  box(g, 0, 0.262, 0, 9.4, 0.51, 4.12, 0x623f34)
  for (let i = 0; i < 17; i++) box(g, 0, 0.535, 1.92 - i * 0.24, 9.5, 0.069, 0.227, 0xb28151)
  for (let s of [-1, 1]) {
    for (let j = 0; j < 3; j++) {
      const x = s * (4.32 + 0.34 * j),
        z = -1.63 + j * 4.84
      pole(g, [x, 0, z], [x, 4.95 - j * 0.5, z], 0.051, 0x613a27)
      if (j) fairy(g, [x - s * 0.34, 5.45 - j * 0.5, z - 4.84], [x, 4.95 - j * 0.5, z], 0.54, 10)
    }
    for (let j = 0; j < 2; j++) {
      const x = s * 3.82
      box(g, x, 1.02 + j * 0.83, 1.18, 0.74, 0.819, 0.77, dark)
      orb(g, x, 1.02 + j * 0.83, 1.55, 0.273, 0x101422).scale.z = 0.19
      orb(g, x, 1.02 + j * 0.83, 1.617, 0.128, 0x3d4347).scale.z = 0.24
    }
    box(g, s * 2.1, 0.777, 1.75, 1.12, 0.39, 0.52, dark).rotation.x = -0.35
    for (let j = 0; j < 6; j++) {
      const x = s * (3.8 - j * 0.613)
      box(g, x, 0.62, 2.083, 0.379, 0.06, 0.067, 0xffcf69, true)
    }
    light(g, s * 2.75, 3.43, 2, s === 1 ? 0xff9862 : 0xffcf8a, 16, 10)
    light(g, s * 3.4, 1, -1.49, 0x7150ff, 13, 8)
    camp(g, s * 10.2, -0.48, -s * 0.76, s === 1 ? 0xffae48 : 0xf8e6bc)
  }
  fairy(g, [-4.32, 4.9, -1.63], [4.32, 4.9, -1.63], 0.42, 14)
  fairy(g, [-4.66, 4.45, 3.21], [4.66, 4.45, 3.21], 0.61, 14)
  backline(g,{box,pole,mesh})
  mesh(g,new T.PlaneGeometry(7.77,1.55),0,3.548,-1.33,lakePrint())
  const lead = guest(g, 0, 0.72, 14, 0.04, 0, 0.585, true)
  lead.userData.performer=true
  const mic = group(g, 0.237, 0.575, 1.209)
  pole(mic, [0, 0, 0], [0, .937, 0], 0.019, steel)
  pole(mic,[0,.91,0],[-.168,1.035,-.039],.019,dark)
  pole(mic,[-.126,1.009,-.041],[-.205,1.075,-.092],.036,dark)
  orb(mic,-.207,1.073,-.092,.053,0x515356)
  pole(mic,[0,.798,0],[0,.892,0],.029,dark)
  for (let i = 0; i < 3; i++)
    pole(mic, [0, 0.25, 0], [0.315 * Math.cos(i * 2.1), 0.01, 0.315 * Math.sin(i * 2.1)], 0.018, dark)
  guest(g, 2.3, -0.08, 7, -0.27, 0, 0.585, true).userData.performer=true
  box(g, 2.18, 1.31, 0.39, 1.83, 0.211, 0.533, dark)
  for (let j = 0; j < 22; j++) box(g, 1.38 + 0.077 * j, 1.422, 0.45, 0.07, 0.035, 0.316, white)
  for (let s of [-1, 1]) pole(g, [2.18 + s * 0.657, 0.57, 0.39], [2.18 - s * 0.657, 1.244, 0.39], 0.046, dark)
  guest(g, -2.18, 0.2, 1, 0.155, 0, 0.585, true).userData.performer=true
  const guitar = group(g, -2.35, 1.238, 0.497, 0.153)
  guitar.rotation.z = 0.419
  guitar.name='舞台吉他'
  for (let i = 0; i < 2; i++) orb(guitar, 0.29 * i, 0, 0, 0.331 - i * 0.087, 0xde6f32).scale.z = 0.42
  orb(guitar, 0.13, 0, 0.135, 0.105, dark).scale.z = 0.19
  mesh(guitar,new T.TorusGeometry(.116,.006,7,42),.13,0,.149,0xffd39b)
  for(let k=0;k<2;k++)mesh(guitar,new T.TorusGeometry(.315-k*.008,.0055,7,48,4.258),0,0,.051,0xab4c23).rotation.z=1.01
  box(guitar,-.09,0,.139,.045,.149,.022,0x5e2815)
  for(const j of [-1,0,1])orb(guitar,-.092,j*.025,.151,.006,0xffecc2)
  box(guitar, 0.825, 0, 0, 1.13, 0.105, 0.07, 0x452c21)
  box(guitar, 1.4, 0, 0, 0.24, 0.163, 0.09, 0xd97441)
  for (let j = 0; j < 3; j++) box(guitar, 0.641, j * 0.023 - 0.023, 0.151, 1.41, 0.008, 0.01, steel)
  for(let j=0;j<12;j++)box(guitar,.381+j*.079,0,.041,.009,.114,.011,steel)
  for(const s of [-1,1])for(let k=0;k<3;k++)
    pole(guitar,[1.316+k*.077,s*.066,0],[1.316+k*.077,s*.117,0],.021,steel)
  for(let j=0;j<21;j++)if(j%7!==2&&j%7!==6)box(g,1.417+j*.077,1.453,.4,.05,.042,.208,dark)
  bake(guitar)
  for (let j = 0; j < 3; j++) {
    for (let k = -5; k <= 5; k++) {
      if (Math.abs(k) <= 1 || (mode === 'music' && Math.abs(k) > 2) || (k === 1 && j === 2)) continue
      const i = j * 11 + k + 5
      const x = k * (0.965 + 0.13 * j) + Math.sin(i * 1.73) * 0.22,
        z = 3.39 + j * 1.46 + 0.35 * Math.sin(i * 2.94)
      const p = guest(g, x, z, i + 1, Math.PI + x * 0.125)
      p.userData.showGuest=true
      if (i % 3 !== 0) {
        const arm = p.children[0].children[2]
        arm.rotation.x = -2.88
        arm.rotation.z = -0.53
        p.userData.wave = true
        pole(arm, [0, -0.337, 0], [0, -0.66, 0], 0.04, white)
        orb(arm, 0, -0.73, 0, 0.102, i % 2 ? 0xffbc45 : 0x95f9ec, true)
        bake(arm)
      }
    }
  }
  light(g, 0, 2.3, 4.7, 0xffae63, 7, 8)
}

// Flatten only immobile solids in a site's local coordinates. Rigs and signs remain independent.
function bake(o) {
  o.updateWorldMatrix(true, true)
  const inverse = o.matrixWorld.clone().invert()
  const src = []
  o.traverse((n) => {
    if (n.userData.solid) src.push(n)
  })
  for (const lit of [false, true]) {
    const pts = [],
      ns = [],
      colors = [],
      q = v(0, 0, 0)
    for (const n of src) {
      if (!!n.material.isMeshBasicMaterial !== lit) continue
      const tr = inverse.clone().multiply(n.matrixWorld),
        normal = new T.Matrix3().getNormalMatrix(tr)
      const g = n.geometry,
        c = n.material.color
      for (let i = 0; i < (g.index || g.attributes.position).count; i++) {
        const j = g.index ? g.index.getX(i) : i
        q.fromBufferAttribute(g.attributes.position, j).applyMatrix4(tr)
        pts.push(q.x, q.y, q.z)
        q.fromBufferAttribute(g.attributes.normal, j).applyNormalMatrix(normal)
        ns.push(q.x, q.y, q.z)
        colors.push(c.r, c.g, c.b)
      }
      n.removeFromParent()
    }
    if (!pts.length) continue
    const geo = new T.BufferGeometry()
    for (const [k, arr] of Object.entries({ position: pts, normal: ns, color: colors }))
      geo.setAttribute(k, new T.Float32BufferAttribute(arr, 3))
    const m = new T.Mesh(
      geo,
      lit
        ? new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false })
        : new T.MeshStandardMaterial({ vertexColors: true }),
    )
    m.castShadow = !lit
    m.receiveShadow = true
    o.add(m)
  }
}
// Size lettering by its intended reading distance and physical width. One
// shared texture per legend, even when a two-sided sign uses two planes.
const signs=new Map()
function sign(o, x, y, z, w, h, text, bg, ink = '#fff5d8', sub = '') {
  const id=JSON.stringify([w,h,text,bg,ink,sub])
  if(!signs.has(id)){
    const cv=document.createElement('canvas')
    const pixels=Math.max(158,w*234,text.trim().length*52,sub.length*24)
    cv.width=Math.max(72,Math.min(1536,Math.round(pixels),Math.ceil(768*w/h)))
    cv.height=Math.max(15,Math.round(cv.width*h/w))
    const c=cv.getContext('2d'),H=1536*h/w
    c.scale(cv.width/1536,cv.height/H)
    c.fillStyle=bg
    c.fillRect(0,0,1536,H)
    c.strokeStyle=ink
    c.lineWidth=Math.max(3,1240/cv.width)
    c.strokeRect(12,12,1512,H-24)
    c.textAlign='center'
    c.textBaseline='middle'
    c.fillStyle=ink
    c.font='900 '+Math.floor(Math.min(H*(sub?.48:.68),1380/text.length))+'px Microsoft YaHei'
    c.fillText(text,768,H*(sub?.39:.53),1440)
    if(sub){
      c.font='bold '+Math.round(H*.18)+'px Microsoft YaHei'
      c.fillText(sub,768,H*.79,1400)
    }
    const tex=new T.CanvasTexture(cv)
    tex.colorSpace=T.SRGBColorSpace
    tex.anisotropy=6
    tex.name='导视牌 · '+text
    signs.set(id,new T.MeshBasicMaterial({map:tex,toneMapped:false}))
  }
  return mesh(o,new T.PlaneGeometry(w,h),x,y,z,signs.get(id))
}
function cherry(o, x, z, s = 1, pink = true) {
  ;(o.userData.solids??=[]).push({x,z,r:.185*s})
  ;(o.userData.saplings??=[]).push({x,z,s,species:pink?2:1})
}
function promenade(r) {
  const b = new Batch(shared, r, '晓南湖 · 修身路')
  for (let j = 0; j < 12; j++)
    for (let k of [-1, 1]) {
      const z = -8 + k * 8 + (j < 5 ? -1.2 * j : 0),
        x = -75 + j * 13
      if (outside(at(852 + z, 47 + x), 1.6)) continue
      tree(b, x, z, 1.32 + (j % 3) * 0.17, false)
      if (j % 2 === 1) {
        pole(r, [x + 2, 0, z], [x + 2, 5, z], 0.079, dark)
        orb(r, x + 2, 5.2, z, 0.23, 0xffebb7, true)
      }
    }
  for (let j = 0; j < 9; j++)
    for (let k of [-1, 1]) {
      const z = 12 + j * 11,
        x = -27 + k * 13
      if (outside(at(852 + z, 47 + x), 1.6)) continue
      tree(b, x, z, 1.45, false)
    }
  for (let j = 0; j < 8; j++) {
    box(r, -27, 0.005, 11 + j * 1.2, 13, 0.01, 0.52, 0xfff4cb)
  }
  b.end()
}
function teaRoom(r) {
  r.userData.middle=group(r)
  guest(r,.173,-3.681,3,0,0,.012,true)
  for(const side of [-1,1]){
    for(let i=0;i<3;i++){
      const poster=sign(r,side*5.385,2.261,.745+1.719*i,.902,1.143,['一盏茶','半日闲','南湖畔'][side===1?i:2-i],['#b17543','#53664e','#98482c'][i],'#fff4da',['坐 一 会 儿','等 你 下 课','春 风 有 信'][i])
      poster.rotation.y=-side*Math.PI*.5
    }
    light(r,side*2.823,2.558,-2.18,0xffd19a,4.5,5.77)
    light(r,side*4.057,2.38,2.397,0xffd7a1,3.7,5.52)
  }
  sign(r,0,2.179,-5.487,1.873,.205,'现 煮 红 茶   ·   每 日 鲜 奶','#23433d','#ffdd9c')
  const out=sign(r,0,2.945,5.803,1.033,.226,'推门回西苑','#205042')
  out.rotation.y=Math.PI
  light(r,0,2.62,-3.72,0xffdcaa,6.1,6.4)
  light(r,0,3.22,3.567,0xfff2d2,4.34,5.8)
}
export function riding(body,rotation,manual=false,steer=0) {
  pedal(body,rotation,manual,steer)
}
export function dance(body, t, key = 0) {
  const p = body.children[0],
    b = (t * 2 * Math.PI) / 0.682,
    s = Math.sin(b),
    k = key % 2 ? 1 : -1
  p.position.y = 0.14 * Math.max(0, Math.cos(b))
  p.rotation.z = 0.125 * s
  p.rotation.y = 0.33 * Math.sin(b * 0.5)
  for (let j = 0; j < 2; j++) {
    const arm = p.children[2 + j * 2],
      leg = p.children[3 + j * 2],
      side = j ? 1 : -1
    arm.rotation.x = -1.18 + side * 0.98 * Math.sin(b * 0.5) - 0.37 * (key === 0)
    arm.rotation.z = side * (1.04 + k * 0.73 * Math.cos(b * 0.5))
    leg.rotation.x = side * 0.56 * s - 0.4 * (key === 2)
    leg.rotation.z = side * (0.16 + 0.29 * (1 + side * s))
  }
}
export function festival(scene) {
  people = []
  shared = new Palette()
  const sites = [],
    cats = [],
    bikes = [],
    events = group(scene)
  const site = (e, n, d = 130, a = 0) => {
    const p = at(e, n),
      g = group(scene, p.x, 0, p.z, a)
    sites.push([g, d])
    return g
  }
  const colony=campusCats(),cat=colony.cat
  const machines=vehicles(scene),meal=supper()
  const structures=landmarks()
  const gates=passage(structures,site,sign,light)
  const tower=site(858,77,1200,-.2)
  const river = site(731.4, 20.16, 750, -0.0041)
  const line=skyway(scene,structures,site,{box,group,bake,pole,mesh,orb,sign})
  const teaEntrance=site(bays[0].face,(bays[0].u+bays[0].v)*.5,89)
  sign(teaEntrance,0,2.733,.489,1.534,.167,'西 苑    ·    鲜 奶 茶','#214038','#ffe5ae')
  for(const side of [-1,1]){
   sign(teaEntrance,side*.163,1.878,.136,.168,.211,'推','#214038')
   light(teaEntrance,side*1.37,2.319,-.909,0xffd8a7,4.58,4.6)
  }
  light(teaEntrance,0,2.26,1.119,0xffdb9e,4.56,5.5)
  const wentaiBlock=site(-67.825,-44.46,595)
  const entrance=group(wentaiBlock,0,0,0,Math.atan2(1.21,36.34))
  entryLettering(entrance)
  const vestibuleLights=[-2.42,2.42].map(x=>light(entrance,x,3.578,2.149,0xffe9ca,5.4,7.862))
  const foyer=light(entrance,0,3.77,-3.07,0xfff2d4,6.84,7.12)
  const stair=light(entrance,-.16,4.11,-10.95,0xffefd6,5.772,6.91)
  // Light is visible from the opposite edge of the square. Fade only after
  // the elevation itself is too small to read, beyond the player routes.
  for(const fixture of [...vestibuleLights,foyer])fixture.userData.sight=86
  stair.userData.sight=41
  const ready=Promise.all([structures.install(teaEntrance,'/teaport.glb'),machines.ready,line.ready,structures.install(tower,'/wenbo_clock.glb'),structures.install(river,'/jiukong.glb'),
   structures.install(wentaiBlock,'/wentai_court.glb'),
   structures.install(site(870.415,86.82,646),'/wenbo_hall.glb'),
   structures.install(site(852.67,-69.84,645),'/wenlan.glb')])
  const grove = site(852, 47, 366)
  promenade(grove)
  const shuttle=shuttles(scene,structures,site,guest,light)
  const busStop=shuttle.platforms[0]
  const showPlace = site(-574, 112),
    lawn = site(-559, 90)
  show(showPlace, 'friends')
  show(lawn, 'lake')
  for (const g of [showPlace, lawn]) {
    cherry(g, -7.34, -3, 1.31)
    cherry(g, 7.46, -3.65, 1.25)
    cherry(g, 4, -14, 1.32, false)
  }
  const wt = site(-26, -45, 195)
  const courtGarden=garden(wt,structures)
  const flanks=courtMargins(wt,light)
  courtGarden.ready=Promise.all([courtGarden.ready,flanks.ready])
  plaza(wt)
  const shed = group(wt, -9, deck(at(-25,-54)), 1)
  const canopy=structures.install(shed,'/wentai_shelter_v2.glb')
  shelterPrint(shed)
  const eaveLights=[-1,1].map(side=>light(shed,side*2.054,2.543,1.115,0xffead0,2.9,5.38))
  shed.userData.headroom={width:9.4,depth:4.82,height:2.044}
  shed.userData.parking=[]
  shed.userData.solids=[-4.22,0,4.22].map(x=>({x,z:-1.06,r:.094}))
  for (let i = -4; i <= 4; i++)
    if(i) shed.userData.parking.push({x:Math.sign(i)*.35+i*.89,z:0,yaw:-Math.PI,red:!(i%3),id:'T'+(5+i)})
  for (const [e,n] of [[-547,49],[-563,88],[824,25],[8,-20],[-21,-46.5]]) {
    const rack=site(e,n)
    rack.userData.parking=[-1,0,1].map(i=>({x:i*1.16,z:0,yaw:Math.PI,red:i===-1}))
  }
  const lineBikes=site(-16,-33.94)
  lineBikes.userData.parking=[{x:0,z:0,yaw:-Math.PI,red:false,id:'R01'}]
  for (const [e,n,title,sub] of [[-16,-35.28,'小青环校赛','报 名 处    /    3.46 km']]){
    const board=site(e,n,105,Math.PI)
    for(const x of [-.93,.93])pole(board,[x,0,0],[x,2.37,0],.046,dark)
    box(board,0,1.86,0,2.36,1.07,.11,0x1b4147)
    sign(board,0,1.86,.064,2.28,1,title,'#15504e','#ffe7a6',sub)
    sign(board,0,1.86,-.064,2.28,1,title,'#15504e','#ffe7a6',sub).rotation.y=Math.PI
    board.userData.solids=[{x:0,z:0,r:.48}]
  }
  cats.push(
    cat(shed, -0.37, 1.29, 0.39, true),
    cat(shed, 0.37, 1.34, -0.31, false),
    cat(lawn, -0.61, 0.18, 0.31, true),
  )
  for(const [e,n,scale]of courtPlan.verges.slice(8)){
   cherry(wt,n+45,e+26,scale*1.88)
   wt.userData.saplings.at(-1).courtModel=true
  }
  for (const [e, n] of [
    [-3, 13],
    [-91, 43],
    [845, 45],
    [249, -176],
    [-200.5, -9.46],
  ])
    cats.push(cat(site(e, n, 42), 0, 0, n, e < 0))
  const tea = site(7.081, 11.96, 98, -Math.PI / 2)
  box(tea, 0, 4.83, 0.58, 6.43, 1.74, 0.55, 0x173534)
  sign(
    tea,
    0,
    4.86,
    0.87,
    6.32,
    1.65,
    '电竞峰   ·   台球   2F',
    '#122e36',
    '#ffdf8c',
    '二 层 入 口   →     BILLIARDS    /    E-SPORTS',
  )
  for (let j = 0; j < 20; j++) {
    const y = (j + 1) * 0.179,
      z = 5.8 - 0.26 * j
    box(tea, 4.09, y, z, 1.67, 0.19, 0.275, 0x908574)
    if (j % 3 === 0) for (const k of [3.27, 4.91]) pole(tea, [k, y, z], [k, y + 0.95, z], 0.031, dark)
  }
  for (const k of [3.27, 4.91]) pole(tea, [k, 1.12, 5.8], [k, 4.54, 0.81], 0.056, steel)
  box(tea, 4.09, 3.59, 0.17, 1.75, 0.16, 1.14, steel)
  box(tea, 4.09, 4.8, -0.27, 1.65, 2.4, 0.137, 0x19383c)
  const logo = new T.TextureLoader().load('./zuel.svg')
  logo.colorSpace = T.SRGBColorSpace
  logo.anisotropy = 8
  const wall = site(-100, -8, 215)
  const mat = new T.MeshBasicMaterial({ map: logo, transparent: true, toneMapped: false })
  for (let i = -90; i <= 90; i += 12) {
    box(wall, 0, 1.35, i, 0.179, 0.96, 3.94, 0x154a40)
    for (const s of [-1, 1])
      mesh(wall, new T.PlaneGeometry(3.54, 0.776), s * 0.102, 1.35, i, mat).rotation.y = (s * Math.PI) / 2
  }
  for (const [o] of sites) bake(o)
  const rooms = [false, true].map((shop) => {
    const room = group(scene, -58, 78, shop ? -4 : 13)
    if(shop)teaRoom(room)
    room.visible = false
    return room
  })
  const club=clubRoom(rooms[0],{guest,light,sign})
  const interiors=Promise.all([structures.install(rooms[0],'/esport.glb'),structures.install(rooms[1],'/teahouse.glb'),structures.install(rooms[1].userData.middle,'/teabar.glb')])
  const distant=commuteAvatars(scene)
  const bike=machines.create(),red=machines.create(true)
  scene.add(bike,red)
  bike.visible = red.visible = events.visible = false
  for (let j = 0; j < 140; j++) {
    const o = group(scene),
      r = person(2 + (j % 14))
    r.body.position.z = -0.16
    o.add(r.body)
    o.add(machines.create())
    o.children[1].visible = true
    bikes.push({ o, r, appearance:j%14 })
  }
  const raceArt=routeDecor(events,{group,box,pole,mesh,sign})
  for (const d of bumps) {
    const p = position(d),
      g = group(events, p.x, p.y, p.z, p.angle)
    for (let j = -6; j <= 6; j++) box(g, j * 0.52, 0.027, 0, 0.52, 0.067, 0.61, j % 2 ? 0x22232a : 0xffb622)
    for (let s of [-1, 1])
      for (let k = 0; k < 3; k++)
        box(g, s * 0.53, 0.035, -4 - 3 * k, 1.22, 0.033, 0.18, 0xffc34e, true).rotation.y = s * 0.55
  }
  bake(events)
  const stream=circulation(bikes)
  const guests = people
  const classmates=guests.map(q=>q.g.body).filter(o=>o.userData.classRoute!==undefined||o.userData.afterClass)
  for(const o of classmates)o.userData.contactAt=new T.Vector3()
  const stageLights=stagecraft(showPlace,guests)
  let prevTime=0
  return {
    mirror:structures.mirror,
    ready:Promise.all([ready,colony.ready,courtGarden.ready,canopy,gates.ready,interiors,meal.ready,shuttle.ready]),meal,
    events,
    rooms,
    traffic:bikes,machines,stream,raceArt,
    guests,classmates,
    club,
    line,glide:line.glide,
    bike,
    red,
    wt,
    showPlace,stageLights,
    lawn,
    busStop,shuttle,
    fly:line.fly,
    peak: true,
    update(t, camera, night,level=night?1:0,minute=1086,world) {
      structures.light(level,minute)
      for(const source of vestibuleLights)source.intensity=1.439+level*4.476
      for(const source of eaveLights)source.intensity=level*level*3.42
      const cam = camera.position
      for (const [o, d] of sites) o.visible = o.position.distanceToSquared(cam) < d * d
      shuttle.update(t,cam,level,world?.player)
      if(world)gates.step(world.player,world.crowd,level)
      courtGarden.draw(cam,t)
      flanks.update(cam,t,level)
      for (const f of cats) f(t,cam,level)
      for (const { g, x, z, i, walk, work, rot, y } of guests) {
        const b = g.body
        if(b.userData.showGuest||b.userData.performer)continue
        if(b.userData.classRoute!==undefined){
          if(wt.visible)departure(b,b.userData.classRoute,t,g.pose)
          continue
        }
        if (walk) {
          const a = t * 0.44 + i
          b.position.set(x + Math.sin(rot) * Math.sin(a) * 2.6, y, z + Math.cos(rot) * Math.sin(a) * 2.6)
          b.rotation.y = rot + (Math.cos(a) < 0 ? Math.PI : 0)
        }
        g.pose(t + 0.49 * i, walk, work)
        if(b.userData.computer){
          const pivot=b.children[0]
          pivot.position.y=.015
          pivot.children[3].rotation.x=pivot.children[5].rotation.x=-1.17
          for(const j of [2,4])pivot.children[j].rotation.x=-1.38+.071*Math.sin(16*t+j+i)
        }
        if (b.userData.wave) {
          const arm = b.children[0].children[2]
          arm.rotation.x = -2.78
          arm.rotation.z = -0.37 + 0.43 * Math.sin(i + t * 4.6)
          b.position.y = Math.max(0, Math.sin(t * 9.21 + i * 0.33)) * 0.089
        }
      }
      if(showPlace.visible)stageLights.draw(t,Math.min(.18,t-prevTime))
      distant.begin()
      if(world)for(const {o,r,spin,appearance} of stream.update(Math.max(0,Math.min(.36,t-prevTime)),cam,this.peak,world)){
        if(!o.visible)continue
        r.body.visible=o.position.distanceToSquared(cam)<18.4**2
        if(!r.body.visible){distant.add(appearance,o); continue}
        r.pose(t)
        riding(r.body,spin*.413)
      }
      distant.end()
      prevTime=t
      machines.update(cam,level)
    },
  }
}
