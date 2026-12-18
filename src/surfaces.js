import { retryAsset } from './retryAsset.js'
import * as T from 'three'

const source=new T.ImageLoader(),maps=new Map()
const blockIndex=typeof __NANHU_BLOCKS__==='undefined'?{}:__NANHU_BLOCKS__
let supportsBlocks=false
const loading=[]
export function selectSurfaces(renderer){
  supportsBlocks=typeof DecompressionStream==='function'&&renderer.extensions.has('EXT_texture_compression_bptc')
}
export async function waitForSurfaces(){
  while(loading.length){
    const failures=(await Promise.all(loading.splice(0))).filter(Boolean)
    if(failures.length)throw failures[0]
  }
}
function webp(name) {
  const texture = new T.Texture()
  const load = retryAsset('./surface/' + name, url => source.loadAsync(url))
    .then(image => {
      texture.image = image
      texture.needsUpdate = true
    })
  loading.push(load.catch(error => error))
  return texture
}
function compressed(name,[width,height,flip]){
  const file='./gpu/'+name.replace(/\.webp$/,'.bc7.gz')
  const texture=new T.CompressedTexture([],width,height,T.RGBA_BPTC_Format)
  async function upload(){
    try{
      const response=await fetch(file)
      if(!response.ok||!response.body)throw Error(file)
      const bytes=new Uint8Array(await new Response(response.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer())
      const levels=[]
      let offset=0,w=width,h=height
      for(;;){
        const n=Math.ceil(w/4)*Math.ceil(h/4)*16
        levels.push({width:w,height:h,data:bytes.subarray(offset,offset+n)})
        offset+=n
        if(w===1&&h===1)break
        w=Math.max(1,w>>1);h=Math.max(1,h>>1)
      }
      if(bytes.length!==offset)throw Error('BC7 mip chain length: '+name)
      texture.mipmaps=levels
      texture.needsUpdate=true
    }catch{
      // An interrupted cache copy must not leave the scene with a blank material.
      const original=await new T.ImageLoader().loadAsync('./surface/'+name)
      texture.isCompressedTexture=false
      texture.format=T.RGBAFormat
      texture.flipY=flip
      texture.generateMipmaps=true
      texture.image=original
      texture.needsUpdate=true
    }
  }
  loading.push(upload().catch(e=>e))
  return texture
}
export function detailMap(name,srgb=false){
  if(!maps.has(name)){
    const info=blockIndex[name]
    const tex=supportsBlocks&&info&&info[3]===srgb?compressed(name,info):webp(name)
    tex.wrapS=tex.wrapT=T.RepeatWrapping
    tex.anisotropy=6
    tex.name=name
    if(srgb)tex.colorSpace=T.SRGBColorSpace
    maps.set(name,tex)
  }
  return maps.get(name)
}
export function surface(asset,depth=.36) {
  function texture(kind) {
    const name=asset+'_'+kind+'.webp'
    return detailMap(name,kind==='albedo')
  }
  return {map:texture('albedo'),normalMap:texture('normal'),normalScale:new T.Vector2(depth,depth),
    roughnessMap:texture('roughness')}
}

// A low frequency HDR dome plus a few warm panels at street/shop height.
// Metals catch the long eaves and window shapes, and dielectrics keep their
// grazing reflections. PMREM is filtered once. The visual sky is independent.
export function lightingProbe(renderer,scene){
  const w=512,h=256,data=new Float32Array(w*h*4)
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
    const a=(i/w-.5)*Math.PI*2,b=(j/h-.5)*Math.PI
    const y=Math.sin(b)
    const wave=.061+.033*Math.cos(13*a)+.094*Math.max(0,Math.sin(6*a))
    const building=y<wave
    const clear=Math.pow(1-Math.max(0,y),3)
    const horizon=Math.max(0,Math.cos(a*2.1+.95))
    const panel=Math.abs(y-.063)<.052&&Math.sin(a*14.5)>.1&&Math.cos(a*50)<.87?2.4:0
    const bars=y>.55&&y<.592&&Math.sin(2*a)>.35?4.5:0
    const sun=6.5*Math.exp(-(((a-2.61)*5)**2+((b-.31)*16)**2))
    const glow=panel+bars+sun
    const k=(j*w+i)*4
    data[k]=(building?.14:.57+clear*(1.62+horizon))+glow
    data[k+1]=(building?.123:1.02+clear*.91)+glow*.765
    data[k+2]=(building?.108:1.65+clear*.135)+glow*.48
    data[k+3]=1
  }
  const hdr=new T.DataTexture(data,w,h,T.RGBAFormat,T.FloatType)
  hdr.mapping=T.EquirectangularReflectionMapping
  hdr.needsUpdate=true
  const pmrem=new T.PMREMGenerator(renderer)
  const target=pmrem.fromEquirectangular(hdr)
  scene.environment=target.texture
  scene.environmentIntensity=.24
  hdr.dispose();pmrem.dispose()
  return target
}

