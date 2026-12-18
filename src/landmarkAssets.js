import { retryAsset } from './retryAsset.js'
import * as T from 'three'
import {architecturalGlass,buildingFinish} from './facadeOptics.js'
import {floodlights} from './floodlights.js'
import {glazing} from './glazing.js'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import { surface } from './surfaces.js'
import {courtNight,courtLighting} from './courtLight.js'

// The texture coordinates in the editable models are in metres. Correct each
// scan's average reflectance once, retaining the stone, grain and tooling marks.
const finish={
 Ceramic:['concrete_wall_008',.137,2.76,2.814,3.3],
 Fascia:['concrete_wall_008',.167,2.69,2.833,3.265],
 Limestone:['concrete_wall_008',.23,2.51,2.63,3.12],
 Chalk:['concrete_wall_008',.15,2.71,2.87,3.24],
 Weathered:['concrete_wall_008',.55,2.11,2.22,2.54],
 Sill:['concrete_wall_008',.24,2.57,2.77,3.35],
 Tile:['concrete_wall_008',.16,2.6,2.73,3.31],
 Paver:['concrete_tiles',.46,3.83,4.49,5.31],
 Ivory:['concrete_tiles',.19,4.42,5.71,7.1],
 Joint:['concrete_wall_008',.42,2.35,2.51,2.72],
 Granite:['granite_tile',.31,5.4,5.55,5.68],
 NightTile:['granite_tile',.17,5.4,5.55,5.68],
 Honey:['oak_veneer_01',.23,2.77,3.14,3.68],
 Walnut:['oak_veneer_01',.21,2.88,3.18,3.81],
 Ash:['oak_veneer_01',.21,2.84,3.15,3.81],
 Bamboo:['oak_veneer_01',.23,2.72,3.14,3.6],
 Lining:['concrete_wall_008',.126,2.43,2.67,3.02],
 Steel:['metal_plate_02',.26,3.6,3.7,3.8],
 Anodized:['metal_plate_02',.139,3.34,3.42,3.58],
 LightStone:['concrete_wall_008',.34,2.45,2.59,3.03],
 WoodBench:['oak_veneer_01',.23,2.96,3.27,3.87],
 Cast:['metal_plate_02',.32,3.2,3.43,3.61],
 Pine:['metal_plate_02',.108,3.5,3.66,3.82],
 WhiteMetal:['metal_plate_02',.142,3.4,3.61,3.7],
 Wood:['oak_veneer_01',.32,2.7,3.14,3.68],
 Asphalt:['worn_asphalt',.53,4.71,7.73,8.33],
 WetFoot:['concrete_wall_008',.41,1.76,2.1,2.56]
}
const permanent={TaiGuide:[0x5af7a2,1.16],TaiLamp:[0xfff6da,2.38],Indicative:[0x47ff9e,1.89],LitGlass:[0xffc57a,1.87],LightStrip:[0xfff4d9,2.35],TealLED:[0x3cfbc3,2.51],Violet:[0xac8dff,2.11]}
const illumination={TaiLit:[0xffd690,.014],TaiTube:[0xffefce,1.761],TaiSpot:[0xffc682,2.814],
 WhiteLite:[0xffe6c0,3.3], Cove:[0xffac50,2.79], Amber:[0xffb466,2.75], WindowLight:[0xffce8f,1.25], Dial:[0xffeca5,1.14],
 Letter:[0xffbe49,.57], Red:[0xbd1d10,.12],
}
const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
export async function loadModel(file) {
  const url = '.' + file
  if (typeof __PACKED_MODELS__ === 'undefined' || !__PACKED_MODELS__) return loader.loadAsync(url)
  const bytes = await retryAsset(url + '.bin', unpackModel)
  return loader.parseAsync(bytes, './')
}

