import {lowerInGlass} from './viewDetail.js'
import * as T from 'three'
import { whenLoaded, piece, levelController } from './griddle/catalogue.js'
import takeaway from './griddle/takeaway.json' with {type:'json'}
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

// Rigid, independently animated toy joints. Each coloured part uses one draw call.
const material = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.8 })
const distantParts=new WeakMap<T.BufferGeometry, T.BufferGeometry>()
const parts = new Map<string, T.BufferGeometry>()
const joints = new WeakSet<T.Mesh>()
const coats = [0xffbd35, 0x268e91, 0xff6d50, 0x86aecb, 0x8870b3, 0x78ad57, 0xefa1aa, 0xf5e4bb, 0x435b83]
const hairs = [0x271e26, 0x48302d, 0x211e27, 0x693c28]
const faces = [0xffc790, 0xffd5ac, 0xe9a773, 0xffd2a0]
function joint(
  key: string,
  build: (
    shape: (
      c: number,
      x: number,
      y: number,
      z: number,
      w: number,
      h: number,
      d: number,
      round?: number,
    ) => void,
  ) => void,
) {
  let geometry = parts.get(key)
  if (!geometry) {
    const all: T.BufferGeometry[] = [], simplified: T.BufferGeometry[] = []
    build((c, x, y, z, w, h, d, round = 0) => {
      const g =
        round > 0
          ? new RoundedBoxGeometry(w, h, d, 1, round)
          : new T.SphereGeometry(1, 12, 9).scale(w / 2, h / 2, d / 2).toNonIndexed()
      g.translate(x, y, z)
      const color = new T.Color(c),
        count = g.getAttribute('position').count
      const colors = new Float32Array(count * 3)
      for (let i = 0; i < count; i++) color.toArray(colors, i * 3)
      g.setAttribute('color', new T.BufferAttribute(colors, 3))
      all.push(g)
      if(Math.max(w,h,d)>.065&&key.slice(0,4)!=='food'){
        const low=round>.098?new RoundedBoxGeometry(w,h,d,1,round):
          (round?new T.BoxGeometry(w,h,d):new T.SphereGeometry(1,5,4).scale(w/2,h/2,d/2)).toNonIndexed()
        low.translate(x,y,z)
        const tint=new Float32Array(low.attributes.position.count*3)
        for(let j=0;j<tint.length;j+=3)color.toArray(tint,j)
        low.setAttribute('color',new T.BufferAttribute(tint,3))
        simplified.push(low)
      }
    })
    geometry = mergeGeometries(all)!
    if(simplified.length){
      const lod=mergeGeometries(simplified)!
      distantParts.set(geometry,lod)
      lowerInGlass(geometry,lod)
    }
    parts.set(key, geometry)
  }
  const mesh = new T.Mesh(geometry, material)
  joints.add(mesh)
  mesh.castShadow = true
  mesh.receiveShadow = true
  return mesh
}

// A portable serving shares the stall's surfaces and baked contact occlusion.
// Only its transform and choice of LOD belong to an individual customer.
export function snack(dish: string) {
  const tool = dish.startsWith('@')
  const object = tool ? 'serve_' + dish.slice(1) : (takeaway as Record<string,string>)[dish]
  if (!object) throw Error('未装配的菜品 '+dish)
  const root = new T.Group()
  root.name = (tool?'厨具 · ':'外带 · ') + dish
  root.userData.grip = tool
    ? dish === '@tray' ? 'plate' : dish === '@ticket' ? 'ticket' : dish.slice(1)
    : /串|鸡腿|鸡翅|鱿鱼|豆皮|豆干|苕皮/.test(dish) ? 'stick' : /茶|冰沙/.test(dish) ? 'cup'
      : /杂粮|蛋肉堡/.test(dish) ? 'wrap' : 'plate'
  whenLoaded(root,()=>{
    root.add(piece(object))
    root.userData.level = levelController(root)
  })
  return root
}

