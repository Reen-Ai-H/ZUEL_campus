import * as T from 'three'
import {detailMap, surface} from '../surfaces.js'
import {eastAt} from '../survey.ts'

// Transitions between the surveyed road and the original playable market.
// Within the stalls the metres are the same as in layout.ts and the art masks.
function section(x) {
 const w=T.MathUtils.smoothstep(Math.abs(x),22.42,34.12)
 const edge=T.MathUtils.smoothstep(Math.abs(x),27.78,38.12)
 const mid=(eastAt(x+69)+5.5)*w
 return [mid,5.531-.981*edge,8.08-.721*edge]
}
function ribbon(side,material){
 const pos=[],uv=[],attr=[],index=[]
 for(let i=0;i<=240;i++){
  const x=-59.5+i*.5
  const [mid,half,edge]=section(x)
  for(const t of [-1,1]){
   const z=mid+(side?side*(t<0?half:edge):half*t)
   const s=side?2.88:3.247
   const h=T.MathUtils.smoothstep(Math.abs(x),31,43)
   pos.push(x,(side?.0031:.0007)-(side?.011:.005)*h,z)
   uv.push(x/s,-z/s)
   attr.push(x,z,z-mid,half)
  }
  if(i){
   const a=i*2
   if(side<0)index.push(a-2,a,a-1,a-1,a,a+1)
   else index.push(a-2,a-1,a,a-1,a+1,a)
  }
 }
 const mesh=new T.BufferGeometry()
 mesh.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 mesh.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 mesh.setAttribute('chainage',new T.Float32BufferAttribute(attr,4))
 mesh.setIndex(index);mesh.computeVertexNormals()
 const o=new T.Mesh(mesh,material)
 o.renderOrder=-151;o.receiveShadow=true
 o.name=side?'西苑 · 门店前地砖':'西苑 · 道路施工缝、油滴与破损白线'
 return o
}

function wear(pave){
 const m=new T.MeshStandardMaterial({
  ...surface(pave?'xy_floor':'xy_asphalt',pave?.528:.823),
  color:pave?0xaeaba4:0xaba7a5,roughness:pave?.972:1.047,metalness:.021
 })
 const marks=detailMap('xy_roadwork.webp'),macro=detailMap('runoff_mask.webp')
 m.onBeforeCompile=s=>{
  Object.assign(s.uniforms,{roadMask:{value:marks},scrubLayer:{value:macro}})
  s.vertexShader='attribute vec4 chainage;varying vec4 crossSection;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ncrossSection=chainage;')
  s.fragmentShader='varying vec4 crossSection;uniform sampler2D roadMask,scrubLayer;\n'+s.fragmentShader.replace('#include <map_fragment>',`
    #include <map_fragment>
    vec2 p=crossSection.xy;
    vec3 cracks=texture2D(roadMask,vec2(p.x/64.,-crossSection.z/16.)+.5).rgb;
    vec3 dirt=texture2D(scrubLayer,p*.122+vec2(.253,.347)).rgb;
    vec3 grain=texture2D(scrubLayer,p*.729+vec2(.313,.713)).rgb;
    float intensity=1.-smoothstep(29.5,31.92,abs(p.x));
    float water=cracks.b*intensity;
    float foot=abs(crossSection.z)-crossSection.w;
    float speck=smoothstep(.53,.83,dirt.g*.73+.27*grain.g);
    float tone=1.+(dirt.r-.51)*.172+(grain.b-.5)*.098;
    ${pave?`
     float edge=1.-smoothstep(0.,.19+.478*dirt.r,foot);
     float old=smoothstep(1.395,2.334,foot+.41*grain.r);
     float wetline=.3+old*.432+.241*edge;
     tone-=wetline*speck*.317+.136*edge+old*(.269+.147*grain.b);
     diffuseColor.rgb*=tone*vec3(1.034,.989,.955);
     diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.069,.078,.043),.337*speck*old);
    `:`
     float paint=clamp((cracks.g-.038)*1.021,0.,1.)*intensity;
     float edge=smoothstep(-.319,-.029,foot);
     float wear=clamp(.998+1.629*(cracks.r-.559),.146,1.21);
     diffuseColor.rgb*=tone*mix(1.,wear,intensity)*(1.-.391*water-.146*edge);
     float aggregate=clamp(dot(diffuseColor.rgb,vec3(2.37,3.49,1.41)),.21,1.37);
     diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.594,.548,.472)*(.687+.297*aggregate),paint);
     diffuseColor.rgb*=1.-.226*speck*edge;
    `}
  `).replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=clamp(roughnessFactor-.417*water+.067*dirt.b,.241,.968);')
 }
 m.customProgramCacheKey=()=>pave?'xy-road-edge-1':'xy-asphalt-wear-2'
 return m
}
export function paving(group){
 const verge=wear(true)
 group.add(ribbon(0,wear(false)),ribbon(-1,verge),ribbon(1,verge))
}
