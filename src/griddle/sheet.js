import * as T from 'three'
import {Produce,scallion,sliver,seeds,cilantro,seed} from './produce.js'
import {heatState,foodMaterial} from './heat.js'

const tau=Math.PI*2, sin=Math.sin, cos=Math.cos,rad=.115
const pitch=rad*2/65
const centre=i=>(i-2)*.046
const clamp=T.MathUtils.clamp
const storage=new Map()
function chip(g,mask=[]){
 const p=g.attributes.position
 if(!mask.length)mask=new Float32Array(p.count*2)
 const uv=new Float32Array(p.count*2)
 for(let i=0;i<p.count;i++){
  uv[i*2]=p.getX(i)/.23+.5
  uv[i*2+1]=p.getZ(i)/.17+.5
 }
 g.setAttribute('foaming',new T.Float32BufferAttribute(mask,2))
 g.setAttribute('uv',new T.BufferAttribute(uv,2))
 if(!g.attributes.normal)g.computeVertexNormals()
 return g
}
function sheet(){
 const pts=[],idx=[],course=[]
 const nx=13*5,nz=42
 const stride=(nz+1)*(nx+1)
 for(let k=0;k<5;k++){
  const b=pts.length/3
  for(const side of [-1,1]){
   for(let j=0;j<=nz;j++){
    const t=j/nz
    for(let i=0;i<=nx;i++){
     const u=i+nx*k
     const strand=u/5,id=Math.floor(strand),v=strand-id
     const rib=.5-.5*cos(v*tau)
     // Individually pressed noodles. Edges are slightly wavy from drying.
     const rough=.00031*sin(strand*4.763+t*15.7)+.000095*sin(t*43.38+strand*.416)
     const rawX=-rad+strand*pitch
     const x=rawX+rough*Math.pow(sin(Math.PI*strand/13),2)
     const edge=.0012*sin(strand*2.233)+.00069*sin(strand*4.773)+.00032*cos(strand*.531)
     const z=(t-.5)*.17+edge*(.56+.44*cos(t*tau))
     const fringe=Math.pow(Math.abs(t-.5)*2,12)*(.62+.392*sin(1.326*strand))+.71*Math.pow(Math.abs(rawX/rad),21)
     const curl=-.0022*fringe*(.83+.216*sin(strand*2.7+t*3.2))
     const ripple=.000226*sin(t*19.+strand*.852)+.00018*cos(t*21.364-strand*.389)+.00019*sin(t*14.36+strand*.193)
     const thick=.00121+.00072*rib+.00017*cos(id*9.164+t*23.)*rib
     pts.push(x,curl+ripple+side*thick,z);course.push(k)
     if(i&&j){
      const v=pts.length/3-1
      if(side>0)idx.push(v-nx-2,v-1,v-nx-1,v-1,v,v-nx-1)
      else idx.push(v-nx-2,v-nx-1,v-1,v-nx-1,v,v-1)
     }
    }
   }
  }
  // Connect the two skins continuously around each cut. No hidden hollow core.
  function connect(a,c){idx.push(a,c,c+stride,a,c+stride,a+stride)}
  for(let i=0;i<nx;i++){
   connect(b+i+1,b+i)
   const t=b+nz*(nx+1)+i
   connect(t,t+1)
  }
  for(let j=0;j<nz;j++){
   const a=b+j*(nx+1)
   connect(a,a+nx+1);connect(a+nx*2+1,a+nx)
  }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pts,3))
 g.setAttribute('course',new T.Float32BufferAttribute(course,1))
 g.setIndex(idx);return chip(g)
}
function coating(yolk){
 const p=[],f=[],mask=[],nx=yolk?76:194,ny=yolk?16:46
 for(let j=0;j<=ny;j++){
  const r=(j+.0001)/(ny+.0001)
  for(let i=0;i<=nx;i++){
   const a=i/nx*tau
   const noise=.043*sin(7*a)+.024*sin(13*a+.989)+.029*cos(4*a+1.561)+.021*sin(18*a+.405)+.017*sin(31*a)+.015*cos(a*42.316)
   const dr=r*(1+noise*(yolk?.24:.834)*r)
   const sq=(x,n)=>Math.sign(x)*Math.pow(Math.abs(x),n)
   if(yolk){
    const h=.0163*Math.pow(Math.max(0,1-r**2.31),.63)
    // Split using the cooked footprint. Cutting a small raw yolk, then
    // spreading it in the shader, left skin attached across two cut lines.
    const tx=.01926*dr*cos(a),tz=.01889*dr*sin(a)
    const feather=sin(tx*1253.+tz*435.)*.083+sin(tx*515.+tz*214.)*.104
    const draw=.61*sin(tx*348.75-tz*64.)+.34*cos(tz*266.+1.71)
    p.push(-.007+tx*(3.15+feather)+.0047*draw,-.00519-h+.00029*sin(a*3.63)*r,.002+tz*(1.991+feather)+.0042*sin(tx*238.))
    mask.push(r,noise,tx,tz)
   }else{
    const u=sq(cos(a),.567),v=sq(sin(a),.574)
    const x=.1089*dr*u-.00166*r+.0023*sin(a*24.79)*r*r,z=.0794*dr*v+.0016*r+.00186*sin(a*18.31)*r
    const skin=.00249+.00147*(1.-r*r)+.000237*sin(218*x+141*z)+.000289*sin(181*z-73*x)+.000223*sin(383*x+192*z)+.00019*sin(882*z-136*x)
    p.push(x,-skin-.00036,z)
   }
   if(!yolk)mask.push(r,noise)
   if(i&&j){const k=p.length/3-1;f.push(k-nx-2,k-nx-1,k-1,k-nx-1,k,k-1)}
  }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(f)
 if(yolk){
  const raw=new Float32Array(mask.length/2),foaming=new Float32Array(raw.length)
  for(let i=0;i<mask.length;i+=4){
   foaming[i/2]=mask[i];foaming[i/2+1]=mask[i+1]
   raw[i/2]=mask[i+2];raw[i/2+1]=mask[i+3]
  }
  g.setAttribute('dropShape',new T.BufferAttribute(raw,2))
  return chip(g,foaming)
 }
 return chip(g,mask)
}
// Split triangles ONCE on the four actual cut planes. UVs, vertex colour,
// edge foam and normals interpolate at the cut, so a rolled piece cannot pull
// a triangle off the neighbouring slice when it is lifted into the box.
function cut(g){
 if(g.attributes.course)return g
 const p=g.attributes.position,idx=g.index
 const attrs=Object.entries(g.attributes),out=Object.fromEntries(attrs.map(([key])=>[key,[]]))
 const course=[],index=[],seen=new Map(),offsets=[]
 let len=0
 for(const [,a]of attrs){offsets.push(len);len+=a.itemSize}
 function emit(i,k){
   const point=typeof i!=='number'
   const key=point?-1:i*5+k
   if(!point&&seen.has(key))return seen.get(key)
   const dst=course.length
   course.push(k)
   for(let r=0;r<attrs.length;r++){
    const [key,att]=attrs[r],n=att.itemSize,a=out[key]
    for(let t=0;t<n;t++)a.push(point?i[offsets[r]+t]:att.array[i*n+t])
   }
   if(!point)seen.set(key,dst)
   return dst
 }
 function read(i){
   return attrs.flatMap(([,a])=>Array.from(a.array.subarray(i*a.itemSize,(i+1)*a.itemSize)))
 }
 function trim(input,x,s){
   const output=[]
   let last=input.at(-1)
   for(const v of input){
    const a=(last[0]-x)*s,b=(v[0]-x)*s
    if((a<0)!==(b<0)){
     const t=a/(a-b)
     output.push(last.map((h,j)=>h+(v[j]-h)*t))
    }
    if(b>=0)output.push(v)
    last=v
   }
   return output
 }
 const band=x=>clamp(Math.floor((x+.115)/.046),0,4)
 for(let h=0;h<idx.count;h+=3){
  const a=idx.getX(h),b=idx.getX(h+1),c=idx.getX(h+2)
  const l=band(Math.min(p.getX(a),p.getX(b),p.getX(c))),q=band(Math.max(p.getX(a),p.getX(b),p.getX(c)))
  if(l===q){index.push(emit(a,l),emit(b,l),emit(c,l));continue}
  const tri=[read(a),read(b),read(c)]
  for(let k=l;k<=q;k++){
   let poly=tri
   if(k>0)poly=trim(poly,centre(k)-.023,1)
   if(k<4&&poly.length)poly=trim(poly,centre(k)+.023,-1)
   if(poly.length<3)continue
   const ids=poly.map(w=>emit(w,k))
   for(let j=2;j<ids.length;j++)index.push(ids[0],ids[j-1],ids[j])
  }
 }
 const target=new T.BufferGeometry()
 for(const [key,a] of attrs)target.setAttribute(key,new T.Float32BufferAttribute(out[key],a.itemSize))
 target.setAttribute('course',new T.Float32BufferAttribute(course,1));target.setIndex(index)
 g.dispose();return target
}
function smoothDark(t,side){
 return Math.pow(Math.max(0,Math.cos(t*32.9+side*5.14)),6)*(.742+.239*Math.cos(t*17.))
}
function chopped(id){
 const g=new Produce(),r=seed(4927),fall=[]
 if(id==='blister'){
  for(let i=0;i<267;i++){
   const a=r()*tau,t=.364+.62*Math.sqrt(r())
   const radius=.00037+r()**3*.00201
   const x=Math.sign(cos(a))*Math.abs(cos(a))**.66*.095*t
   const z=Math.sign(sin(a))*Math.abs(sin(a))**.66*.067*t+.004
   g.oval(x,-.00427+.00119*t*t,z,radius,radius*.811,radius*.84,0xfff7cc,a,0,7,4,.092)
  }
 }
 if(id==='sauce'){
   for(let i=0;i<204;i++){
    const x=(r()-.5)*.202,z=(r()-.5)*.106
    const w=.00059+.00133*r()**2
    g.oval(x,.0027+r()*.00061,z,w*1.41,w*.548,w,r()<.336?0xaf2307:0x912009,r()*tau,.163*r(),7,4,.361)
    if(i%3===0)seeds(g,x,.00366,z,r,1,.0013,true)
   }
 }
 if(id==='garnish'){
   for(let i=0;i<37;i++){
    const x=(r()-.5)*.184,z=(r()-.5)*.071
    cilantro(g,x,.0047+r()*.0023,z,r()*tau,.012+r()*.013,r)
    g.rod(x,.0051,z,.007+r()*.012,.00081,r()*tau,.162,0x79a134,.00061,5)
   }
 }
 if(id==='finish'){
   // Seasoning carried by the scraper onto the outermost turn.
   for(let i=0;i<168;i++){
     const x=(r()+r()-.99)*.106,z=-.021+(r()+r()-1)*.045
     const y=-.00534+.00101*(x/.105)**2
     const start=g.p.length/3
     if(i<12){
      scallion(g,x,0,z,r,.72+.27*r())
      for(let j=start;j<g.p.length/3;j++)g.p[j*3+1]=y-g.p[j*3+1]*.77
     }else if(i<56){
      const a=.00077+r()*.00081
      g.oval(x,y-.00013,z,a,.000469,a*.51,i%5?0xdec084:0xa26c2d,r()*tau,.143,7,4,.158)
     }else{
      const a=.00054+r()**1.42*.00146
      g.oval(x,y+.000043,z,a,.000663,a*.706,i%4?0x84240a:0xaf3a0a,r()*tau,.141,6,4,.436)
     }
     while(fall.length<g.p.length/3*2)fall.push(i<56?0:1,i/168)
   }
 }
 if(id==='filling'){
  // Keep one launch time and one lateral impulse for a complete piece,
  // including the pale cut lip. Splitting this by vertex would shear a ring.
  for(let i=0;i<137;i++){
    const x=(r()-.5)*.207,z=(r()+r()-1)*.067
    const fallTime=r(),kick=r()-.5
    const y=.00261+.00072*r()+.00903*Math.max(0,1-Math.abs(z+.011)*79)
    if(i%4)scallion(g,x,y,z,r,.698+.43*r())
    else sliver(g,x,y,z,r,.0065+.008*r())
    while(fall.length<g.p.length/3*2)fall.push(fallTime,kick)
  }
 }
 if(id==='sausage'){
  // One sausage split lengthwise between two pieces. The skin is taut,
  // with a paler cut surface and short dark runs where it touched the iron.
  for(const side of [-1,1]){
   const len=side<0?.0915:.0974,offset=side*(len*.5+.0013),bias=side<0?.048:-.057
   const cx=(x,z)=>[offset+x*cos(bias)+z*sin(bias),-.011+side*.0021+z*cos(bias)-x*sin(bias)+.00112*cos(x*41.+side*.311)]
   g.patch(17,47,(s,t,i,j)=>{
    const ang=(s-.5)*Math.PI
    const tip=j===0||j===47
    const x=(T.MathUtils.clamp((j-1)/45,0,1)-.5)*len+.00067*sin(ang*3.63+t*2.71)+.00029*sin(t*19.41)*cos(ang*3.1)
    const d=(tip?0:.00911+.00036*Math.cos(t*11.18)+.00017*sin(t*7+ang*11))
    const [xx,zz]=cx(x,d*sin(ang))
    const stripe=smoothDark(t+.026*sin(ang*2.514)+.016*cos(t*19.37+side*3.155),side)*(.111+.979*Math.abs(sin(ang))**2)
    const height=.00351+d*Math.max(0,cos(ang))*.961
    g.push(xx,height,zz,tip?0xedab8a:stripe>.61?0x562113:stripe>.21?0x903316:0xb65431,.766+.187*r()+.175*cos(ang))
   })
   // Keep a pair of fresh interior faces on opposite sides of each cut.
   for(const seam of [.023*side,.069*side]){
    const t=(seam-offset)/cos(bias)
    const mz=cx(t,0)[1]
    for(const slope of [-1,1]){
     const face=seam+slope*.000105
     g.patch(19,4,(s,t)=>{
       const a=(s-.5)*Math.PI
       const d=t*.00909
       g.push(face,.00351+d*cos(a)*.968,mz+d*sin(a),t>.91?0x993c1c:0xd6855d,.889+.125*r())
     })
     for(let i=0;i<8;i++){
       const a=(r()-.5)*Math.PI,d=Math.sqrt(r())*.00778
       const rz=.00029+r()*.00051
       g.oval(face-.000018*slope,.00351+cos(a)*d,mz+sin(a)*d,.000051,rz,rz*1.39,
        i%3?0xe5ac7c:0xb86540,0,r()*tau,5,3,.25)
     }
    }
   }
   g.patch(3,22,(s,t)=>{
    const x=(t-.5)*len
    const [xx,zz]=cx(x,(s-.5)*.0181)
    g.push(xx,.00349-.00016*sin(t*12.),zz,0xcf7856,.827+.15*r())
   })
   for(let j=0;j<93;j++){
    const x=(r()-.5)*len,z=(r()-.5)*.0141
    const [px,pz]=cx(x,z),h=.00355+.00881*Math.sqrt(1-(z/.00913)**2)
    g.oval(px,h,pz,.00035+r()*.00114,.00018,.00013+r()*.00046,j%4?0x6f2d12:0xd8924e,r()*.87,.086,5,3,.273)
   }
  }
 }
 if(id==='ends'){
   // The ends trap a little of the loose onion, egg and scallions.
   // Model short folds around the narrow core, with no opaque end cap.
   for(const side of [-1,1]){
    for(let j=0;j<54;j++){
     const x=(.094+.021*r())*side
     const z=-.012+.0197*(r()-.5)
     const y=.00119+.0081*r()
     if(j%4===0)scallion(g,x,y,z,r,.693+.187*r())
     else if(j%8===3)sliver(g,x,y,z,r,.0082)
     else{
       const width=.00091+.00194*r()
       g.oval(x,y,z,width,.0016,width*.812,j%3?0xd7a04d:0x9c3e13,r()*tau,r()*.73,8,4,.316)
     }
    }
   }
 }
 const geo=g.mesh('leaf',id).geometry
 return chip(geo,fall)
}
function getShape(id){
 if(!storage.has(id)){
  let g=id==='starch'?sheet():['white','yolk'].includes(id)?coating(id==='yolk'):chopped(id)
  g=cut(g);g.userData.sharedCart=true;g.name='烤冷面 · '+id
  storage.set(id,g)
 }
 return storage.get(id)
}
export function warmingSide(){
 const uniforms=heatState(),mesh=new T.Mesh(getShape('sausage'),foodMaterial('sausage',uniforms))
 mesh.name='靠里小火慢煎 · 一根对剖火腿肠'
 mesh.frustumCulled=false;mesh.receiveShadow=true
 return {mesh,uniforms}
}
export function noodles(){
 const layer={},group=new T.Group(),uniforms=heatState()
 group.name='铁板上一份烤冷面 · 65 道压合面条'
 for(const id of ['starch','white','yolk','blister','filling','sausage','sauce','garnish','finish','ends']){
  const mesh=layer[id]=new T.Mesh(getShape(id),foodMaterial(id,uniforms))
  mesh.frustumCulled=false
  mesh.name='烤冷面 · '+id
  mesh.receiveShadow=true;mesh.castShadow=false
  group.add(mesh)
 }
 function show(first,second,over,poured,turn,season,herb,fold,seconds,firing,sweep=1,scatter=1,meat=true){
   uniforms.heat.value.set(first,second,over,turn)
   uniforms.season.value.set(poured,season,herb,fold)
   uniforms.motion.value.set(firing?1:0,seconds,sweep,scatter)
   layer.white.visible=poured>.003
   layer.white.material.depthWrite=first>.57
   layer.yolk.visible=poured>.164&&sweep<.246
   layer.blister.visible=poured>.51&&first>.081&&sweep>.97
   layer.sauce.visible=season>.013
   layer.garnish.visible=herb>.005
   layer.finish.visible=fold>.488
   layer.ends.visible=fold>.628
   layer.filling.visible=turn>.957&&scatter>.0001
   layer.sausage.visible=turn>.926&&meat
 }
 return {group,show,uniforms,layer}
}