// Camera-space continuation of the same rounded hand and coat; the grip is
// below the food boat, behind a cup, or wrapped around the bamboo handles.
export function carryArm(body: T.Group, item: T.Object3D) {
  const {coat,skin}=body.userData
  const grip=item.userData.grip||'plate'
  const type=grip==='stick'?'stick':grip==='cup'?'cup':grip==='wrap'?'wrap':'plate'
  const arm=joint('food-view:'+skin+'-'+coat+'-'+type,(a)=>{
    a(skin,0,0,0,.116,.089,.122)
    if(type==='plate'){
      a(skin,-.024,.012,-.005,.102,.057,.118)
      a(skin,.049,.012,.016,.033,.048,.064)
    }
    if(type==='cup'||type==='wrap')a(skin,-.035,.014,-.034,.062,.055,.057)
    a(skin,.027,-.032,.046,.095,.086,.102,.034)
    a(coat,.043,-.045,.071,.103,.102,.061,.022)
    a(coat,.093,-.111,.156,.134,.151,.194,.049)
  })
  arm.name='随身 · 托拿'
  arm.castShadow=false
  if(type==='cup')arm.position.set(.056,-.034,.028)
  else if(type==='wrap')arm.position.set(.038,-.018,.047)
  else if(type==='stick')arm.position.set(.009,-.004,.014)
  else arm.position.set(.028,-.0446,.013)
  if(item.name==='羊肉手抓饭')arm.position.set(.041,-.042,.025)
  arm.rotation.set(.04,.189,type==='plate'?-.023:-.141)
  item.add(arm)
  return arm
}

export function diningArm(body:T.Group) {
  const {coat,skin}=body.userData
  const sleeve=joint('food-reach:'+skin+'-'+coat,(a)=>{
    a(skin,0,0,0,.077,.072,.079)
    a(skin,-.023,-.02,.008,.068,.071,.064,.028)
    a(coat,-.046,-.049,.014,.086,.086,.092,.031)
    a(coat,-.086,-.121,.026,.109,.156,.098,.038)
    a(coat,-.151,-.245,.032,.147,.214,.114,.047)
  })
  sleeve.name='随身 · 持签'
  sleeve.castShadow=false
  return sleeve
}

const cyclingRigs = new WeakMap<T.Group,T.Group>()
function legsOnBike(){
  const rig=new T.Group()
  for(const side of [-1,1]){
   const thigh=joint('cyclist upper',shape=>shape(0x39475d,0,-.19,0,.174,.401,.184,.061))
   const shin=joint('cyclist lower',shape=>shape(0x2e3b50,0,-.19,0,.156,.391,.162,.048))
   const foot=joint('cyclist sneaker',shape=>{
    shape(0xfff7e9,0,.064,.047,.172,.119,.282,.047)
    shape(0x494147,0,.019,.047,.18,.038,.288,.014)
   })
   for(const o of [thigh,shin,foot]){o.position.x=side*.187;rig.add(o)}
  }
  return rig
}
export function pedal(body:T.Group,rotation:number,human=false,steer=0){
 let legs=cyclingRigs.get(body)
 if(!legs){
   legs=legsOnBike();cyclingRigs.set(body,legs)
   body.add(legs)
 }
 legs.visible=true
 body.userData.seated=true
 const pivot=body.children[0]
 pivot.position.y=.501+(human?.014*Math.sin(rotation*2):0)
 pivot.rotation.x=.108
 for(let j=0;j<2;j++){
  const side=j===0?-1:1
  const arm=pivot.children[j*2+2]
  arm.rotation.x=-1.18-.186*steer*side
  arm.rotation.z=steer*.21
  arm.scale.y=1.27+steer*side*.06
  pivot.children[j*2+3].visible=false
  const hipY=pivot.position.y+.416,hipZ=.026
  const footY=human?.348+.124*side*Math.cos(rotation):.382
  const footZ=human?.054+.124*side*Math.sin(rotation):.219
  const dz=footZ-hipZ,dy=footY+.079-hipY
  const span=Math.hypot(dy,dz),reach=Math.max(.378,span*.505)
  const bend=Math.sqrt(Math.max(0,reach*reach-.25*span*span))
  const kneeY=hipY+dy*.5+bend*dz/span,kneeZ=hipZ+dz*.5-bend*dy/span
  const upper=legs.children[j*3],lower=legs.children[j*3+1],shoe=legs.children[j*3+2]
  upper.position.set(side*.178,hipY,hipZ)
  upper.rotation.x=-Math.atan2(kneeZ-hipZ,hipY-kneeY)
  lower.position.set(side*.18,kneeY,kneeZ)
  lower.rotation.x=-Math.atan2(footZ-kneeZ,kneeY-footY-.079)
  upper.scale.y=lower.scale.y=reach/.38
  shoe.position.set(side*(human?.18:.14),footY,footZ)
 }
}

