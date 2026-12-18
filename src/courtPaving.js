import * as T from 'three'
import {generator} from './botany.js'
import {surface,detailMap} from './surfaces.js'
import {squareLighting} from './courtLight.js'
import plan from './wentaiGround.json' with {type:'json'}

// A low-frequency, non-repeating site survey in three channels.
// R = paint, G = wheel and runoff marks, B = embedded edge dirt.
// These marks share the stone's projection, normals and self-shadowing.
function courtMask(){
 const canvas=document.createElement('canvas')
 const width=canvas.width=3136,height=canvas.height=2258
 const ctx=canvas.getContext('2d')
 ctx.fillStyle='black';ctx.fillRect(0,0,width,height)
 ctx.setTransform(width/62.5,0,0,-height/45,68.5*width/62.5,-25*height/45)
 const random=generator(439189)
 const line=(points,ink,w)=>{
   ctx.strokeStyle=ink;ctx.lineWidth=w;ctx.beginPath()
   points.forEach(([x,y],j)=>j?ctx.lineTo(x,y):ctx.moveTo(x,y))
   ctx.stroke()
 }
 const blur=(x,y,a,b,t,kind,value)=>{
  ctx.save();ctx.translate(x,y);ctx.rotate(t);ctx.scale(a,b)
  const g=ctx.createRadialGradient(0,0,.008,0,0,1)
  const tint=kind===1?'0,255,0':'0,0,255'
  for(const [r,weight] of [[0,1],[.24,.842],[.65,.29],[1,0]])g.addColorStop(r,'rgba('+tint+','+value*weight+')')
  ctx.fillStyle=g;ctx.fillRect(-1,-1,2,2);ctx.restore()
 }
 ctx.globalCompositeOperation='lighter'
 for(const [e,n,count,pitch,d] of plan.racks){
   const w=count*pitch
   for(const s of [-1,1])line([[e,n+s*d/2],[e+w,n+s*d/2]],'#d60000',.076)
   for(let i=0;i<=count;i++){
    line([[e+i*pitch,n-d/2-.035],[e+i*pitch,n+d/2+.035]],i===0||i===count?'#e20000':'#ab0000',.047)
    if(i<count){
     const x=e+(.5+i)*pitch
     blur(x,n,.501+random()*.247,1.224,.113,2,.53)
     for(let j=0;j<7;j++){
       const X=x+(random()-.5)*.468,Y=n+(random()-.5)*1.656
       blur(X,Y,.036+.084*random(),.223+.31*random(),random()*.45-.264,1,.221)
     }
    }
   }
 }
 // Eight shelter slots. Paint lies on the actual stone, below tyres and paws.
 for(let j=-4;j<=4;j++){
  if(!j)continue
  const n=-54+j*.89+Math.sign(j)*.35
  for(const s of [-1,1]){
   line([[-25.93,n+.409*s],[-24.063,n+.409*s]],'#c30000',.046)
   line([[-25+.934*s,n-.409],[-25+.934*s,n+.409]],'#da0000',.062)
  }
  blur(-24.937,n,1.473,.492,.03,2,.328)
  for(const s of [-1,1])blur(-25+s*.562,n+.017,.429,.107,.046,1,.476)
 }
 for(const x of [-4.22,0,4.22])blur(-26.066,x-54,.612,.555,.08,2,.913)
 for(const [e,n,scale]of [...plan.trees,...plan.verges]){
   blur(e,n,2.348*scale+.55,2.591*scale+.45,.04,2,.752)
   for(let j=0;j<22;j++){
    const t=random()*6.28
    blur(e+1.11*Math.cos(t),n+1.07*Math.sin(t),.27+random()*.42,.24*random()+.11,random()*6.28,2,.243)
   }
 }
 for(const [e,n] of plan.bollards)blur(e,n,.857,.931,.35,2,.895)
 for(const [e,n] of plan.covers)blur(e,n,.662,.764,.173,2,.659)
 // Worn crescent arcs cut across the more frequently used entrances.
 for(let i=0;i<133;i++){
  const x=-59+random()*37,y=-61+random()*33
  const angle=random()*6.283,dir=random()>.5?1:-1
  const rad=1.5+random()*6.5
  for(let j=0;j<5;j++){
   const s=angle+dir*(random()-.5)*.093
   ctx.beginPath();ctx.strokeStyle='rgba(0,255,0,'+(.015+random()*.041)+')'
   ctx.lineWidth=.021+random()*.069
   ctx.arc(x,y,rad+random()*.075,s,s+random()*.79+.18);ctx.stroke()
  }
 }
 for(let i=0;i<389;i++){
   const x=-67+random()*58,y=-66+random()*37
   blur(x,y,.13+random()**2*1.13,.12+random()**2*1.89,random()*3.14,i%3===0?1:2,.048+random()**2*.232)
 }
 for(let i=0;i<16;i++){
  const e=-65+random()*42,n=-62+random()*31
  const p=[[e,n]],angle=random()*6.28
  let x=e,y=n
  for(let j=0;j<5+random()*11;j++){
   const a=angle+random()*1.98-.99
   x+=Math.sin(a)*.13;y+=Math.cos(a)*.13;p.push([x,y])
  }
  line(p,'#00008b',.017)
 }
 // Dust trapped under the stone skirting and the stair risers.
 for(const s of [-1,1]){
   const n=-44.46+s*12.1
   blur(-67.295-.033*(n+44.46),n,.672,10.1,-.033,2,.912)
   blur(-64.894,-44.46+s*5.201,.821,2.484,-.033,2,.751)
 }
 blur(-63.39,-44.46,.744,5.424,-.033,2,.492)
 blur(-24.9,-54,2.493,6.1,.014,2,.302)
 const map=new T.CanvasTexture(canvas)
 map.name='文泰广场 / 车位标线与接地痕迹'
 map.anisotropy=6
 return map
}
export function courtPaving(){
 const maps=surface('court600',.822)
 const pavement=new T.MeshStandardMaterial({...maps,roughness:.962,color:0xc3bfb4})
 const mask=courtMask(),noise=detailMap('runoff_mask.webp')
 pavement.name='文泰楼 · 600mm 火烧面花岗石'
 pavement.onBeforeCompile=shader=>{
   Object.assign(shader.uniforms,{wearMask:{value:mask},runoff:{value:noise}})
   shader.fragmentShader='uniform sampler2D wearMask,runoff;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
     #include <map_fragment>
     vec2 en=vMapUv*4.8+vec2(-5.5,69.);
     vec2 siteUV=(en+vec2(68.5,70.))/vec2(62.5,45.);
     vec3 weathering=texture2D(wearMask,siteUV).rgb;
     vec3 marks=texture2D(runoff,en*.125).rgb;
     vec3 grit=texture2D(runoff,en*.713).rgb;
     float sanding=smoothstep(.149,.478,grit.b*.74+grit.r*.26);
     float ink=weathering.r*(.57+.41*sanding)*(.78+.31*marks.r);
     float old=clamp(weathering.g*.79+weathering.b*.61+max(0.,marks.r-.528)*.155,0.,.778);
     vec2 cell=floor(vMapUv*8.);
     float stone=fract(52.982*fract(dot(cell,vec2(.06711,.005838))));
     float band=smoothstep(.447,.497,abs(fract((en.y+.211)/7.81)-.5))*.136;
     diffuseColor.rgb*=.893+stone*.115+marks.r*.098-band;
     diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*1.211+vec3(.349,.327,.297),ink);
     diffuseColor.rgb*=1.-vec3(.922,.991,1.051)*old;
     diffuseColor.rgb*=1.-vec3(.016,.012,.009)*grit.r;
   `).replace('#include <roughnessmap_fragment>',`
     #include <roughnessmap_fragment>
     roughnessFactor=clamp(roughnessFactor-.236*weathering.g-.124*ink+.042*marks.r,.37,1.);
   `)
   squareLighting(shader)
 }
 pavement.customProgramCacheKey=()=> 'wentai-paving-v3'
 return pavement
}
