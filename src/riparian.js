import * as T from 'three'
import {banks} from './banks.js'
import {Stream,vector as v,generator,tau} from './botany.js'
import {surface} from './surfaces.js'
import {deck} from './survey.ts'

// The long axis of a coping stone is Z. Each side has its own UVs so that
// joints, the bevel and the water stain remain visible at pedestrian height.
function coping(){
 const s=new Stream(),c=new T.Color(0xb5ac9d)
 const profile=[[-.224,-.38],[-.224,-.021],[-.203,0],[.203,0],[.224,-.021],[.224,-.38]]
 for(let i=1;i<profile.length;i++){
   const [x0,y0]=profile[i-1],[x1,y1]=profile[i]
   const direction=v(y0-y1,x1-x0,0).normalize()
   const k=s.p.length/3
   for(const [x,y,u] of [[x0,y0,0],[x1,y1,1]]){
     const offset=x+(x>0?-y:y)
     for(const sign of [-1,1])s.vertex(v(x,y,.5*sign),direction,sign*.511,offset*.83,c,u||i!==1?1:.52)
   }
   s.index.push(k,k+1,k+2,k+2,k+1,k+3)
 }
 for(const sign of [-1,1]){
   const k=s.p.length/3
   for(const [x,y]of profile)s.vertex(v(x,y,.5*sign),v(0,0,sign),x,y,c,.825)
   for(let i=2;i<profile.length;i++)s.index.push(k,k+i-(sign<0?1:0),k+i-(sign<0?0:1))
 }
 return s.finish()
}
function pebble(){
 const g=new T.DodecahedronGeometry(1,0),pos=g.attributes.position,cs=[]
 const pt=v(),c=new T.Color(0x88827a)
 for(let i=0;i<pos.count;i++){
  pt.fromBufferAttribute(pos,i)
  const m=.922+.146*Math.sin(pt.x*4.1+pt.z*2.66-pt.y*5.777)
  pos.setXYZ(i,pt.x*m+pt.y*.121,pt.y*m,pt.z*m)
  cs.push(c.r*m,c.g*m,c.b*m*.934)
 }
 g.setAttribute('color',new T.Float32BufferAttribute(cs,3))
 g.computeVertexNormals()
 return g
}
function granite(){
 const m=new T.MeshStandardMaterial({vertexColors:true,...surface('granite_tile',.43),roughness:.915})
 m.onBeforeCompile=shader=>{
   shader.vertexShader='varying float stain;\n'+shader.vertexShader.replace('#include <uv_vertex>',`#include <uv_vertex>
    vec3 centre=instanceMatrix[3].xyz;
    vec2 shift=fract(centre.xz*vec2(.748,.622));
    vMapUv+=shift;
    vNormalMapUv+=shift;
    vRoughnessMapUv+=shift;
    stain=(instanceMatrix*vec4(position,1.)).y;`)
   shader.fragmentShader='varying float stain;\n'+shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
    float tide=smoothstep(-.09,.024,stain+(diffuseColor.g-.069)*.37);
    diffuseColor.rgb*=mix(vec3(1.71,2.571,2.085),vec3(5.35,5.33,5.49),tide);`).replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
     roughnessFactor*=.47+.53*tide;`)
 }
 return m
}

const radial=(az,r,y)=>v(Math.sin(az)*r,y,Math.cos(az)*r)
function reeds(kind,rng){
 const s=new Stream()
 const tall=kind==='reed',low=kind==='sedge'
 const colours=low?[0x516a38,0x728941,0x84934a,0xbeb264]:[0x456240,0x577443,0x84904a,0x93924d,0xb6a05c]
 const count=low?19:tall?16:25
 for(let j=0;j<count;j++){
   const az=j*2.39996+rng()*.6
   const inside=rng(),base=radial(az,.061+inside*.152,-.127)
   const h=(.571+rng()*.55)*(low?.36:tall?1.44:.877)
   const spread=low?.247+rng()*.21:.07+inside*(tall?.31:.48)
   const width=(.011+rng()*.019)*(tall?1.18:low?.856:1)
   const dry=rng()<.076
   const c=new T.Color(colours[dry?colours.length-1:Math.floor(rng()*(colours.length-1))])
   const normal=radial(az,.684,.743).normalize()
   const segs=low?2:3
   for(let step=0;step<=segs;step++){
     const t=step/segs
     const p=radial(az,spread*t*(t+.188),h*t*(1.12-(.076+inside*(tall?.112:.426))*t*t)).add(base)
     const axis=radial(az+1.57+t*.577,width*(1-t*t*.998),0)
     const k=s.p.length/3
     for(const side of [-1,1])s.vertex(p.clone().addScaledVector(axis,side),normal,side,t,c,(.254+t*1.162)*(side===1?1:.796))
     if(step)s.index.push(k-2,k-1,k,k,k-1,k+1)
   }
 }
 if(tall)for(let i=0;i<3;i++){
   const az=i*2.36,d=.099+rng()*.194,h=1.136+rng()*.425
   const root=radial(az,.027,-.139),head=radial(az,d,h)
   s.tube(root,head,.009,.005,4,0x726836)
   s.tube(head.clone().lerp(root,.127),head.clone().lerp(root,.027),.019,.016,6,0x694023)
 }
 return s.finish()
}