export function person(seed: number, chef = false) {
  const id = seed % 18,
    body = new T.Group(),
    pivot = new T.Group(),
    skin = faces[id % 4],
    hair = hairs[id % 4],
    coat = chef ? 0xfff5df : coats[id % 9]
  body.userData.footprint="walker"
  body.userData.skin=skin
  body.userData.coat=coat
  body.add(pivot)
  const torso = joint('torso' + id + chef, (a) => {
    a(coat, 0, 0.66, 0, 0.51, 0.53, 0.36, 0.105)
    a(0x364356, 0, 0.45, 0, 0.46, 0.18, 0.33, 0.055)
    if (chef) {
      a(coats[id % 9], 0, 0.67, 0.177, 0.35, 0.41, 0.045, 0.015)
      a(0xffffff, 0, 0.57, 0.205, 0.22, 0.08, 0.01, 0.005)
    } else {
      const bag = id % 2 ? 0x97513a : 0x354457
      a(bag, 0, 0.69, -0.226, 0.405, 0.45, 0.23, 0.075)
      a(0xffd99a, 0, 0.64, -0.341, 0.26, 0.12, 0.032, 0.015)
      for (const k of [-1, 1]) a(bag, 0.16 * k, 0.795, 0.169, 0.052, 0.23, 0.042, 0.016)
    }
  })
  const head = joint('head' + id + chef, (a) => {
    a(skin, 0, 0, 0, 0.715, 0.65, 0.62, 0.23)
    a(hair, 0, 0.208, -0.034, 0.759, 0.335, 0.67, 0.158)
    a(hair, 0, 0.017, -0.198, 0.752, 0.54, 0.34, 0.144)
    for (const k of [-1, 1]) {
      a(skin, 0.35 * k, -0.066, 0, 0.118, 0.155, 0.15)
      a(hair, 0.32 * k, 0.058, 0.092, 0.094, 0.25, 0.255, 0.034)
      a(0x241f28, 0.143 * k, -0.052, 0.303, 0.066, 0.097, 0.044)
      a(0xfff8dd, 0.143 * k - 0.008, -0.03, 0.325, 0.02, 0.025, 0.012)
      a(0xf18d77, 0.205 * k, -0.126, 0.285, 0.102, 0.05, 0.029)
    }
    a(0x9e5136, 0, -0.155, 0.307, 0.067, 0.022, 0.015)
    for (let i = 0; i < 3; i++)
      a(hair, (i - 1) * 0.166, 0.169 + (i === id % 3 ? 0.04 : 0), 0.237, 0.26, 0.18 + i * 0.035, 0.184)
    if (chef) {
      a(0xfffaf0, 0, 0.36, 0, 0.73, 0.225, 0.64, 0.09)
      for (let i = -1; i < 2; i++) a(0xfffaf1, i * 0.226, 0.476 - Math.abs(i) * 0.035, 0, 0.427, 0.335, 0.642)
    } else if (id % 4 === 0) {
      a(coat, 0, 0.34, -0.02, 0.8, 0.28, 0.744, 0.138)
      a(coat, 0, 0.26, 0.281, 0.67, 0.07, 0.427, 0.033)
    } else if (id % 4 === 1) a(hair, 0, 0.334, -0.26, 0.36, 0.35, 0.36)
    else if (id % 4 === 2) for (const k of [-1, 1]) a(hair, k * 0.32, -0.11, -0.23, 0.202, 0.462, 0.227, 0.1)
  })
  head.position.y = 1.218
  pivot.add(torso, head)
  const limbs = [-1, 1].map((k) => {
    const arm = joint('arm' + id + chef, (a) => {
      a(coat, 0, -0.098, 0, 0.18, 0.298, 0.209, 0.078)
      a(skin, 0, -0.282, 0.012, 0.166, 0.173, 0.167)
    })
    arm.position.set(k * 0.291, 0.846, 0)
    const leg = joint('leg' + id, (a) => {
      a(0x37445b, 0, -0.157, 0, 0.182, 0.335, 0.226, 0.055)
      a(0xfff7e9, 0, -0.344, 0.045, 0.213, 0.14, 0.32, 0.051)
      a(0x4b3b36, 0, -0.397, 0.045, 0.221, 0.041, 0.325, 0.02)
    })
    leg.position.set(0.123 * k, 0.416, 0)
    pivot.add(arm, leg)
    return { arm, leg, k }
  })
  let held: T.Group | undefined
  const hold = (dish?: string) => {
    if (held) { held.userData.disposed = true; held.removeFromParent() }
    held = dish ? snack(dish) : undefined
    if (held) {
      held.position.set(-0.295, 0.94, 0.375)
      pivot.add(held)
    }
  }
  // The existing rigid pieces rotate around the waist and shoulders.
  // Keep the feet at floor height while leaning toward a cat.
  let leaned=false
  function greet(phase:number,distance:number,side:number,resting:boolean){
    const reach=(1-T.MathUtils.smoothstep(distance,1.08,1.49))
    const w=T.MathUtils.smoothstep(phase,0,.288)*(1-T.MathUtils.smoothstep(phase,.714,1))
    if(w<=0)return
    leaned=true
    const stroke=Math.sin((phase-.28)*Math.PI*5)
    const bend=w*(.226+reach*(resting?.812:.682))
    const hip=.417,ct=Math.cos(bend),st=Math.sin(bend)
    torso.rotation.x=bend
    torso.position.set(0,hip*(1-ct),-hip*st)
    head.rotation.x=.368*w+.216*bend
    head.rotation.y=-side*.126*w
    head.position.set(0,hip+ct*.801,st*.801)
    for(const {arm,k} of limbs){
      arm.position.y=hip+ct*.429
      arm.position.z=st*.429
      arm.rotation.x+=k===side?-w*(.843+.201*stroke-.17*reach):.203*w
      arm.rotation.z+=k===side?-k*.128*w:k*.146*w
    }
  }
  const levels=[torso,head,...limbs.flatMap(v=>[v.arm,v.leg])].map(o=>({
    o,high:o.geometry,low:distantParts.get(o.geometry)??o.geometry
  }))
  let usingLow=false
  const contact = new T.Vector3()
  function pose(t: number, walk = 0, work = false, eat = 0, distance = 0) {
    const low=distance>(usingLow?13.8:16.4)
    if(low!==usingLow){
      for(const v of levels)v.o.geometry=low?v.low:v.high
      usingLow=low
    }
    if(leaned){
     torso.rotation.x=0;torso.position.set(0,0,0);head.position.set(0,1.218,0)
     for(const {arm,k}of limbs)arm.position.set(.291*k,.846,0)
     leaned=false
    }
    if(body.userData.seated){
     body.userData.seated=false
     cyclingRigs.get(body)!.visible=false
     for(const {leg,arm} of limbs){leg.visible=true;arm.scale.y=1}
     pivot.rotation.x=0
    }
    const step = Math.sin(t * 9 + seed) * walk
    pivot.position.y = 0.028 * Math.abs(step) + 0.009 * Math.sin(t * 3 + seed)
    head.rotation.y = Math.sin(t * 1.9 + seed) * 0.128
    head.rotation.x = work ? 0.27 + 0.075 * Math.sin(t * 6) : eat * 0.21
    const grip=held?.userData.grip
    const reach=Math.sin(t*4.17+seed*.91)
    const panTool=grip==='tongs'||grip==='slice'||grip==='spoon'
    for (const { k, leg, arm } of limbs) {
      leg.rotation.x = k * step * 0.69
      const carrying=held && k<0
      arm.rotation.x = carrying
        ? panTool ? -2.259+.114*reach : grip==='whisk' ? -2.153+.233*reach
          : grip==='ticket' ? -1.756 : grip==='stick' ? -1.631-.152*eat : -1.733-(grip==='plate'?.235:.347)*eat-(work?.371:0)
        : work ? -1.35 + k * 0.38 * Math.sin(t * 6) : -k * step * 0.56 - 0.13
      arm.rotation.z = carrying ? (panTool?.306+.166*Math.sin(t*3.51+seed):.091+.546*eat) : k * (0.067 + 0.06 * Math.sin(t * 3))
      arm.scale.y=carrying?(work?1.206:1.058+.106*eat):1
    }
    if (held) {
      const arm=limbs[0].arm
      contact.set(0,-.282*arm.scale.y,.012).applyQuaternion(arm.quaternion).add(arm.position)
      const mug=grip==='wrap'||grip==='cup'
      held.position.copy(contact)
      held.position.y+=grip==='plate'?.077:grip==='stick'?.013:mug?.022:.018
      held.position.z+=grip==='plate'?.031:mug?.106:grip==='stick'?.029:.017
      if(grip==='ticket'){held.position.z+=.098;held.position.y-=.016}
      if(grip==='stick')held.position.z+=.047*eat
      held.rotation.set(panTool?.101*reach:grip==='whisk'?.527*reach:grip==='plate'?-.215*eat:mug?-.22*eat:.068-.17*eat,
        panTool?.26+.171*Math.sin(t*3.512):-.142,grip==='stick'?-.191-.319*eat:grip==='wrap'?-.119:0)
      if(grip==='ticket')held.rotation.set(.79,-.131,-.159)
      held.userData.level?.(distance*1.64)
      held.visible=distance<28
    }
  }
  return { body, pose, hold, greet }
}