async function unpackModel(url) {
  const response = await fetch(url)
  if (!response.ok) {
    const error = new Error('加载模型失败 ' + url + ' (' + response.status + ')')
    error.status = response.status
    throw error
  }
  let bytes
  if (typeof DecompressionStream === 'function' && response.body) {
    const stream = response.body.pipeThrough(new DecompressionStream('gzip'))
    bytes = await new Response(stream).arrayBuffer()
  } else {
    const { gunzipSync } = await import('three/addons/libs/fflate.module.js')
    const raw = gunzipSync(new Uint8Array(await response.arrayBuffer()))
    bytes = raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength)
  }
  return bytes
}
export function landmarks(){
 const darkness={value:0}
 const glass=architecturalGlass(darkness)
 const materials=new Map(), lighting=[], hands=[]
 async function install(site,file){
   const subject=file==='/jiukong.glb'?'bridge':file==='/wenbo_clock.glb'?'tower':''
   const inCourt=file.startsWith('/wentai_')
   const {scene}=await loadModel(file)
   scene.traverse(node=>{
    if(!node.isMesh)return
    const m=node.material,key=m.name
    node.receiveShadow=true
    if(/^Tai(Snow|Band|Stone|StoneB|Skirt|Ply|Reveal|Plinth)$/.test(key))node.renderOrder=-140
    node.castShadow=!['WhiteLine','Amber','WindowLight'].includes(key)
    if(['Showcase','ClearCup','TaiDoor','TaiGlass','TaiSide','TaiLamp','TaiTube','TaiSpot'].includes(key))node.castShadow=false
    const mapped=inCourt&&!!node.geometry.attributes.uv1&&!!node.geometry.attributes.color
    const uid=(inCourt?file+(mapped?'|lit':''):subject)+':'+key
    if(!materials.has(uid)){
      if(key==='Showcase'||key==='ClearCup'){
        m.transparent=true;m.opacity=key==='ClearCup'?.18:.245;m.depthWrite=false
        m.envMapIntensity=1.45
      }
      if(key==='PCSheet'||key==='PCLite'){
        m.transparent=true;m.depthWrite=false;m.opacity=key==='PCSheet'?.654:.81
        m.envMapIntensity=1.64
      }
      buildingFinish(m,darkness)
      if(/^Litter|^Sprout$|^Stem$/.test(key))m.side=T.DoubleSide
      if(/^Bollard$/.test(key)){
        Object.assign(m,surface('bush_granite',.588));m.color.multiplyScalar(1.229)
      }
      if(/^PitIron$|^PitRub$|^CoverCast$|^CoverRib$/.test(key))Object.assign(m,surface('drawn_steel',.37))
      if(key==='TaiLinen'||key==='TaiSage')m.side=T.DoubleSide
      if(finish[key]){
        const [name,strength,r,g,b]=finish[key]
        Object.assign(m,surface(name,strength))
        m.color.multiply(new T.Color(r,g,b))
        m.roughness=Math.min(1,m.roughness*1.17)
      }
      if(illumination[key]){
       m.emissive.setHex(illumination[key][0])
       lighting.push([m,illumination[key][1]])
      }
      if(permanent[key]){
       m.emissive.setHex(permanent[key][0])
       m.emissiveIntensity=permanent[key][1]
      }
      if(key.startsWith('Glass')){
        m.envMapIntensity=1.42
        m.metalness=.36
      }
      glazing(m,darkness)
      if(mapped)courtLighting(m)
      if(subject)floodlights(m,subject,site,darkness)
      materials.set(uid,m)
    }
    node.material=materials.get(uid)
    glass.coat(node)
   })
   // gltfpack may place all primitives under one quantization transform.
   // Reparent only after traversal, preserving the imported metre positions.
   const moving=[]
   scene.traverse(n=>{if(n.isMesh&&/^(Hour|Minute)[0-3]$/.test(n.material.name))moving.push(n)})
   for(const n of moving){
     const key=n.material.name
     const axle=new T.Group(),arm=new T.Group()
     axle.rotation.y=Number(key.at(-1))*Math.PI/2
     axle.position.y=39.35
     axle.add(arm)
     scene.add(axle)
     arm.attach(n)
     hands.push({arm,period:key.startsWith('Hour')?720:60})
   }
   site.add(scene)
   return scene
 }
 return {install,mirror:glass.mirror, light(dark,minute){
   darkness.value=courtNight.value=dark
   for(const {arm,period} of hands)arm.rotation.z=-minute/period*Math.PI*2
   for(const [m,strength] of lighting)m.emissiveIntensity=dark*dark*strength
 }}
}