function lotus(rng){
 const s=new Stream()
 for(let i=0;i<10;i++){
   const az=i*2.399
   const centre=radial(az,.387*Math.sqrt(i),i%4?.011+rng()*.026:.199+rng()*.21)
   const r=.193+rng()*.197
   const c=new T.Color([0x567b45,0x3e7546,0x748a41,0x819642][i%4])
   const n=radial(az,.192,1).normalize()
   const k=s.p.length/3
   s.vertex(centre,n,.5,.5,c,.784)
   const turn=az+rng()
   for(let j=0;j<=16;j++){
     const a=turn+j*.377
     const q=.016+.026*Math.sin(3*a)+.014*Math.sin(5*a)+.047*Math.sin(a-turn)
     const edge=radial(a,r*(.912+rng()*.088),q).add(centre)
     s.vertex(edge,n,Math.sin(a)*.5+.5,Math.cos(a)*.5+.5,c,1.013+(j%2)*.182)
     if(j)s.index.push(k,k+j,k+j+1)
   }
   if(centre.y>.12)s.tube(centre.clone().setY(-.145),centre,.006,.005,4,0x688440)
 }
 for(const [x,z,h]of [[.188,.043,.576],[-.457,.438,.43]]){
   const core=v(x,h,z)
   s.tube(v(x,-.127,z+.085),core,.009,.005,5,0x658346)
   s.tube(core,core.clone().add(v(0,.061,0)),.016,.032,7,0xe7ad3d)
   for(let j=0;j<14;j++){
     const az=j*2.399,open=1-j/18
     const normal=radial(az,-1,.83).normalize()
     const k=s.p.length/3
     const base=new T.Color(0xffe5cd),tip=new T.Color(0xd54275)
     for(const [t,w]of [[0,0],[.52,-.041],[.52,.041],[1,0]]){
       const p=radial(az,.019+t*t*.109*open,t*(.13-.073*open)).add(core).add(radial(az+1.57,w,0))
       s.vertex(p,normal,w,t,base.clone().lerp(tip,t*t),1.29)
     }
     s.index.push(k,k+2,k+1,k+1,k+2,k+3)
   }
 }
 return s.finish()
}
function meadow(wind){
 const m=new T.MeshStandardMaterial({side:T.DoubleSide,vertexColors:true,roughness:.88})
 m.onBeforeCompile=shader=>{
   shader.uniforms.flowing=wind
   shader.vertexShader='uniform float flowing;\n'+shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
     vec3 p=(instanceMatrix*vec4(position,1.)).xyz;
     float phase=dot(p.xz,vec2(.53,.292))+flowing*1.69;
     float sway=.057*sin(phase)+.019*sin(phase*2.7+position.y);
     transformed.xz+=vec2(1.,.481)*sway*max(0.,position.y)*max(0.,position.y);`)
   shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_begin>',`#include <normal_fragment_begin>
     normal *= faceDirection;`).replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
     totalEmissiveRadiance+=diffuseColor.rgb*.077;`)
 }
 return m
}

export function lakeGardens(scene){
 const data=banks()
 const garden=new T.Group()
 garden.name='晓南湖、云水湖与南湖 · 亲水花园'
 garden.userData.saplings=data.trees
 garden.userData.solids=data.trees.map(t=>({...t,r:t.s*.189}))
 scene.add(garden)
 const wind={value:0},solid=granite(),green=meadow(wind)
 const rng=generator(861215)
 const sets=[]
 function add(name,geometry,material,points,radius,pose){
   const mesh=new T.InstancedMesh(geometry,material,points.length)
   mesh.name=name
   mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
   mesh.count=0;mesh.visible=false
   mesh.frustumCulled=false;mesh.receiveShadow=true
   garden.add(mesh)
   // Bin positions once. Moving a metre along the shore should not require
   // walking the full shoreline or uploading every matrix again.
   const areas=new Map()
   for(const q of points){
     const i=Math.floor(q.x/48),j=Math.floor(q.z/48)
     const k=i*4096+j
     let area=areas.get(k)
     if(!area)areas.set(k,area={x:i*48+24,z:j*48+24,list:[]})
     area.list.push({x:q.x,z:q.z,mat:pose(q)})
   }
   sets.push({mesh,radius,areas:[...areas.values()]})
 }
 const put=(p,a,y,sx,sy,sz)=>new T.Matrix4().makeRotationY(a).scale(v(sx,sy,sz)).setPosition(p.x,y,p.z)
 add('驳岸 · 花岗岩条石',coping(),solid,data.shore,319,q=>put(q,q.az,q.y+(rng()-.5)*.009,q.wick?.889:1,1,q.length))
 add('水线 · 砾石',pebble(),solid,data.stones,163,q=>put(q,q.az,q.y,q.r*(.78+rng()*.221),q.r*(.432+rng()*.381),q.r*(.897+rng()*.57)))
 for(const kind of ['reed','rush','sedge','lotus']){
  const plant=kind==='lotus'?lotus(rng):reeds(kind,rng)
  add({reed:'香蒲',rush:'灯心草',lotus:'荷花',sedge:'苔草'}[kind],plant,green,data.plants.filter(q=>q.kind===kind),kind==='lotus'?74:kind==='reed'?99:66,
    q=>put(q,tau*rng(),kind==='sedge'?deck(q):-.073,q.scale,q.scale,q.scale))
 }
 const last=v(Infinity,0,0)
 function update(camera,t){
   wind.value=t
   const eye=camera.position
   if(eye.distanceToSquared(last)<.649)return
   last.copy(eye)
   for(const {mesh,radius,areas} of sets){
    let n=0
    const max=radius*radius-eye.y**2
    if(max>0)for(const area of areas){
      if((eye.x-area.x)**2+(eye.z-area.z)**2>(radius+35)**2)continue
      for(const q of area.list){
       if((eye.x-q.x)**2+(eye.z-q.z)**2<max)mesh.setMatrixAt(n++,q.mat)
      }
    }
    mesh.count=n
    mesh.visible=n>0
    if(n){
      mesh.instanceMatrix.clearUpdateRanges()
      mesh.instanceMatrix.addUpdateRange(0,n*16)
      mesh.instanceMatrix.needsUpdate=true
    }
   }
 }
 return {garden,update}
}