// Distant e-bike commuters use their own rigid seated silhouette. The pose is
// derived from the rider's actual joints, so a change of scale never changes
// the rider's outfit. Human-powered and player bikes keep the articulated rig.
export function commuteAvatars(scene:T.Scene){
 const figures=Array.from({length:14},(_,i)=>{
  const avatar=person(2+i)
  avatar.pose(0)
  avatar.body.position.z=-.16
  pedal(avatar.body,0)
  avatar.body.updateMatrixWorld()
  const shapes:T.BufferGeometry[]=[]
  avatar.body.traverseVisible(s=>{
   if(!(s instanceof T.Mesh))return
   const part=distantParts.get(s.geometry)
   if(part)shapes.push(part.clone().applyMatrix4(s.matrixWorld))
  })
  const model=new T.InstancedMesh(mergeGeometries(shapes)!,material,24)
  model.name='文南高速 · 骑行同学 '+i
  model.instanceMatrix.setUsage(T.DynamicDrawUsage)
  model.castShadow=true
  model.receiveShadow=true
  model.count=0
  model.frustumCulled=false
  scene.add(model)
  return model
 })
 return {
  begin(){for(const m of figures)m.count=0},
  add(id:number,o:T.Object3D){
   o.updateMatrix()
   const m=figures[id]
   m.setMatrixAt(m.count++,o.matrix)
  },
  end(){
   for(const m of figures){
    m.visible=m.count>0
    if(m.visible)m.instanceMatrix.needsUpdate=true
   }
  }
 }
}

