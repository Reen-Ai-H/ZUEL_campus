import * as T from 'three'
import {at,eastAt,layers} from '../survey.ts'
import {detailMap} from '../surfaces.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

function print(title,number){
 const canvas=document.createElement('canvas')
 canvas.width=3072;canvas.height=300
 const ctx=canvas.getContext('2d')
 const dye=ctx.createLinearGradient(0,0,0,300)
 dye.addColorStop(0,'#7b251d');dye.addColorStop(.026,'#ad3023')
 dye.addColorStop(.16,'#be3023');dye.addColorStop(.61,'#b32821')
 dye.addColorStop(.972,'#ad281c');dye.addColorStop(1,'#85281d')
 ctx.fillStyle=dye;ctx.fillRect(0,0,3072,300)
 ctx.lineWidth=1.6
 for(const y of [9,13,286,290]){
  ctx.strokeStyle=y%2?'#721713':'#da7154'
  ctx.setLineDash([6,3])
  ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(3072,y);ctx.stroke()
 }
 ctx.save()
 ctx.font='bold 176px "SimHei","Microsoft YaHei",sans-serif'
 ctx.fillStyle=number?'#ead7ab':'#f1dfbf'
 ctx.textAlign='center';ctx.textBaseline='middle'
 const words=Array.from(title),width=number?227:202
 for(const [i,t] of words.entries())ctx.fillText(t,1536+(i-(words.length-1)*.5)*width,160)
 ctx.restore()
 for(const x of [15,3057]){
  ctx.fillStyle='rgba(65,13,10,.17)';ctx.fillRect(x-14,0,28,300)
  for(const y of [24,276]){
   ctx.fillStyle='#e9bd83';ctx.beginPath();ctx.arc(x,y,10,0,Math.PI*2);ctx.fill()
   ctx.fillStyle='#371f19';ctx.beginPath();ctx.arc(x,y,6,0,Math.PI*2);ctx.fill()
  }
 }
 const tex=new T.CanvasTexture(canvas)
 tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=8
 return tex
}
// A tensioned pair of hems and a looser belly. Update the real cloth vertices,
// so the cast shadow sees precisely the same folds as either side of the print.
export function streetBanners(parent){
 const group=new T.Group()
 group.name='西苑 · 街道横幅'
 parent.add(group)
 const list=[],tethers=[]
 const tau=Math.PI*2
 function rope(pts,r){
  const curve=new T.CatmullRomCurve3(pts)
  tethers.push(new T.TubeGeometry(curve,Math.max(4,pts.length*2),r,6,false))
 }
 for(const [number,item]of layers.banners.entries()){
  const origin=at(eastAt(item.y),item.y)
  const y0=item.z,half=4.493,hh=.382
  const title=number?'政苑社区　欢迎新同学':'文明经营　共同守护西苑烟火气'
  const tex=print(title,number),fabric=detailMap('xy_twill_normal.webp')
  const m=new T.MeshStandardMaterial({map:tex,roughness:.894,metalness:0,normalMap:fabric,
   normalScale:new T.Vector2(.311,.311),side:T.DoubleSide})
  m.name='西苑 · 褪色条幅与经纬纱'
  m.onBeforeCompile=s=>{
   s.uniforms.inkWear={value:detailMap('runoff_mask.webp')}
   s.fragmentShader='uniform sampler2D inkWear;\n'+s.fragmentShader.replace('#include <map_fragment>',`
    vec2 clothUv=vec2(gl_FrontFacing?vMapUv.x:1.-vMapUv.x,vMapUv.y);
    vec3 ink=texture2D(map,clothUv).rgb;
    vec3 faded=texture2D(inkWear,clothUv*vec2(5.7,.73)).rgb;
    float crease=sin(clothUv.x*232.53+clothUv.y*1.766);
    float seam=1.-smoothstep(.009,.137,min(clothUv.x,1.-clothUv.x)*11.);
    float stain=smoothstep(.445,.94,faded.z)*(.091+.26*seam);
    diffuseColor.rgb=ink*(.981+.14*faded.r-.14*faded.g-.069*crease-stain);
   `).replace('#include <opaque_fragment>',`
    // Transmission from the same evening sky and illuminated storefronts.
    outgoingLight+=diffuseColor.rgb*.047;
    #include <opaque_fragment>
   `)
  }
  m.customProgramCacheKey=()=> 'xiyuan-woven-banner-1'
  const geo=new T.PlaneGeometry(2*half,2*hh,132,13)
  const pos=geo.attributes.position,uv=geo.attributes.uv
  const local=[]
  for(let k=0;k<pos.count;k++){
   const u=uv.getX(k),v=uv.getY(k)
   const edge=4*u*(1-u),a=Math.sin(Math.PI*v)
   const buckle=.031*Math.sin(tau*(11*u+.111*v))+.011*Math.cos(tau*(28.5*u-.173*v))
   const baseX=(u-.5)*.147+(.016+.036*v)*Math.sin(47*u+.51*v)+buckle
   const baseY=y0+(v-.5)*2*hh-edge*(.266+.055*(1-v))+.072*(u-.5)+.015*Math.sin(27.37*u)
   const z=(.5-u)*2*half
   local.push([baseX,baseY,z,a,edge,u,v])
  }
  const mesh=new T.Mesh(geo,m)
  mesh.name='双边车线 · '+title
  mesh.position.set(origin.x,0,origin.z)
  mesh.castShadow=mesh.receiveShadow=true
  group.add(mesh)
  const point=new T.Vector3()
  function flutter(t){
   for(const [k,[x,y,z,belly,edge,u,v]]of local.entries()){
    const wave=.047*Math.sin(u*15.4-t*2.03+v*.52)+.019*Math.sin(u*34.+v*1.715-t*3.51)
    const push=edge*wave*(1.233-v*.517)
    pos.setXYZ(k,x+.061*belly+push,y+push*.21,z+push*.202)
   }
   geo.computeVertexNormals()
   pos.needsUpdate=true
  }
  flutter(0)
  for(const s of [-1,1]){
   const xAnchor=number?origin.x-.234:1.061
   const zAnchor=number?origin.z+s*6.42:7.989*s
   const pin=new T.Vector3(xAnchor,y0+.414+s*.063,zAnchor)
   for(const side of [0,1]){
    const k=(side?0:13)*133+(s<0?132:0)
    const a=point.fromBufferAttribute(pos,k).clone().add(mesh.position)
    a.y+=side?-.042:.042
    const mid=a.clone().lerp(pin,.56)
    mid.y-=side?.057:.107;mid.x+=.029
    rope([a,mid,pin],side?.0089:.0074)
    const c=a.clone()
    rope([a,c.clone().add(new T.Vector3(.016,.032,.021*s)),c.clone().add(new T.Vector3(-.033,.008,.046*s)),
     c.clone().add(new T.Vector3(-.016,-.073,.054*s)),c.clone().add(new T.Vector3(.011,-.166,.041*s))],.0074)
   }
   tethers.push(new T.BoxGeometry(.112,.194,.149).translate(pin.x,pin.y,pin.z))
   const ring=new T.TorusGeometry(.042,.0071,7,19)
   ring.rotateY(Math.PI/2)
   tethers.push(ring.translate(pin.x,pin.y,pin.z-.082*s))
  }
  list.push({mesh,flutter})
 }
 const cable=new T.Mesh(mergeGeometries(tethers),new T.MeshStandardMaterial({color:0x66574a,roughness:.67,metalness:.24}))
 cable.name='条幅端绳、索扣与二层墙体锚板'
 cable.castShadow=cable.receiveShadow=true;group.add(cable)
 tethers.forEach(g=>g.dispose())
 let last=-100
 return {group,step(t,eye){
  if(!group.visible||Math.abs(t-last)<.041)return
  last=t
  for(const [i,{mesh,flutter}] of list.entries()){
   if(Math.abs(mesh.position.x-eye.x)<47&&Math.abs(mesh.position.z-eye.z)<42)flutter(t+i*7)
  }
 }}
}
