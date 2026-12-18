import * as T from 'three'
import {deck} from './survey.ts'
import {loadModel} from './landmarkAssets.js'

const V=(...p)=>new T.Vector3(...p)
const pivots=[V(0,.357,.119),V(0,.223,.146)]
const faceSet=new Set(['CatFace','CatFaceFuzz','CatLeather','CatMouth','CatIris','CatPupil','CatCatch','CatWhisker','CatPinna','CatEarFur','CatEyelid','CatFold'])
const gaze=new Set(['CatIris','CatPupil','CatCatch','CatEyelid'])
const coat=new Set(['CatTorso','CatFace','CatPinna','CatBrush','CatFold'])
// Convert quantised streams to metre positions exactly once. Geometry remains
// shared between cats. Only lightweight uniform values change per pose.
function prepare(asset,which){
 const root=asset.scene,parts=[]
 root.updateMatrixWorld(true)
 root.traverse(o=>{
  if(!o.isMesh)return
  const key=o.material.name
  const g=o.geometry,source=g.attributes.position,normal=g.attributes.normal
  if(!g.attributes.color)throw Error('毛色缺失 '+key)
  const P=new Float32Array(3*source.count),N=new Float32Array(3*source.count)
  const p=V(),n=V(),basis=new T.Matrix3().getNormalMatrix(o.matrixWorld)
  const head=faceSet.has(key),fuzz=key.endsWith('Fuzz')||key==='CatEarFur'
  for(let i=0;i<source.count;i++){
   p.fromBufferAttribute(source,i).applyMatrix4(o.matrixWorld)
   n.fromBufferAttribute(normal,i).applyNormalMatrix(basis)
   if(head)p.sub(pivots[which])
   if(fuzz){
    // Use the normal of the larger mass on the thin guard hairs.
    if(key==='CatFaceFuzz')n.set(p.x*1.2,p.y*1.13,p.z-.002).normalize()
    else if(key==='CatTorsoFuzz')n.set(1.78*p.x,p.y-(which?.103:.164),p.z-.004).normalize()
    else n.set(0,.69,.46).normalize()
   }
   p.toArray(P,i*3);n.toArray(N,i*3)
  }
  const geo=new T.BufferGeometry()
  geo.setIndex(g.index)
  geo.setAttribute('position',new T.BufferAttribute(P,3))
  geo.setAttribute('normal',new T.BufferAttribute(N,3))
  geo.setAttribute('color',g.attributes.color)
  geo.setAttribute('uv',g.attributes.uv)
  parts.push({key,geo,head,fuzz})
 })
 return parts
}
function finish(key,control,fuzz,which){
 const eye=gaze.has(key),isTail=key.startsWith('CatBrush')
 const ear=key==='CatPinna'||key==='CatEarFur'
 const isCoat=coat.has(key)||fuzz
 const material=new T.MeshStandardMaterial({vertexColors:true,roughness:isCoat?.947:key==='CatCatch'?.072:key==='CatPupil'?.092:eye?.236:.635,
  metalness:0,side:T.DoubleSide})
 material.name=key
 material.forceSinglePass=true
 material.shadowSide=T.DoubleSide
 if(key==='CatCatch'){material.emissive.setHex(0xdce9f0);material.emissiveIntensity=.69}
 material.envMapIntensity=eye?1.603:isCoat?.732:1
 if(key==='CatWhisker')material.color.setScalar(1.37)
 if(key==='CatIris')material.color.setScalar(.827)
 const body=key.startsWith('CatTorso')
 const vtx=`
   uniform float catLid,catIris,catFlick,catTail,catBreath;
   varying vec3 animalCoord;
 `
 let motion=''
 if(key==='CatFold'||key==='CatEyelid'||key==='CatPupil'){
  motion+=`
    float cx=abs(position.x)-.0313;
    float q=clamp(cx/.0164,-1.,1.);
    float d=max(.00001,1.-q*q);
    float mid=.00645+.00321*q;
    float h=.0106*pow(d,.671);
    float closing=.00161*(1.-catLid)*d-.00246*d*d*(1.-catLid);
    float closed=1.-catLid;
   `
  if(key==='CatFold')motion+=`
    float t=abs(uv.x)-1.;
    float edge=sign(uv.x)*mix(catLid,1.552,t);
    transformed.y=mid+edge*h-closing*(1.-t);
    transformed.z=.0588-.00497*q+.0088*d*(1.-edge*edge*.731)+.002021-.0009*t;
    transformed.z-=.00435*closed*d*(.66+.34*t);
    transformed.y-=sign(uv.x)*closed*.00064*(1.-t);
    transformed.x+=sign(position.x)*.0021*q*closed;
   `
  if(key==='CatEyelid')motion+=`
    float axis=sign(position.y-mid);
    float strength=1.-smoothstep(.983,1.18,abs(cx/.0164));
    float delta=(1.-catLid)*strength;
    transformed.y-=axis*h*delta+closing;
    transformed.z+=.0088*d*.731*(1.-catLid*catLid);
    transformed.z-=.00411*closed*d;
    transformed.y-=.0013*axis*delta;
    transformed.y=mix(transformed.y,mid-closing+.42*(position.y-mid-axis*h),closed*strength);
   `
  if(key==='CatPupil')motion+=`
    transformed.x=sign(position.x)*(.0313+cx*catIris);
    float k=clamp(q*catIris,-1.,1.);
    float level=clamp((position.y-mid)/max(h,.00001),-1.,1.);
    transformed.z=.0588-.00497*k+.0088*(1.-k*k)*(1.-level*level*.731)+.000477;
   `
 }
 if(key==='CatIris'||key==='CatCatch'||key==='CatPupil')motion+=`
   transformed.z-=.00552*pow(1.-catLid,1.3);
  `
 if(key==='CatFace'||key==='CatFaceFuzz')motion+=`
    // The soft tissue surrounding the orbit closes with the lid. Keep the
    // outer cheek fixed and taper the deformation toward the bridge.
    float q=(abs(position.x)-.0313)/.0164;
    float d=max(.00001,1.-q*q);
    float mid=.00645+.00321*q;
    float dy=position.y-mid;
    float a=length(vec2(q*.733,dy/.0148));
    float weight=(1.-smoothstep(.89,1.78,a))*smoothstep(.022,.049,position.z)*(1.-catLid);
    float arc=(.00246*d*d-.00161*d)*weight;
    transformed.y+=arc-dy*weight*.762;
    float rim=.0588-.00497*q+.00768*d-.0045*(a-.59);
    transformed.z+=max(0.,rim-position.z)*weight;
  `
 if(isTail)motion+=`
   float along=smoothstep(-.151,.102,position.z);
   transformed.x+=${which?-1:1}.*.028*catTail*along;
   transformed.y+=.036*abs(catTail)*along*along;
   transformed.z+=.013*catTail*along;
 `
 if(ear)motion+=`
   float weight=smoothstep(.035,.112,position.y);
   transformed.z+=catFlick*.019*weight;
   transformed.x+=sign(position.x)*catFlick*.011*weight;
   transformed.y-=abs(catFlick)*.008*weight;
 `
 if(body)motion+=`
   float chest=smoothstep(.046,.169,position.y);
   transformed.x*=1.+catBreath*.015*chest;
   transformed.z+=catBreath*.00294*chest;
   transformed.y+=catBreath*.0015*chest;
 `
 material.onBeforeCompile=s=>{
  Object.assign(s.uniforms,control)
  s.vertexShader=vtx+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n animalCoord=position;\n'+motion)
  s.fragmentShader='varying vec3 animalCoord;\n'+s.fragmentShader
  if(fuzz)s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>\nnormal*=faceDirection;')
  if(key==='CatFold'){
   s.vertexShader=s.vertexShader.replace('#include <beginnormal_vertex>',`
     #include <beginnormal_vertex>
     objectNormal=normalize(vec3(position.x*15.3,(position.y-.006)*19.,1.12));
    `)
   s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_begin>',
    '#include <normal_fragment_begin>\nnormal*=faceDirection;')
  }
  if(isCoat)s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>',`
    #include <color_fragment>
    vec3 q=animalCoord;
    float stripe=sin(q.x*5647.+q.y*9493.+sin(q.z*2687.+q.y*1177.)*2.21+sin(q.y*7338.));
    float fade=1.-smoothstep(.00034,.0015,fwidth(q.x)+fwidth(q.y));
    diffuseColor.rgb*=1.+.124*stripe*fade;
   `).replace('#include <opaque_fragment>',`
    float nv=clamp(dot(normalize(vViewPosition),normal),0.,1.);
    outgoingLight+=diffuseColor.rgb*(.02+.114*pow(1.-nv,3.));
    #include <opaque_fragment>
   `)
 }
 material.customProgramCacheKey=()=> 'campus-short-hair-v4-'+which+key
 return material
}
export function campusCats(){
 const residents=[]
 const ready=Promise.all([loadModel('/ginger_sit.glb'),loadModel('/tabby_rest.glb')]).then(raw=>{
  const templates=raw.map(prepare)
  residents.forEach(r=>r.bind(templates[r.which]))
 })
 function cat(parent,x,z,yaw,patch){
  const which=patch?0:1
  const node=new T.Group(),head=new T.Group(),fine=new T.Group(),faces=new T.Group()
  node.position.set(x,0,z)
  node.rotation.y=yaw
  node.name=patch?'小橘 · 橘白短毛':'小灰 · 白袜狸花'
  Object.assign(node.userData,{cat:true,fur:patch?'小橘':'小灰',footprint:'cat',resting:!!which})
  parent.add(node);node.add(head,fine);head.add(faces)
  head.position.copy(pivots[which])
  node.scale.setScalar(patch?1.107:1.138)
  const spot=node.getWorldPosition(V()),ground=deck(spot)
  node.position.y+=ground-spot.y+.001
  const control={catLid:{value:1},catIris:{value:1},catFlick:{value:0},catTail:{value:0},catBreath:{value:0}}
  const bind=parts=>{
   for(const {key,geo,head:front,fuzz}of parts){
    const obj=new T.Mesh(geo,finish(key,control,fuzz,which))
    obj.castShadow=coat.has(key)&&key!=='CatFold';obj.receiveShadow=true
    obj.name=key
    const detail=fuzz||key==='CatWhisker'
    ;(front?(detail?faces:head):(detail?fine:node)).add(obj)
   }
  }
  residents.push({which,bind})
  const eye=V()
  let previous=0
  function update(t,cam,darkness){
   const d=cam.distanceToSquared(spot)
   node.visible=d<34*34
   if(!node.visible)return
   faces.visible=fine.visible=d<7.7**2
   const time=t+which*2.311+x*.438
   const pet=T.MathUtils.clamp(((node.userData.petUntil||0)-performance.now())/1800,0,1)
   const stroke=Math.sin(Math.PI*pet)
   const aware=1-T.MathUtils.smoothstep(Math.sqrt(d),1.4,3.947)
   const dt=Math.max(0,Math.min(.06,t-previous));previous=t
   node.worldToLocal(eye.copy(cam)).sub(head.position)
   const track=Math.atan2(eye.x,eye.z)
   const look=aware*(1-T.MathUtils.smoothstep(Math.abs(track),1.23,2.53))
   const pitch=Math.atan2(eye.y,Math.max(.06,Math.hypot(eye.x,eye.z)))
   const swivel=.19*Math.sin(time*.697)+.082*Math.sin(time*1.75+.516)
   head.rotation.order='YXZ'
   const follow=(a,b)=>T.MathUtils.damp(a,b,8.08,dt||.016)
   head.rotation.y=follow(head.rotation.y,T.MathUtils.lerp(swivel,T.MathUtils.clamp(track,-.677,.677),look*.926))
   head.rotation.x=follow(head.rotation.x,-(.064+.024*Math.sin(time*1.33)+Math.min(.41,Math.max(-.12,pitch))*.759*look+.149*stroke))
   head.rotation.z=follow(head.rotation.z,.029*Math.sin(time*1.473)+stroke*.127)
   const blink=(time+5.461)%(which?5.38:4.793)
   const lids=1.-.996*Math.exp(-(((blink-.54)/.102)**2))
   control.catLid.value=Math.max(.002,(which?.839:.881)*(1.-.993*stroke)*lids)
   control.catIris.value=1.039+darkness*.94+.179*look
   control.catFlick.value=Math.sin(time*18.37)*(.041+.84*Math.exp(-(((time%5.491)-1.78)**2)*17))+.46*stroke
   control.catBreath.value=Math.sin(time*2.898)
   control.catTail.value=.43*Math.sin(2.198*time)+.14*Math.sin(time*4.82)+.401*stroke
  }
  return update
 }
 return {cat,ready}
}