// Local-space joint buffers are shared across the cast. Use one multi-draw
// for all visible joints. The original articulated graph stays authoritative
// for picking, hands, eye contact, animation and the other renderers.
export function characterDraws(scene:T.Scene,renderer:T.WebGLRenderer){
  if(!renderer.extensions.has('WEBGL_multi_draw'))return null
  const capacity=2048,vertices=850000
  const people=new T.BatchedMesh(capacity,vertices,0,material)
  people.name='同学和店员 · 关节'
  people.userData.isActor=true
  people.frustumCulled=false;people.perObjectFrustumCulled=true
  people.sortObjects=false
  people.castShadow=people.receiveShadow=true
  people.visible=false
  scene.add(people)
  const refs=new WeakMap<T.BufferGeometry,number>(),hidden:T.Mesh[]=[]
  const handles:number[]=[],keys:number[]=[]
  let count=0,used=0,previous=0
  function add(o:T.Object3D){
   const target=o as T.Mesh
   if(!joints.has(target)||target.material!==material||count>=capacity)return
   const geom=target.geometry
   let key=refs.get(geom)
   if(key===undefined){
    const len=geom.attributes.position.count
    if(used+len>vertices||geom.index)return
    key=people.addGeometry(geom)
    refs.set(geom,key);used+=len
   }
   if(count===handles.length){
    handles.push(people.addInstance(key))
    keys.push(key)
   }
   const h=handles[count]
   if(keys[count]!==key){people.setGeometryIdAt(h,key);keys[count]=key}
   if(count>=previous)people.setVisibleAt(h,true)
   people.setMatrixAt(h,target.matrixWorld)
   target.visible=false;hidden.push(target);count++
  }
  function collect(o:T.Object3D){
   if(o.userData.footprint!=='walker')return
   o.updateWorldMatrix(true,true)
   o.traverseVisible(add)
  }
  function begin(){
   count=0
   scene.traverseVisible(collect)
   for(let i=count;i<previous;i++)people.setVisibleAt(handles[i],false)
   people.visible=count>0
   previous=count
  }
  function end(){
   for(const o of hidden)o.visible=true
   hidden.length=0;people.visible=false
  }
  return {begin,end}
}
