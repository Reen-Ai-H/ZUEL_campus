import { retryAsset } from './retryAsset.js'
import * as T from 'three'
import {detailMap} from './surfaces.js'
import { cycleInstances } from './commuteModels.js'
import { loadModel } from './landmarkAssets.js'

// Bake the editable material groups into one indexed draw for each hinge.
// Wheel roll is measured in travelled metres, including walking the bike back.
function parts(scene){
 scene.updateMatrixWorld()
 const buckets=new Map()
 const pos=new T.Vector3(),norm=new T.Vector3()
 scene.traverse(o=>{
  if(!o.isMesh)return
  const g=o.geometry,m=o.material
  const [part,finish]=m.name.split('__')
  if(!finish)throw Error('单车材质缺少铰链名 '+m.name)
  if(!buckets.has(part))buckets.set(part,{p:[],n:[],c:[],f:[],i:[]})
  const {p,n,c,f,i}=buckets.get(part),start=p.length/3
  const basis=new T.Matrix3().getNormalMatrix(o.matrixWorld)
  for(let j=0;j<g.attributes.position.count;j++){
   pos.fromBufferAttribute(g.attributes.position,j).applyMatrix4(o.matrixWorld)
   norm.fromBufferAttribute(g.attributes.normal,j).applyNormalMatrix(basis)
   p.push(pos.x,pos.y,pos.z)
   n.push(norm.x,norm.y,norm.z)
   const cavity=g.attributes.color?g.attributes.color.getX(j):1
   c.push(m.color.r*cavity,m.color.g*cavity,m.color.b*cavity)
   f.push(m.roughness,m.metalness,finish==='Lamp'?1:finish==='Tail'?.54:
    finish==='Enamel'||finish==='Weld'?-1:finish==='Trim'?-.692:finish==='Mist'?-.471:0)
  }
  for(let j=0;j<g.index.count;j++)i.push(start+g.index.getX(j))
 })
 function make(names,x=0,y=0,z=0){
   const g=new T.BufferGeometry(),p=[],n=[],c=[],f=[],i=[]
   for(const name of names){
    const s=buckets.get(name),off=p.length/3
    for(const [out,values] of [[p,s.p],[n,s.n],[c,s.c],[f,s.f]])for(const v of values)out.push(v)
    for(const j of s.i)i.push(j+off)
   }
   for(const [k,a]of [['position',p],['normal',n],['color',c],['enamel',f]])
    g.setAttribute(k,new T.Float32BufferAttribute(a,3))
   g.setIndex(i);g.translate(-x,-y,-z)
   return g
 }
 return {
  body:make(['Body']),
  bar:make(['Fork'],0,.82,.428),
  front:make(['FrontWheel'],0,.33,.578),
  back:make(['RearWheel'],0,.33,-.565),
  crank:make(['Crank'],0,.33,-.051),
  foot:make(['Stand'],.093,.306,-.337),
 }
}
// Multiple production batches of the original two liveries. A stable serial
// chooses the ageing of the lacquer, not the player's position or the LOD.
const paints=[
 [1.004,.985,.954],[.582,.722,.819],[.433,.672,.578],[.828,.83,.781],
 [.718,.928,.896],[.751,.83,.95],[.499,.617,.66],[.69,.881,.738],
 [.874,.902,.855],[.561,.831,.825],[.627,.635,.559],[1.026,1.107,.941],
 [.778,.629,.56],[.687,.931,1.06],[.506,.706,.774],[.892,.772,.739]
].map(v=>new T.Color(...v))
function batch(red,id){
 let code=0
 for(const ch of id)code=Math.imul(code^ch.charCodeAt(0),0x45d9f3b)
 return (red?8:0)+((code^(code>>>10)^(code>>>22))&7)
}
function paint(hour,varnish){
 const material=new T.MeshStandardMaterial({vertexColors:true,envMapIntensity:1.352})
 material.userData.localGloss='court'
 const wear=detailMap('runoff_mask.webp')
 material.onBeforeCompile=s=>{
  s.uniforms.headlamps=hour
  s.uniforms.batchTone={value:varnish}
  s.uniforms.wearMap={value:wear}
  const coord='varying vec3 prop; varying vec3 paintPt; varying vec3 coatTone;\n'
  s.vertexShader='attribute vec3 enamel; uniform vec3 batchTone; '+coord+s.vertexShader
   .replace('#include <color_vertex>',`
      #include <color_vertex>
      #ifdef USE_INSTANCING_COLOR
       vColor.rgb=color.rgb;
       coatTone=instanceColor;
      #else
       coatTone=batchTone;
      #endif
   `).replace('#include <begin_vertex>',
     '#include <begin_vertex>\nprop=enamel;paintPt=position;')
  s.fragmentShader='uniform float headlamps; uniform sampler2D wearMap; '+coord+s.fragmentShader
   .replace('#include <color_fragment>',`#include <color_fragment>
      float lacquer=clamp(-prop.z,0.,1.);
      diffuseColor.rgb*=mix(vec3(1.),coatTone,lacquer);
      vec2 axis=coatTone.gb*.837+vec2(paintPt.x+paintPt.z*.426,paintPt.y+paintPt.z*.583);
      vec3 scuff=texture2D(wearMap,axis*vec2(1.86,2.497)).rgb;
      vec3 dust=texture2D(wearMap,axis*vec2(5.77,9.44)).rgb;
      float closeDetail=1.-smoothstep(4.2,10.7,length(vViewPosition));
      float chips=smoothstep(.638,.842,scuff.b)*smoothstep(.489,.731,dust.b);
      float splash=smoothstep(.515,.799,scuff.g)*(1.-smoothstep(.119,.51,paintPt.y))*smoothstep(.346,.656,dust.r);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.214,.151,.102),.343*splash*closeDetail);
      diffuseColor.rgb*=1.+(.16*(scuff.r-.5)+.14*(dust.r-.5)-.16*chips)*closeDetail;
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.349,.342,.33),chips*.384*closeDetail*step(.228,prop.y));`)
   .replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\nmetalnessFactor=prop.y*(1.-.371*splash);')
   .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=clamp(prop.x+closeDetail*(.122*(dust.r-.42)+.211*splash+.194*chips),.186,1.);')
   .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance=diffuseColor.rgb*max(0.,prop.z)*(.058+headlamps*1.44);')
 }
 return material
}
export function vehicles(scene){
 const rows=[],hour={value:0},finishes=paints.map(t=>paint(hour,t))
 let prototypes,pool
 const crest=new Image()

 const plateGeo=new T.PlaneGeometry(.231,.129)
 const sideGeo=new T.PlaneGeometry(.412,.07)
 const canvas=document.createElement('canvas')
 canvas.width=2048;canvas.height=2048
 const ctx=canvas.getContext('2d')
 const map=new T.CanvasTexture(canvas)
 map.colorSpace=T.SRGBColorSpace;map.anisotropy=8
 const plate=new T.MeshStandardMaterial({map,roughness:.484,metalness:.036})
 let insignia,index=0
 const generic=new Map()
 function label(red,id){
  if(!id&&generic.has(red))return generic.get(red)
  const n=index++,a=n%8,b=Math.floor(n/8)
  if(b>=16)throw Error('车号纹理已满')
  ctx.save();ctx.translate(a*256,b*128)
  const color=red?'#913137':'#275468'
  ctx.fillStyle=color;ctx.fillRect(0,0,256,128)
  ctx.fillStyle='#f2f3ec';ctx.fillRect(7,7,242,114)
  ctx.fillStyle=color;ctx.fillRect(12,12,232,34)
  ctx.textBaseline='middle';ctx.textAlign='center'
  ctx.fillStyle='white';ctx.font='bold 24px Microsoft YaHei'
  ctx.fillText(red?'南 湖    ·    小 红':'南 湖    ·    小 青',128,30)
  ctx.fillStyle=color;ctx.font='bold 64px Arial'
  ctx.fillText(id||'ZUEL',128,86)
  ctx.restore()
  const geo=plateGeo.clone(),uv=geo.attributes.uv
  for(let j=0;j<uv.count;j++)uv.setXY(j,(a+.023+uv.getX(j)*.954)/8,1-(b+.95-.9*uv.getY(j))/16)
  if(!id)generic.set(red,geo)
  return geo
 }
 function attach(row){
  const {node,red,id}=row,model=prototypes[+red],frame=finishes[row.lot]
  const add=(o,g,x=0,y=0,z=0,m=frame)=>{
   const a=new T.Mesh(g,m)
   a.position.set(x,y,z)
   a.castShadow=m===frame;a.receiveShadow=true
   o.add(a);return a
  }
  const body=add(node,model.body),bar=add(node,model.bar,0,.82,.428)
  const front=add(bar,model.front,0,-.49,.15),back=add(node,model.back,0,.33,-.565)
  const crank=add(node,model.crank,0,.33,-.051)
  const foot=add(node,model.foot,.093,.306,-.337)
  const plateMesh=add(bar,label(red,id),0,.032,.386,plate)
  plateMesh.name='车号 '+(id||'校内通勤')
  for(const sign of [-1,1]){
   const word=add(body,sideGeo,.0568*sign,.553,.181,insignia)
   word.rotation.set(.708,sign*Math.PI/2,-Math.PI/2*sign,'XYZ')
  }
  row.rig={body,bar,front,back,crank,foot}
  row.staticMode=false
 }
 function create(red=false,id=''){
   const node=new T.Group()
   node.name=id?'单车 '+id:'文南高速通勤车'
   node.userData.footprint='bike'
   const row={node,red,id,lot:batch(red,id||String(rows.length))}
   rows.push(row)
   if(prototypes)attach(row)
   node.userData.motion={spin:0,steer:0,moving:!id}
   return node
 }
 const ready=Promise.all([loadModel('/xiaoqing_campus.glb'),loadModel('/xiaohong_campus.glb'),loadModel('/xiaoqing_campus_far.glb'),
   loadModel('/xiaohong_campus_far.glb'),retryAsset('./zuel.svg', url => { crest.src = url; return crest.decode() })]).then(([green,red,greenFar,redFar])=>{
   const brand=document.createElement('canvas')
   brand.width=768;brand.height=132
   const g=brand.getContext('2d')
   g.drawImage(crest,4,3,760,126)
   g.globalCompositeOperation='source-in'
   g.fillStyle='#132630';g.fillRect(0,0,768,132)
   g.globalCompositeOperation='destination-over'
   g.fillStyle='#fffaf6';g.fillRect(0,0,768,132)
   const paper=new T.CanvasTexture(brand)
   paper.colorSpace=T.SRGBColorSpace;paper.anisotropy=8
   insignia=new T.MeshStandardMaterial({map:paper,roughness:.444})
   prototypes=[parts(green.scene),parts(red.scene)]
   pool=cycleInstances(scene,finishes[0],[parts(greenFar.scene),parts(redFar.scene)])
   for(const r of rows)attach(r)
   map.needsUpdate=true
 })
 const local=new T.Vector3()
 function update(eye,dark){
  if(!pool)return
  pool.begin()
  hour.value=dark
  for(const row of rows){
   const {node,rig,red,id}=row
   if(!rig||!node.visible||!node.parent?.visible)continue
   const m=node.userData.motion
   const near=node.getWorldPosition(local).distanceToSquared(eye)<(id?9.32:11.3)**2||!!(id&&m.moving)
   if(row.staticMode!==!near){
    row.staticMode=!near
    rig.body.visible=rig.bar.visible=rig.back.visible=rig.crank.visible=near
   }
   rig.foot.visible=near&&!m.moving
   if(!near){pool.add(red,node,paints[row.lot]);continue}
   rig.front.rotation.x=rig.back.rotation.x=m.spin
   rig.bar.rotation.y=-m.steer
   rig.crank.rotation.x=red?m.spin*.413:0
  }
  pool.end()
 }
 return {ready,create,update}
}