const pools=new Map()
export function contact(parent,x,y,z,w,d,opacity=.36,corner=.13){
  const key=opacity+':'+corner
  let m=pools.get(key)
  if(!m){
    const size=96
    const data=new Uint8Array(size*size*4)
    for(let j=0;j<size;j++)for(let i=0;i<size;i++){
      const u=Math.abs((i+.5)*2/size-1),v=Math.abs((j+.5)*2/size-1)
      const r=corner>.9?Math.hypot(u,v):Math.hypot(Math.max(0,u-1+corner),Math.max(0,v-1+corner))/corner
      const a=1-T.MathUtils.smoothstep(r,0,1)
      const k=(j*size+i)*4
      data[k]=data[k+1]=data[k+2]=255
      data[k+3]=Math.round(255*a*a)
    }
    const map=new T.DataTexture(data,size,size)
    map.magFilter=map.minFilter=T.LinearFilter
    map.needsUpdate=true
    m=new T.MeshBasicMaterial({map,color:0x210e04,transparent:true,opacity,depthWrite:false})
    pools.set(key,m)
  }
  const blob=new T.Mesh(plane,m)
  blob.rotation.x=-Math.PI/2
  blob.scale.set(w,d,1)
  blob.position.set(x,y,z)
  blob.renderOrder=2
  parent.add(blob)
  return blob
}
const plane=new T.PlaneGeometry(1,1)

// Keep the surveyed colours, mortar joints, cracks and repairs at the scale of
// each road. Overlay a second metric layer so close camera shots keep grain.
export function wornGround(base,mode){
 const info={
   grass:['sparse_grass',.47,3.78,5.92,6.9,7.03,.53,.96],
   asphalt:['worn_asphalt',.45,2.093,12.12,17.43,19.69,.58,.89],
   stone:['concrete_tiles',.34,1.69,4.5,5.71,6.66,.63,.95],
   lane:['granite_tile',.38,3.03,5.7,5.9,6.14,.82,.98]
 }
 const [name,length,scale,r,g,b,mix,roughness]=info[mode]
 const {map,normalMap,roughnessMap,normalScale}=surface(name,length)
 const m=new T.MeshStandardMaterial({map:base,normalMap,roughnessMap,normalScale,
     vertexColors:mode!=='lane',roughness})
 const gain=new T.Vector3(r,g,b)
 m.onBeforeCompile=shader=>{
  Object.assign(shader.uniforms,{grit:{value:map},gain:{value:gain},detailRatio:{value:mix},detailScale:{value:scale}})
  shader.vertexShader='uniform float detailScale;\n'+shader.vertexShader.replace('#include <uv_vertex>',`#include <uv_vertex>
    vNormalMapUv=vMapUv*detailScale;
    vRoughnessMapUv=vNormalMapUv;`)
  shader.fragmentShader=`uniform sampler2D grit;
    uniform vec3 gain;
    uniform float detailRatio;
    `+shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
    vec3 mottling=texture2D(grit,vNormalMapUv).rgb*gain;
    mottling=mix(mottling,vec3(dot(mottling,vec3(.30,.59,.11))),.58);
    diffuseColor.rgb*=mix(vec3(1.),min(vec3(2.56),mottling),detailRatio);`)
 }
 m.customProgramCacheKey=()=> 'nanhu_mineral_1'
 return m
}
