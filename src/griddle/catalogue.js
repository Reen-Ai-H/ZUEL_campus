import { retryAsset } from '../retryAsset.js'
import {lowerInGlass} from '../viewDetail.js'
import * as T from 'three'
import {loadModel} from '../landmarkAssets.js'
import {alloy,iron,glass} from './finish.js'
import decks from './tradeDecks.json' with {type:'json'}

// Collapse tiny Blender material submeshes into one lit draw for each physical
// assembly. Keep the different coefficients on vertices. Coordinates are still
// in metres, in the vendor's reference frame, even on a rotated stall.
const library=new Map(),distant=new Map(),modelScale=new WeakMap(),pending=new Set(),pigments=new Map()
let initialization,ready=false
const tint=m=>m==='Red'?1:m==='Vinyl'?2:m==='Hood'?3:0
const cloth=/^(Hem|Vinyl|Cloth|Hood|Waffle)$/
const wood=/^(Plank|Beech|Bamboo|Birch)$/
const forFood=new Set('Broth Fat Crumb Ham Malt Amber Skin Sprout Fresh Moss Chili Tofu Dough Salmon Onion Chestnut Ketchup Honey Corn Ginger Longan Tea Bean Taro Plum Yolk Meringue HoneyLeg Scorch Cumin Squid Sucker Apricot Cabbage Chive Spinach Sesame BlackTea Grape Stock GlazeOil Pear Fry Rice Dates Carrot Mint'.split(' '))
const glow={Strip:3.61,Lit:2.87,Pilot:1.916,Ember:1.653,BrightCoal:2.173}
const kind=name=>cloth.test(name)?1:wood.test(name)?2:forFood.has(name)?4:/^(Paper|Pulp|Kraft)$/.test(name)?3:0
function ingest(asset,target=library){
 const keysets=new Map()
 const p=new T.Vector3(),n=new T.Vector3(),normalMatrix=new T.Matrix3()
 asset.scene.updateMatrixWorld(true)
 asset.scene.traverse(o=>{
  if(!o.isMesh)return
  const [part,name]=o.material.name.split('__')
  if(!part||!name)throw Error('未命名摊车件 '+o.material.name)
  const technique=name==='HotPlate'?'plate':name==='Glaze'?'glass':'finish'
  const key=part+'/'+technique
  if(!keysets.has(key))keysets.set(key,{part,technique,vertices:0,indices:0,parts:[]})
  const out=keysets.get(key)
  out.parts.push({o,name});out.vertices+=o.geometry.attributes.position.count;out.indices+=o.geometry.index.count
 })
 // The stations contain hundreds of thousands of vertices. Fill typed
 // arrays in place. Keeping JS arrays of boxed coordinates doubled peak RAM.
 for(const {part,technique,vertices,indices,parts} of keysets.values()){
  const g=new T.BufferGeometry()
  function assign(key,k,Type=Float32Array,unit=false){
   const attr=new T.BufferAttribute(new Type(vertices*k),k,unit)
   g.setAttribute(key,attr);return attr
  }
  const pos=assign('position',3),nor=assign('normal',3,Int16Array,true),uv=assign('uv',2)
  const food=technique==='finish'
  const tinting=food&&assign('color',3,Uint16Array,true)
  const details=food&&assign('alloyInfo',4)
  const dust=food&&assign('stock',2)
  const order=vertices<65535?new Uint16Array(indices):new Uint32Array(indices)
  let at=0,first=0
  for(const {o,name} of parts){
   const mesh=o.geometry,a=mesh.attributes,c=o.material.color
   const code=kind(name),custom=tint(name),shine=glow[name]||0
   normalMatrix.getNormalMatrix(o.matrixWorld)
   for(let i=0;i<a.position.count;i++){
    const k=first+i
    p.fromBufferAttribute(a.position,i).applyMatrix4(o.matrixWorld)
    n.fromBufferAttribute(a.normal,i).applyNormalMatrix(normalMatrix)
    pos.setXYZ(k,p.x,p.y,p.z);nor.setXYZ(k,n.x,n.y,n.z)
    if(technique==='plate')uv.setXY(k,p.x/.732+.5,.5-(p.z+.355)/.504)
    else uv.setXY(k,a.uv.getX(i),a.uv.getY(i))
    if(food){
     tinting.setXYZ(k,c.r,c.g,c.b)
     details.setXYZW(k,o.material.roughness,o.material.metalness,shine,custom)
     dust.setXY(k,code,a.color?a.color.getX(i):1)
    }
   }
   for(let i=0;i<mesh.index.count;i++)order[at++]=mesh.index.getX(i)+first
   first+=a.position.count
  }
  g.setIndex(new T.BufferAttribute(order,1));g.computeBoundingBox();g.computeBoundingSphere()
  g.name='西苑 · '+part;g.userData.sharedCart=true
  if(!target.has(part))target.set(part,[])
  target.get(part).push({g,technique})
 }
}
export const foodPrints=new Map()
async function photos(){
 const loader=new T.ImageLoader()
 await Promise.all([...Object.keys(decks),'meihuagao2','meihuagao3'].map(async name=>{
  const file='xy_dish_'+name+'.webp'
  foodPrints.set(name,await retryAsset('./surface/'+file, url => loader.loadAsync(url)))
 }))
}
export function loadCarts(){
 if(!initialization)initialization=Promise.all([
   loadModel('/hawker_cart.glb').then(ingest),
   loadModel('/hawker_iron.glb').then(ingest),
   loadModel('/hawker_trade.glb').then(ingest),
   loadModel('/hawker_outfit.glb').then(ingest),
   loadModel('/hand_goods.glb').then(ingest),
   loadModel('/hand_goods_far.glb').then(o=>ingest(o,distant)),
   loadModel('/hawker_cart_far.glb').then(o=>ingest(o,distant)),
   loadModel('/hawker_trade_far.glb').then(o=>ingest(o,distant)),
   loadModel('/hawker_outfit_far.glb').then(o=>ingest(o,distant)),
   photos(),
 ]).then(()=>{
  ready=true
  for(const item of pending)if(!item.root.userData.disposed)item.install()
  pending.clear()
 })
 return initialization
}
export function whenLoaded(root,install){
 if(ready)install()
 else {pending.add({root,install});loadCarts()}
}
export function enamel(s){
 const t=new T.Color(s||'#8d2822')
 const l=t.getHSL({h:0,s:0,l:0})
 return t.setHSL(l.h,Math.min(.684,l.s*.904),T.MathUtils.clamp(l.l*.866,.243,.517))
}
export function piece(name,theme,hero=false,special=null){
 if(!library.has(name))throw Error('没有摊车型号 '+name)
 const ret=new T.Group()
 ret.name='市集 · '+name
 const colour=enamel(theme)
 const deck=name==='carcase'?decks[hero]||null:null
 const useTint=['fairing','arch','tarp','boxroof','stays','marquee','valance'].includes(name)
 const held=/^(carry|serve)_/.test(name)
 for(const {g,technique} of library.get(name)){
  const key=technique+'/'+(useTint?colour.getHexString():held?'held':'common')+(name==='carcase'?'/'+String(hero):'')
  if(!pigments.has(key)){
   const m=technique==='glass'?glass():technique==='plate'?iron():alloy(useTint?colour:new T.Color(0x9b3024),name==='carcase'?(hero===true||hero==='lengmian'?2:1):held?-1:0,deck)
   m.userData.sharedCart=true
   pigments.set(key,m)
  }
  const mat=special&&technique==='plate'?special:pigments.get(key)
  const mesh=new T.Mesh(g,mat)
  mesh.name=name+' · '+technique
  mesh.castShadow=technique!=='glass'
  mesh.receiveShadow=true
  const far=distant.get(name)?.find(o=>o.technique===technique)
  if(far){modelScale.set(mesh,[g,far.g]);lowerInGlass(g,far.g)}
  ret.add(mesh)
 }
 return ret
}
export function shell(parent,variant,theme,id,extras){
 for(const key of ['carcase','stays','fairing','guard',variant,...extras])parent.add(piece(key,theme,id))
}
export function levelController(parent){
 const pairs=[]
 parent.traverse(o=>{if(modelScale.has(o))pairs.push([o,...modelScale.get(o)])})
 let lower=false
 return d=>{
   const far=d>(lower?8.7:10.1)
   if(far===lower)return
   lower=far
   for(const [obj,hi,lo] of pairs)obj.geometry=lower?lo:hi
 }
}
export function clearCart(root){
 root.userData.disposed=true
 const geos=new Set(),mats=new Set()
 root.traverse(o=>{
  if(o.isInstancedMesh)o.dispose()
  if(o.geometry&&!o.geometry.userData.sharedCart)geos.add(o.geometry)
  if(o.material&&!o.material.userData.sharedCart)mats.add(o.material)
 })
 for(const m of mats){
  if(m.userData.ownsCartMap)m.map?.dispose()
  m.dispose()
 }
 for(const g of geos)g.dispose()
 root.removeFromParent()
}
export function ghostMaterials(root){
 // An editing preview has its own blend state. Never dim a neighbour when a
 // saved cart is dragged, recoloured, undone or removed from this street.
 const ghost=new Map()
 root.traverse(o=>{
  if(!o.isMesh)return
  const src=o.material
  if(!src.userData.sharedCart){src.transparent=true;src.opacity*=.69;src.depthWrite=false;return}
  if(!ghost.has(src)){
   const m=src.clone()
   m.onBeforeCompile=src.onBeforeCompile;m.customProgramCacheKey=src.customProgramCacheKey
   m.userData={};m.transparent=true;m.opacity*=.62;m.depthWrite=false
   ghost.set(src,m)
  }
  o.material=ghost.get(src)
 })
}
