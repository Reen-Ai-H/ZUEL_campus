import {pedestrians} from './flow.js'
import {curbRoute,sideWalks} from './market/routes.js'
import {contactShadows} from './grounding.js'
import {cinematography} from './compositor.js'
import {reflectCounter} from './griddle/reflection.js'
import {lakeGardens} from './riparian.js'
import {flora} from './foliage.js'
import { weather } from './daylight.js'
import { lightPool } from './illumination'
import { lightingProbe, selectSurfaces } from './surfaces.js'
import { createFleet } from './fleet'
import { festival } from './festival'
import { deck,resetGrades } from './survey'
import { atmosphere } from './street/atmosphere'
import {canopyClearance} from './mobility'
import { at, eastAt, en, markets } from './survey'
import { bounds, type Place } from './geography'
import * as T from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { buildStreet } from './street'
import { createCart, bindMenus } from './carts'
import {loadCarts,ghostMaterials} from './griddle/catalogue.js'
import {hour as stallTime} from './griddle/finish.js'
import { person, snack, carryArm, diningArm, characterDraws } from './people'
import {openLunch} from './griddle/lunch.js'
import type { Orders } from './orders'
import { diner, blocked, counter, length, type Point, type Plot } from './layout'
import { walkMap } from './path'

import { kiosk, release } from './kiosk'
const v3 = (p: Point, y = 0) => new T.Vector3(p.x, y, p.z)
const home = new T.Vector3(0, 0.84, -1.3)
export function stage(canvas: HTMLCanvasElement, orders: Orders) {
  bindMenus(orders.info.stalls)
  const renderer = new T.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' })
  selectSurfaces(renderer)
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFShadowMap
  renderer.toneMapping = T.ACESFilmicToneMapping
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(40, 1, 0.09, 3600)
  lightingProbe(renderer,scene)
  const controls = new OrbitControls(camera, canvas)
  controls.maxDistance = 3100
  controls.minDistance = 5
  controls.maxPolarAngle = 1.21
  controls.minPolarAngle = 0.12
  controls.screenSpacePanning = false
  controls.enableDamping = true
  controls.dampingFactor = 0.105
  controls.touches.ONE = T.TOUCH.PAN
  controls.touches.TWO = T.TOUCH.DOLLY_ROTATE
  controls.mouseButtons.LEFT = T.MOUSE.PAN
  controls.mouseButtons.RIGHT = T.MOUSE.ROTATE
  const resize = () => {
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.65))
    renderer.setSize(innerWidth, innerHeight, false)
    camera.aspect = innerWidth / innerHeight
    camera.updateProjectionMatrix()
  }
  resize()
  window.addEventListener('resize', resize)
  function focus(p?: Point) {
    controls.target.copy(p ? v3(p, 0.85) : home)
    const offset =
      p && Math.abs(p.x) >= 27.8 && Math.abs(p.x) < 35
        ? new T.Vector3(-Math.sign(p.x) * 14, 7.4, 4)
        : p
          ? new T.Vector3(3, 8, 9)
          : new T.Vector3(8.3, 11.2, 16.9).multiplyScalar(innerWidth < 660 ? 1.26 : 1)
    camera.position.copy(controls.target).add(offset)
    controls.update()
  }
  focus()
  resetGrades()
  const cast=characterDraws(scene,renderer)
  const street = buildStreet(scene)
  const extra = festival(scene)
  extra.ready=Promise.all([extra.ready,street.xiyuan.ready,loadCarts()]).then(([result])=>{
    street.xiyuan.receive(scene)
    return result
  })
  const shoreline=lakeGardens(scene)
  const trees=flora(scene)
  extra.ready=Promise.all([extra.ready,trees.ready]).then(([world])=>world)
  const sky = new T.HemisphereLight(),
    sun = new T.DirectionalLight()
  sun.position.set(-18, 28, 15)
  sun.castShadow = true
  // Layer 28 holds welded depth-only geometry. Ordinary view cameras stay on 0.
  sun.shadow.camera.layers.enable(28)
  Object.assign(sun.shadow.camera, { top: 39, bottom: -30, left: -41, right: 41, near: 1, far: 121 })
  sun.shadow.mapSize.set(3072, 2560)
  sun.shadow.normalBias = 0.018
  sun.shadow.bias = -0.00018
  sun.shadow.radius = 2.45
  scene.add(sky, sun, sun.target, camera)
  const warm = Array.from({ length: 5 }, () => {
    const l = new T.PointLight(0xffb551, 0, 5, 1.7)
    scene.add(l)
    return l
  })
  const lamps=lightPool(scene)
  const daylight=weather(scene,renderer,sky,sun)
  const skyEffects=atmosphere(scene,renderer,daylight)
  const film=cinematography(renderer,scene,camera,daylight,(r:T.WebGLRenderer,s:T.Scene,c:T.PerspectiveCamera,minute:number)=>{
    reflectCounter(r,s,c)
    extra.mirror(r,s,c,minute)
    street.xiyuan.mirror(r,s,c,minute)
  })
  let night=false
  function setHour(clock:number,dt?:number){night=daylight.hour(clock,dt)}
  function lighting(dark:boolean,amount=dark?1:0){
   setHour(1086+amount*60)
   night=dark
  }
  lighting(false)
  const stands = new Map<string, ReturnType<typeof kiosk>>()
  let hero = person(0),
    player = hero.body.position
  const keys = new Set<string>()
  player.set(-2.55, 0, 0.08)
  hero.body.rotation.y = Math.PI
  scene.add(hero.body)
  // 校内、江湖区和北段的同学沿各自路线往返，保留可点击接管和手中食物。
  const walks = [
    [
      [-8, -16],
      [-186, -16],
    ],
    [
      [78, -35],
      [27, -35],
    ],
    [
      [-24, -47],
      [-52, -47],
    ],
    [
      [9, -35],
      [9, -186],
    ],
    [
      [21, 11],
      [85, 46],
    ],
    [
      [16, 7],
      [76, 40],
    ],
    [
      [42, 497],
      [43, 477],
    ],
    [
      [4, 139],
      [7, 166],
    ],
    [
      [14, 231],
      [17, 250],
    ],
    [
      [-100, 44],
      [-70, 44],
    ],
    [
      [-371, 122],
      [-362, 176],
    ],
    [
      [-148, -252],
      [-150, -225],
    ],
  ].map((pair) => pair.map(([e, n]) => at(e, n)))
  // Teaching block footpaths, bridge sidewalks, lakeside and three secondary markets.
  for(const [west,south,east,north,count] of [
    [-23,-47,-63,-45,4],[-20,-32,11,-20,3],[48,-35,76,-61,2],[9,-83,29,-101,2],
    [731.6,26.88,815,26.58,4],[731.7,13.28,818,12.92,3],[826,26,848,59,4],
    [841,21,850,-32,3],[-541,51,-561,78,3],[-569,90,-584,104,3],[-533,39,-439,39,5],
    [-107,45,-72,46,5],[-143,2,-95,2,4],[-94,2,-41,2,5],[16,8,64,34,3]
  ])for(let k=0;k<count;k++){
    const shift=((k*5)%count-(count-1)/2)*.37
    walks.push([at(west,south+shift),at(east,north+shift)])
  }
  // 为长街分段布置人流，远处的人不参与逐帧寻路。
  for (let j = 0; j < 9; j++) {
    const n = 114 + j * 33
    for (const side of [-1, 1])
      for (const offset of [1.35, 2.6]) {
        walks.push([n, n + 31].map((y) => at(eastAt(y) + side * offset, y)))
      }
  }
  for (const k of [-1.4, 0, 1.4]) {
    for (let e = 19; e < 74; e += 17.5) walks.push([e, e + 16].map((u) => at(u, u * 0.55 + k)))
  }
  // Keep the previous twelve return walkers and all their IDs in place.
  const returnStart=39+walks.length
  walks.push(...walks.slice(0,12),...sideWalks)
  const crowd = Array.from({ length: 39 + walks.length }, (_, i) => {
    const c = person(i + 1)
    c.body.scale.setScalar(0.82 + (i % 5) * 0.04)
    c.body.position.set(((i * 17.17) % 55) - 27.5, 0, ((i * 1.71) % 3.32) - 1.66)
    const sidewalk=curbRoute(i)
    if(sidewalk)c.body.position.copy(v3(sidewalk[0])).lerp(v3(sidewalk[1]),.144+((i*7)%19)/27)
    if (i >= 27 && i < 39) {
      const spots = [
        [1, -11],
        [-3, 16],
        [-4, 26],
        [-1, 7],
        [-11, -1],
        [-28, -1],
        [2, -16],
        [-54, -1],
        [7, 4],
        [-3, 4],
        [-7, 19],
        [-14, 2],
      ]
      const [e, n] = spots[i - 27]
      c.body.position.copy(v3(at(e, n)))
    }
    if (i >= 39) {
      const pair = walks[(i - 39) % walks.length]
      const t = i >= returnStart && i < returnStart+12 ? 0.73 : 0.12 + ((i * 17) % 29) / 40
      c.body.position.copy(v3(pair[0])).lerp(v3(pair[1]), t)
    }
    scene.add(c.body)
    const dish = orders.info.stalls[(i * 7) % orders.info.stalls.length].dishes[0].name
    const carrying=i%4===0 && i<39
    if (carrying) c.hold(dish)
    c.body.userData.visitor = i
    return { ...c, dish, carrying, activity:carrying?'正在吃'+dish:'在找小吃', path: [] as Point[], direction: i % 2 ? 1 : -1 }
  })
  let plots: Plot[] = [],
    map = walkMap([]),
    path: Point[] = [],
    destination: Plot | undefined
  const fleet=createFleet(scene,extra,()=>plots)
  const flow=pedestrians(crowd,walks,fleet,orders)
  const pads=contactShadows(scene)
  const cameraWall=(p:Point,r:number)=>blocked(p,plots,r)
  function sync(list: Plot[]) {
    plots = list
    map = walkMap(plots,fleet.walkObstacle)
    path = []
    destination = undefined
    const all = [...list, diner]
    for (const [key, k] of stands)
      if (!all.includes(k.plot)) {
        pads.drop(k.group)
        k.dispose()
        stands.delete(key)
      }
    all.forEach((s, i) => {
      if (!stands.has(s.key)) {
        const k = kiosk(s, i)
        stands.set(s.key, k)
        scene.add(k.group)
        street.xiyuan.receive(k.group)
        pads.track(k.group)
      }
    })
    flow.layout(plots)
    for (const c of [...crowd, hero]) {
      const p = c.body.position
      if (fleet.barrier(p,.275)) p.copy(v3(map.safe(p)))
      if ('path' in c) c.path = []
    }
  }
  function take(index: number) {
    const visitor = crowd[index],
      last = hero
    last.hold()
    last.body.visible = true
    last.body.userData.visitor = index
    hero = { body: visitor.body, pose: visitor.pose, hold: visitor.hold, greet: visitor.greet }
    hero.hold()
    delete hero.body.userData.visitor
    player = hero.body.position
    crowd[index] = { ...visitor, ...last, path: [] }
    flow.release(visitor)
    crowd[index].carrying=false
    path = []
    destination = undefined
    held = ''
  }
  const ray = new T.Raycaster(),
    ground = new T.Plane(new T.Vector3(0, 1, 0), 0)
  function hit(x: number, y: number, objects = true) {
    ray.setFromCamera(new T.Vector2((x / innerWidth) * 2 - 1, 1 - (y / innerHeight) * 2), camera)
    const point = ray.ray.intersectPlane(ground, new T.Vector3())
    if (objects) {
      const first = ray
        .intersectObjects(
          [...stands.values()].map((k) => k.group).concat(crowd.map((c) => c.body).filter((b) => b.visible)),
          true,
        )
        .find(
          ({ object }) =>
            object instanceof T.Mesh &&
            object.material instanceof T.MeshStandardMaterial &&
            object.parent?.visible,
        )
      let node: T.Object3D | null = first?.object ?? null
      while (node) {
        if (node.userData.plot) return { point, key: String(node.userData.plot) }
        if (node.userData.visitor !== undefined) return { point, visitor: Number(node.userData.visitor) }
        node = node.parent
      }
      if (point && Math.abs(point.x) < 3.55 && point.z < -7.65 && point.z > -13.2)
        return { point, key: diner.key }
    }
    return { point }
  }
  let preview: T.Group | undefined
  const lines: T.Vector3[] = []
  for (const {
    center: { x, z },
    w,
    d,
  } of markets) {
    for (let i = -w / 2; i <= w / 2; i += 0.5)
      lines.push(new T.Vector3(x + i, 0, z - d / 2), new T.Vector3(x + i, 0, z + d / 2))
    for (let j = -d / 2; j <= d / 2; j += 0.5)
      lines.push(new T.Vector3(x - w / 2, 0, z + j), new T.Vector3(x + w / 2, 0, z + j))
  }
  const grid = new T.LineSegments(
    new T.BufferGeometry().setFromPoints(lines),
    new T.LineBasicMaterial({ color: 0xffebbc }),
  )
  grid.position.y = 0.038
  grid.visible = false
  grid.material.transparent = true
  grid.material.opacity = 0.35
  scene.add(grid)
  const stamp = new T.Group(),
    paint = new T.MeshBasicMaterial({
      transparent: true,
      opacity: 0.65,
      depthWrite: false,
      side: T.DoubleSide,
    })
  const square = new T.Mesh(new T.PlaneGeometry(3.87, 2.86), paint)
  square.rotation.x = -Math.PI / 2
  const arrow = new T.Mesh(new T.CircleGeometry(0.4, 3, Math.PI / 2), paint)
  arrow.rotation.x = Math.PI / 2
  arrow.position.z = 1.87
  stamp.add(square, arrow)
  stamp.visible = false
  scene.add(stamp)
  function ghost(s?: Plot, error = '', snap = false) {
    grid.visible = !!s && snap
    stamp.visible = !!s
    for (const k of stands.values()) k.group.visible = k.plot.key !== s?.key
    if (preview && preview.userData.id !== s?.id) {
      release(preview)
      preview = undefined
    }
    if (!s) return
    if (!preview) {
      preview = createCart(s.id, s.title, s.color)
      preview.userData.id = s.id
      if(preview.userData.hawker)ghostMaterials(preview)
      else preview.traverse((o) => {
        if (o instanceof T.Mesh) {
          o.material.transparent = true
          o.material.opacity = 0.7
        }
      })
      scene.add(preview)
    }
    preview.position.set(s.x, 0.095, s.z)
    preview.rotation.y = stamp.rotation.y = s.r
    stamp.position.set(s.x, 0.07, s.z)
    paint.color.setHex(error ? 0xff3737 : 0x39f8b4)
  }
  let walking = false,
    firstPerson = false,
    yaw = 0,
    pitch = 0.045,
    eating = 0,
    held = '',
    hand: T.Object3D | undefined,
    palm: T.Mesh | undefined,
    lunch: ReturnType<typeof openLunch> | undefined
  const oldPos = new T.Vector3(),
    oldTarget = new T.Vector3()
  let boom=Infinity
  function view(on: boolean, first = false) {
    boom=Infinity
    if (on && !walking) {
      oldPos.copy(camera.position)
      oldTarget.copy(controls.target)
    }
    if (!on && walking) {
      camera.position.copy(oldPos)
      controls.target.copy(oldTarget)
    }
    walking = on
    firstPerson = on && first
    hero.body.visible = !firstPerson
    controls.enabled = !on
    camera.fov = on ? 64 : 40
    camera.updateProjectionMatrix()
    if (!on) {
      path = []
      destination = undefined
      controls.update()
    }
  }
  function visit(place: Place) {
    const [x, z, angle] = place.walk
    const safe = blocked({ x, z }, plots) ? map.safe({ x, z }) : { x, z }
    player.set(safe.x, 0, safe.z)
    yaw = (angle * Math.PI) / 180
    pitch = place.pitch ?? -0.09
    hero.body.rotation.y = yaw + Math.PI
    path = []
    destination = undefined
    const [cx, cz] = place.center
    const height = place.aim ?? 0.84
    oldTarget.set(cx, height, cz)
    oldPos.copy(oldTarget).add(new T.Vector3(...place.eye).multiplyScalar(Math.max(1, 1.22 / camera.aspect)))
    player.y=deck(player)
    if (walking) positionCamera()
    else {
      controls.target.copy(oldTarget)
      camera.position.copy(oldPos)
      controls.update()
    }
  }
  function stroll(stops: Point[]) {
    const waypoints = [player, ...stops]
    const legs = stops.map((to, i) => map.route(waypoints[i], to))
    if (legs.some((leg) => leg.length === 0)) {
      orders.notify('路线被挡住了，请调整摊位')
      return
    }
    destination = undefined
    path = legs.flat()
    pitch = -0.09
  }
  function approach(s: Plot) {
    destination = s
    path = map.route(player, counter(s))
    if (!path.length) {
      destination = undefined
      orders.notify('取餐通道被挡住了，请调整摊位')
    }
  }
  function advance(obj: T.Group, steps: Point[], speed: number) {
    const p = obj.position
    while (steps.length && speed > 0) {
      const next = steps[0],
        d = length(p, next)
      if (d > 0.001) {
        const f = Math.min(speed / d, 1)
        const ang = Math.atan2(next.x - p.x, next.z - p.z)
        obj.rotation.y += Math.atan2(Math.sin(ang - obj.rotation.y), Math.cos(ang - obj.rotation.y)) * 0.35
        p.x += (next.x - p.x) * f
        p.z += (next.z - p.z) * f
      }
      speed -= d
      if (d <= 0.001 || speed >= 0) steps.shift()
    }
  }
  function nearest() {
    if (player.z < -7.3 && player.z > -12.8 && player.x > 0.77 && player.x < 2) return diner
    return [...stands.values()]
      .map((k) => k.plot)
      .sort((a, b) => length(counter(a), player) - length(counter(b), player))[0]
  }
  function positionCamera(elapsed=0) {
    const sx = Math.sin(yaw),
      cz = Math.cos(yaw)
    let dist = 0
    if (!firstPerson) {
      const limit=(f:number)=>{
        const p = { x: player.x + sx * f, z: player.z + cz * f }
        return blocked(p,plots,.177)||fleet.props.hits(p,.153)||extra.shuttle.intersects(p,.16)
      }
      for (let f = 0.25; f < 4.1; f += 0.18) {
        if(limit(f)){
          let hi=f
          for(let k=0;k<5;k++){
            const mid=(dist+hi)*.5
            if(limit(mid))hi=mid
            else dist=mid
          }
          break
        }
        dist = f
      }
    }
    const aisle = T.MathUtils.smoothstep(Math.max(player.z+6.91,-12.8-player.z,.78-player.x,player.x-2),0,2.4)
    dist=Math.min(dist,.012+Math.min(aisle,canopyClearance(player))*4.16)
    // Retract now, extend gently on clearing a wall. A teleport settles at once.
    if(elapsed>0&&dist>boom)dist=boom+(dist-boom)*(1-Math.exp(-elapsed*9.641))
    boom=dist
    const follow=T.MathUtils.smoothstep(dist,.04,2.48)
    const gateway=Math.abs(player.z-1)<4?1-T.MathUtils.smoothstep(Math.abs(player.x+77),5,9):0
    const gap=Math.min(...fleet.cats.map(c=>length(c,player)))
    // A shoulder view keeps the friend's face clear of the blocky avatar.
    // Fade it with the actual viewing direction so turning away stays free.
    const left=fleet.cats[0],right=fleet.cats[1]
    const a=(left.x+right.x)*.5-player.x,b=(left.z+right.z)*.5-player.z
    const look=T.MathUtils.smoothstep((-a*sx-b*cz)/Math.max(.03,Math.hypot(a,b)),.25,.87)
    const nearCat=(1-T.MathUtils.smoothstep(Math.hypot(a,b),1.55,4.57))*look
    const softFocus=nearCat*T.MathUtils.smoothstep(dist,1.58,2.76)
    const now=performance.now(),timeLeft=Math.max(left.node.userData.petUntil||0,right.node.userData.petUntil||0)-now
    const pet=softFocus*T.MathUtils.smoothstep(timeLeft,0,630)*(1-T.MathUtils.smoothstep(timeLeft,1080,1800))
    const shoulder = Math.max(softFocus*(1.911-.461*pet),(1-T.MathUtils.smoothstep(gap,1.83,4.83))*1.365*T.MathUtils.smoothstep(dist,1.54,2.65))
    dist=T.MathUtils.lerp(dist,.813,softFocus)
    dist=T.MathUtils.lerp(dist,.319,pet)
    let sideOffset=0
    for(let step=1;step<=10&&shoulder;step++){
      const offset=shoulder*step*.1
      const eye={x:player.x+sx*dist+cz*offset,z:player.z+cz*dist-sx*offset}
      if(blocked(eye,plots,.21)||fleet.props.hits(eye,.18)||fleet.bikes.some(bike=>!bike.owner&&Math.abs(bike.x-eye.x)<.34&&Math.abs(bike.z-eye.z)<.64))break
      sideOffset=offset
    }
    camera.position.set(player.x+sx*dist+cz*sideOffset,0,player.z+cz*dist-sx*sideOffset)
    const chaseY=fleet.ceiling(player,camera.position,1.76+dist*(.4-gateway*.26))
    camera.position.y=player.y+T.MathUtils.lerp(T.MathUtils.lerp(1.59,chaseY,follow),1.227-.506*pet,softFocus)
    const viewSide=sideOffset*(.19-.083*softFocus)
    const viewDown=(1.52-pitch*5-sideOffset*.52)
    const camGuide=T.MathUtils.lerp(1.59-pitch*2,viewDown,follow)
    camera.lookAt(
      player.x + T.MathUtils.lerp(-sx*2+cz*viewSide,a,.836*softFocus),
      player.y + T.MathUtils.lerp(camGuide,.52-.195*pet-(pitch-.082)*2.153,softFocus),
      player.z + T.MathUtils.lerp(-cz*2-sx*viewSide,b,.836*softFocus),
    )
    hero.body.visible = !firstPerson && Math.hypot(dist,sideOffset) > 1.443
  }
  let t = 0,
    bite = 0
  const shadowSight = new T.Vector3(), lightRight=new T.Vector3(), lightUp=new T.Vector3()
  let lastShadow = 0
  function draw(
    dt: number,
    real: number,
    beforeRender?: (context: {
      hero: typeof hero
      stands: Map<string, ReturnType<typeof kiosk>>
      sun: T.DirectionalLight
      sky: T.HemisphereLight
      scene: T.Scene
    }) => boolean,
  ) {
    t += dt
    let moving = false
    if (walking && !beforeRender) {
      const down = (a: string, b: string) => +(keys.has(a) || keys.has(b))
      const f = down('KeyW', 'ArrowUp') - down('KeyS', 'ArrowDown'),
        side = down('KeyD', 'ArrowRight') - down('KeyA', 'ArrowLeft')
      if (f || side) {
        path = []
        destination = undefined
        const d = (real * (keys.has('ShiftLeft') ? 5.7 : 3.15)) / Math.hypot(f, side)
        const x = (side * Math.cos(yaw) - f * Math.sin(yaw)) * d,
          z = (-side * Math.sin(yaw) - f * Math.cos(yaw)) * d
        const steps=Math.max(1,Math.ceil(d/.12))
        for(let i=0;i<steps;i++){
          const escape=fleet.barrier(player,.235)
          if(!fleet.barrier({x:player.x+x/steps,z:player.z},.235)||escape&&!blocked({x:player.x+x/steps,z:player.z},plots,.23))player.x+=x/steps
          if(!fleet.barrier({x:player.x,z:player.z+z/steps},.235)||escape&&!blocked({x:player.x,z:player.z+z/steps},plots,.23))player.z+=z/steps
        }
        hero.body.rotation.y = Math.atan2(x, z)
        moving = true
      } else if (path.length) {
        advance(hero.body, path, real * (destination ? 4.4 : 5.65))
        moving = true
        yaw = hero.body.rotation.y - Math.PI
        if (!path.length && destination) {
          yaw = destination.r
          hero.body.rotation.y = yaw + Math.PI
          destination = undefined
        }
      }
      if (!beforeRender) {
        player.y = deck(player)
        positionCamera(real)
      }
    } else if (!walking) {
      controls.target.x = T.MathUtils.clamp(controls.target.x, bounds.south, bounds.north)
      controls.target.z = T.MathUtils.clamp(controls.target.z, bounds.west, bounds.east)
      controls.target.y = T.MathUtils.clamp(controls.target.y, 0.84, 14)
      controls.update()
    }
    if (eating > 0) {
      eating -= real
      if (eating <= 0) {
        orders.last = orders.food
        orders.food = ''
        orders.notify(orders.last + '吃完啦！')
      }
    }
    if (held !== orders.food) {
      held = orders.food
      hero.hold(held)
      if (hand && hand !== extra.meal.dish && hand!==lunch?.root) hand.userData.disposed=true
      palm?.removeFromParent()
      hand?.removeFromParent()
      if(held==='烤冷面'){
        if(!lunch)lunch=openLunch()
        lunch.useHand(diningArm(hero.body))
      }
      hand = held==='羊肉手抓饭'?extra.meal.dish:held==='烤冷面'?lunch?.root:held ? snack(held) : undefined
      if (hand) {
        palm=carryArm(hero.body,hand)
        camera.add(hand)
      }
    }
    bite = eating > 0 ? Math.abs(Math.sin(eating * 4.25)) : 0
    if (hand) {
      hand.visible = walking&&!beforeRender&&(firstPerson||!hero.body.visible)
      if(hand===extra.meal.dish){
        extra.meal.hold(eating,bite,camera.aspect)
      }else{
        // Account for the phone's horizontal field of view. A real-size bowl
        // fits just above the lower rim, with room to see over it while walking.
        const stick=hand.userData.grip==='stick',plate=hand.userData.grip==='plate'
        const cold=hand===lunch?.root
        const z=(stick?.674:plate?.487:.458)-bite*(stick?.183:cold?.034:.087)
        const half=z*Math.tan(camera.fov*Math.PI/360)
        const side=Math.min(half*.754,Math.max(.007,half*camera.aspect-(plate?.142:.085)))
        const tremor=performance.now()*.005
        hand.position.set(side*(1-(cold?.29:.818)*bite),-half*(stick?.861:plate?.726:.635)+.0019*Math.sin(tremor),-z)
        hand.rotation.set(stick?-.382+.055*bite:plate?.296+.105*bite:.035-.17*bite,
          .179,stick?.249+.031*Math.cos(tremor):-.033+.011*Math.cos(tremor))
        if(cold)lunch?.hold(eating)
      }
    }
    hero.pose(walking ? performance.now() / 1000 : t, +moving, false, bite)
    if(walking&&!beforeRender&&!moving&&!held){
      const now=performance.now()
      for(const c of fleet.cats){
        const until=c.node.userData.petUntil
        if(!until||until<=now||length(c,player)>2.92)continue
        const dx=c.x-player.x,dz=c.z-player.z,a=hero.body.rotation.y
        if(dx*Math.sin(a)+dz*Math.cos(a)<.068)continue
        const side=dx*Math.cos(a)-dz*Math.sin(a)<0?-1:1
        hero.greet(1-(until-now)/1800,length(c,player),side,c.node.userData.resting)
        break
      }
    }
    flow.step(t,dt,map,player,walking,firstPerson,camera,extra.traffic,extra.classmates)
    const sorted = [...stands.values()].sort(
      (a, b) =>
        length(a.plot, walking ? player : controls.target) -
        length(b.plot, walking ? player : controls.target),
    )
    for (const k of sorted) k.step(t, dt, orders, camera.position)
    const [e, n] = en(walking ? player : controls.target)
    warm.forEach((l, i) => {
      l.color.setHex(0xffb551)
      if (e > 14 && e < 102 && Math.abs(n - e * 0.55) < 10) {
        const u = 16 + 4.35 * (Math.round((e - 16) / 4.35) + i - 2)
        l.visible = true
        l.position.copy(v3(at(u, 0.55 * u + (i % 2 ? 1 : -1) * 1.97), 2.05))
        l.intensity = 1.6+11.4*daylight.level
        return
      }
      if (e < -71 && e > -114 && n > 38 && n < 53) {
        l.visible = true
        l.position.copy(v3(at(Math.round(e / 4) * 4 + (i - 2) * 4, 48), 2.96))
        l.intensity = 3+14.5*daylight.level
        return
      }
      if ((n < 37 || n > 103) && n >= -17 && n < 510 && Math.abs(e - eastAt(n)) < 16) {
        const street =
          n < 7
            ? at([2, -1, 5, -9, 4][i], [-7, -5, -5, 4, 11][i])
            : at(eastAt(n) + (i % 2 ? -1 : 1) * 4.4, Math.round(n / 5) * 5 + (i - 2) * 4)
        l.visible = true
        l.position.copy(v3(street, 2.57))
        l.intensity = 1.1+13.9*daylight.level
        return
      }
      l.intensity = 1.44+3.86*daylight.level
      const s = sorted[i]?.plot
      l.visible = true
      if(!s)l.intensity = 0
      if (s) {
        l.color.setHex(0xffe3bc)
        l.position.copy(v3(counter(s, 0.48), 2.112))
        if(s.id==='lengmian'){
          l.position.x-=.474*Math.cos(s.r)
          l.position.z+=.474*Math.sin(s.r)
        }
      }
    })
    const overhead = beforeRender ? beforeRender({ hero, stands, sun, sky, scene }) : !walking
    const target = walking ? player : controls.target
    const distance = camera.position.distanceTo(target)
    camera.near = Math.max(0.078, distance * 0.004)
    camera.far = Math.max(600, distance * 3.2)
    camera.updateProjectionMatrix()
    const market = Math.abs(target.z) < 14 && Math.abs(target.x) < 32 && distance < 50
    const spread = T.MathUtils.clamp(distance / 34, 1, 37)
    // Offset the shadow centre toward what is actually in view. The near
    // depth, the camera target and the light no longer disagree on walk-ins.
    const forward=camera.getWorldDirection(shadowSight)
    const push=overhead ? 0 : 15.8
    sun.target.position.copy(target).addScaledVector(forward,push)
    if(!overhead)sun.target.position.y+=5.17
    // Align the light's horizontal and vertical axes to individual shadow texels.
    // Rounding in world metres made foliage shimmer on slow pans.
    lightRight.set(daylight.position.z,0,-daylight.position.x).normalize()
    lightUp.crossVectors(daylight.position,lightRight).normalize()
    for(const axis of [lightRight,lightUp]){
      const unit=(axis===lightRight ? 82/3072 : 69/2560)*spread
      const offset=sun.target.position.dot(axis)
      sun.target.position.addScaledVector(axis,Math.round(offset/unit)*unit-offset)
    }
    sun.position.copy(daylight.position).multiplyScalar(spread).add(sun.target.position)
    sun.shadow.camera.zoom = 1 / spread
    sun.shadow.camera.far = 100 * spread
    sun.shadow.camera.updateProjectionMatrix()
    ;(scene.fog as T.FogExp2).density = (.00305+.00284*daylight.level) / Math.max(1, distance / 59)
    street.update(t, overhead, camera, night, market,daylight.level)
    stallTime.value=daylight.level
    renderer.shadowMap.autoUpdate = false
    if (canvas.dataset.capture==='movie'||performance.now()-lastShadow>(walking?48:76)) {
      renderer.shadowMap.needsUpdate = true
      lastShadow = performance.now()
    }
    extra.update(t,camera,night,daylight.level,daylight.minute,{fleet,player,crowd})
    shoreline.update(camera,t)
    trees.update(camera,t)
    pads.draw(camera.position)
    lamps.update(target)
    try{
      cast?.begin()
      film.draw(()=>skyEffects(camera,t,false))
    }finally{
      cast?.end()
    }
  }
  return {
    extra, fleet, lamps, pads, flow, cameraWall, scene, renderer, film,lightMarket:street.xiyuan.receive,
    get yaw() {
      return yaw
    },
    get hero() {
      return hero
    },
    sync,
    take,
    draw,
    view,
    hit,
    ghost,
    focus,
    market(i: number) {
      const { x, z } = markets[i].center
      // 切换摆摊地点后，行人视角也从该区域的柜台一侧进入。
      player.copy(v3(map.safe({ x, z: z + 2.5 })))
      yaw = 0
      pitch = 0.05
      hero.body.rotation.y = Math.PI
      path = []
      destination = undefined
      focus(markets[i].center)
      if (i === 2 || i === 3) {
        camera.position.copy(controls.target).add(new T.Vector3(-9, 17, 4))
        controls.update()
      }
      if (i === 1) {
        camera.position.copy(controls.target).add(new T.Vector3(-13, 15, 3))
        controls.update()
      }
    },
    lighting,setHour,daylight,
    controls,
    keys,
    get player() {
      return player
    },
    visit,
    stroll,
    camera,
    crowd,
    nearest,
    approach,
    get walking() {
      return walking
    },
    get first() {
      return firstPerson
    },
    get night() {
      return night
    },
    get eating() {
      return eating > 0
    },
    eat() {
      if (orders.food && !eating) eating = 2.2
    },
    turn(x: number, y: number) {
      yaw -= x * 0.005
      pitch = T.MathUtils.clamp(pitch + y * 0.003, -0.5, 0.65)
    },
    resetWalk() {
      yaw = 0
      pitch = 0.045
    },
    zoom(f: number) {
      camera.position.sub(controls.target).multiplyScalar(f).add(controls.target)
      controls.update()
    },
  }
}
export type Stage = ReturnType<typeof stage>
