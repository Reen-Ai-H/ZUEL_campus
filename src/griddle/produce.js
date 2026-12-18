import * as T from 'three'
import {detailMap} from '../surfaces.js'

export function seed(value){
 let i=value|0
 return ()=>{i=(Math.imul(i,1664525)+1013904223)|0;return (i>>>0)/4294967296}
}
const C=new T.Color(),TAU=Math.PI*2
const cache=new Map()
function surface(shader){
 if(cache.has(shader))return cache.get(shader)
 const gloss={leaf:.453,glaze:.331,shell:.596,bread:.516,red:.328,flour:.556,wet:.229,dark:.487}[shader]||.41
 const m=new T.MeshStandardMaterial({vertexColors:true,roughness:gloss,metalness:.006,side:T.DoubleSide,envMapIntensity:1.35})
 m.name='烤冷面原料 · '+shader
 m.userData.sharedCart=true;m.forceSinglePass=true
 m.onBeforeCompile=s=>{
  s.uniforms.rind={value:detailMap('cook_satin.webp')}
  s.uniforms.seedPore={value:detailMap('runoff_mask.webp')}
  s.vertexShader='varying vec3 dtLocal;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n dtLocal=position;')
  s.fragmentShader='uniform sampler2D rind,seedPore;varying vec3 dtLocal;\n'+s.fragmentShader.replace('#include <color_fragment>',`
    #include <color_fragment>
    vec2 cut=vec2(dtLocal.x+dtLocal.y*.633,dtLocal.z+dtLocal.y*.553);
    vec3 skin=texture2D(rind,cut*14.653).rgb;
    vec3 peel=texture2D(seedPore,cut*29.86).rgb;
    float speck=smoothstep(.743,.88,skin.b)*(.5+.5*peel.r);
    diffuseColor.rgb*=.837+.191*skin.r+.178*peel.b;
    ${shader==='shell'?'diffuseColor.rgb*=1.-.41*speck-.080*peel.b;':''}
    ${shader==='glaze'||shader==='red'?'diffuseColor.rgb*=.656+.513*peel.g+.131*skin.r;':''}
  `).replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\n roughnessFactor*=.796+.284*skin.g+.114*peel.b;')
  .replace('#include <opaque_fragment>',`
    float rim=1.-abs(dot(normalize(vViewPosition),normal));
    outgoingLight+=diffuseColor.rgb*(${shader==='leaf'?'.167':'.064'}*rim*rim+.027);
    #include <opaque_fragment>
  `)
 }
 m.customProgramCacheKey=()=> 'griddle-pan-ingredient-'+shader
 cache.set(shader,m);return m
}
// A small indexed stream for whole handfuls of separate leaves, kernels and
// chopped stems. Vertex colours vary from root to tip. There is no alpha card.
export class Produce {
 p=[];c=[];idx=[]
 push(x,y,z,colour,gain=1){
  C.set(colour);this.p.push(x,y,z);this.c.push(C.r*gain,C.g*gain,C.b*gain)
 }
 patch(nx,ny,fn,loop=false){
  const base=this.p.length/3,stride=nx+1
  for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){
   fn(i/nx,j/ny,i,j)
   if(i&&j){
    const a=base+j*stride+i
    this.idx.push(a-stride-1,a-stride,a-1,a-stride,a,a-1)
   }
  }
 }
 oval(x,y,z,rx,ry,rz,colour,yaw=0,tilt=0,nx=9,ny=5,fuzz=0){
  const ca=Math.cos(yaw),sa=Math.sin(yaw),ct=Math.cos(tilt),st=Math.sin(tilt)
  this.patch(nx,ny,(u,v)=>{
    const a=u*TAU,b=v*Math.PI
    const r=Math.sin(b)*(1+fuzz*(Math.sin(3*a+b*2)*.43+Math.cos(5*a-b)*.42))
    const l=rx*Math.cos(a)*r,h=-Math.cos(b)*ry,q=Math.sin(a)*rz*r
    const w=q*ct+h*st
    this.push(x+ca*l+sa*w,y+h*ct-q*st,z+ca*w-sa*l,colour,.76+.272*v+.056*Math.sin(a+b))
  })
 }
 rod(x,y,z,l,r,a,tilt,colour,tip=r,n=6){
  const ca=Math.cos(a),sa=Math.sin(a),ct=Math.cos(tilt),st=Math.sin(tilt)
  this.patch(n,3,(u,v,i,j)=>{
   const t=u*TAU,d=j===0||j===3?0:j===1?r:tip
   const u0=Math.cos(t)*d,v0=Math.sin(t)*d,w=j<2?0:l
   const b=w*ct-v0*st
   this.push(x+u0*ca+b*sa,y+v0*ct+w*st,z-u0*sa+b*ca,colour,.782+v*.325)
  })
 }
 mesh(shader,name,shared=false){
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(this.p,3))
  g.setAttribute('color',new T.Float32BufferAttribute(this.c,3));g.setIndex(this.idx)
  g.computeVertexNormals();g.computeBoundingSphere()
  g.userData.sharedCart=shared
  const m=new T.Mesh(g,surface(shader))
  m.name=name
  m.receiveShadow=true;m.castShadow=false
  return m
 }
}
export function egg(variant=0){
 const g=new Produce(),r=seed(534+variant*11)
 const tint=[0xd9a16f,0xe5bc93,0xd09563,0xe2b079,0xe4b483,0xdba880][variant%6]
 g.patch(32,20,(u,v)=>{
  const a=u*TAU,b=v*Math.PI,t=-Math.cos(b),radius=.0218*Math.sin(b)*(1-.126*t-.0125*t*t)
  g.push(radius*Math.sin(a),t*.0294,radius*Math.cos(a),tint,.925+.052*t+r()*.032)
 })
 for(let j=0;j<43;j++){
  const a=r()*TAU,t=.04+r()*.91,b=Math.acos(2*t-1),h=-Math.cos(b)
  const rad=.0218*Math.sin(b)*(1-.126*h-.0125*h*h)
  const q=.000135+.000341*r()**2
  g.oval(rad*Math.sin(a),h*.0294,rad*Math.cos(a),q,q*.86,q*.67,j%3?0xb67842:0x955022,a,0,4,3)
 }
 return g.mesh('shell','未磕开的鸡蛋')
}
const coriander=[0x4e8024,0x628b27,0x376421,0x80a335,0x416f1d,0x608c2c,0x7a9f2b]
const onion=[0x75a947,0x8fb756,0x759a37,0xb4c65a,0x9eaf43,0x509348,0x88ae43]
export function cilantro(g,x,y,z,a,size,r,simple=false){
 const l=size*(.48+r()*.23),ink=coriander[Math.floor(r()*coriander.length)]
 const sn=Math.sin(a),cs=Math.cos(a)
 g.rod(x,y,z,l*.783,size*.037,a,.115,0x94ac43,size*.024,5)
 const fork=r()*.25
 for(let i=-1;i<=1;i++){
  const ang=a+.956*i+fork,dx=Math.sin(ang),dz=Math.cos(ang)
  const stem=i?l*.44:l*.702,front=i?l*.773:l*.937
  const f=r()*.31+.34
  const edge=r()*.332
  g.patch(simple?3:6,simple?5:10,(s,t)=>{
   const u=s*2-1
   const w=Math.pow(Math.sin(t*Math.PI),.547)*f*(.584+.416*t)
   const serrate=1+.214*Math.sin(t*16.87+edge)+.166*Math.cos(t*28.57-edge)
   const b=w*u*front*serrate
   const v=t*front
   const fold=l*(.111+.19*t+.064*Math.sin(t*6.1+i)+.097*u*u+.096*u*Math.cos(t*2.39+i))
   g.push(x+sn*stem+dx*v+dz*b,y+fold,z+cs*stem+dz*v-dx*b,ink,.755+.28*t+.13*(1-Math.abs(u)))
  })
  if(!simple)g.rod(x+sn*stem,y+.175*l,z+cs*stem,front*.857,.00018,ang,.145,0x8cac42,.000071,4)
 }
}
export function scallion(g,x,y,z,r,s,simple=false){
 const hue=onion[Math.floor(r()*onion.length)],a=r()*TAU
 const R=(.00205+r()*.00251)*s,minor=R*(.431+r()*.464)
 const len=(.00145+r()**2*.00511)*s,tilt=.12+.283*r()
 const ca=Math.cos(a),sa=Math.sin(a),profile=[[1,0],[1,1],[.665,1],[.68,0],[1,0]]
 g.patch(simple?7:12,4,(u,v,i,j)=>{
  const ang=u*TAU,[rad,h]=profile[j]
  const b=Math.cos(ang)*rad*R,c=Math.sin(ang)*rad*minor
  g.push(x+ca*b+sa*c,y+h*len+tilt*b,z+ca*c-sa*b,j===2||j===3?0xcdd381:hue,j===1?1.182:j===2?.964:.88)
 })
}
// Red onion, with a pigmented outside and pale flesh along the sliced edge.
export function sliver(g,x,y,z,r,size){
 const yaw=r()*TAU,ca=Math.cos(yaw),sa=Math.sin(yaw),width=size*(.22+r()*.28)
 const span=size*(.76+r()*.54),h=.00227+r()*.00196
 g.patch(4,5,(s,t,i,j)=>{
  const u=(s-.5)*span,v=(j===2||j===3?1:0)*width+.004*s*(1-s)
  const shade=j===0||j===4||j===5?0x95365c:j===1?0xcf7c92:0xede0bf
  g.push(x+ca*u+sa*v,y+(j===1||j===2||j===4?h:0)+.001*Math.cos(s*2.4),z+ca*v-sa*u,shade)
 })
}
export function seeds(g,x,y,z,r,qty,radius,tiny=false){
 for(let i=0;i<qty;i++){
  const a=r()*TAU,t=Math.sqrt(r())*radius,px=x+t*Math.cos(a),pz=z+t*Math.sin(a)
  const pr=r(),c=pr<.21?0xefc470:pr<.48?0xba3914:pr<.69?0x80180a:pr<.89?0xd35615:0x4b1309
  const w=(.00057+.00102*r())*(tiny?.8:1)
  g.oval(px,y+.00039*r(),pz,w,.00031+w*.224,w*(.491+.51*r()),c,a*5.82,r()*.34,6,3,.18)
 }
}
let prep
export function prepTins(){
 if(!prep){
  const unit=new T.Group(),a=new Produce(),b=new Produce(),r=seed(934)
  // Rounded fills, not flat green or red rectangles. Keep the rims visible.
  for(let i=0;i<102;i++){
    const x=.477+(r()-.5)*.121,z=-.476+(r()-.5)*.195
    cilantro(a,x,.9855+r()*.0091,z,r()*TAU,.012+r()*.0198,r,true)
    if(i%2===0)a.rod(x,.991,z,.007+r()*.014,.0013,r()*TAU,.442,0x568a31,.00122,5)
  }
  for(let i=0;i<412;i++){
    const x=.658+(r()-.5)*.134,z=-.474+(r()-.5)*.204
    const y=.985+r()*.012
    if(i%4)scallion(a,x,y,z,r,1.21,true)
    else sliver(a,x,y,z,r,.0141)
  }
  for(let i=0;i<131;i++){
   const t=r()*TAU,s=Math.sqrt(r())*.0713
   b.oval(.51+s*Math.cos(t),.9851+r()*.0019,-.193+s*Math.sin(t),.0025+r()*.006,.0007+r()*.001,.0034+r()*.0036,
    [0x96220a,0x9e300d,0x7d200a,0xb33d14][i%4],t,0,7,4,.37)
  }
  seeds(b,.51,.9879,-.193,r,163,.072)
  seeds(b,-.316,1.0122,-.738,r,28,.049)
  seeds(b,.232,1.0122,-.738,r,61,.047)
  unit.add(a.mesh('leaf','香菜、葱圈与紫洋葱',true),b.mesh('glaze','辣椒油和碎籽',true))
  for(let i=0;i<6;i++){
   const o=egg(i)
   o.geometry.userData.sharedCart=true
   o.position.set(-.535+(i%3-1)*.066,.951+.00068*Math.sin(i),-.201+(i<3?-.034:.034))
   o.rotation.z=.203*Math.sin(i*4.48);o.rotation.x=.231*Math.cos(i*2.71)
   unit.add(o)
  }
  prep=unit
 }
 return prep.clone()
}
