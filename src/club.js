import * as T from 'three'
import {table,holes,presets} from './billiards.js'

const layout=[-2.874,2.874],centerZ=.516
const tones=['#f8eed8','#ffba13','#196ebb','#cf333d','#773f95','#ee6223','#278558']
const clamp=T.MathUtils.clamp
function paint(width,height,fn){
 const c=document.createElement('canvas')
 c.width=width;c.height=height
 const g=c.getContext('2d')
 fn(g,width,height)
 const t=new T.CanvasTexture(c)
 t.colorSpace=T.SRGBColorSpace;t.anisotropy=8
 return t
}
function circle(g,x,z,r,col){
 g.fillStyle=col;g.beginPath();g.arc(x,z,r,0,Math.PI*2);g.fill()
}
function feltTexture(color){
 return paint(1536,768,(g,w,h)=>{
   const v=g.createRadialGradient(w/2,h/2,5,w/2,h/2,w*.62)
   v.addColorStop(0,color)
   v.addColorStop(.75,color)
   v.addColorStop(1,'#103b39')
   g.fillStyle=v;g.fillRect(0,0,w,h)
   g.strokeStyle='#dbefda78';g.lineWidth=1.6
   g.beginPath()
   g.moveTo(w*.23,0);g.lineTo(w*.23,h)
   g.arc(w*.23,h*.5,h*.18,Math.PI*.5,Math.PI*1.5)
   g.stroke()
   for(const n of [.23,.5,.76])circle(g,w*n,h*.5,3.7,'#f4efcfb1')
   g.save()
   g.translate(w/2,h*.78)
   g.font='700 27px "Microsoft YaHei"'
   g.fillStyle='#d7e6cd50';g.textAlign='center'
   g.fillText('南 湖   /   C U E   C L U B',0,0)
   g.restore()
   const pixels=g.getImageData(0,0,w,h),d=pixels.data
   let seed=72
   for(let i=0;i<d.length;i+=4){
     seed=(Math.imul(1664525,seed)+1013904223)>>>0
     const value=(seed/4294967296-.5)*28
     for(let j=0;j<3;j++)d[i+j]+=value
   }
   g.putImageData(pixels,0,0)
 })
}
function screenTexture(j){
 return paint(512,288,(g,w,h)=>{
   const col=j%2?'#7ff4cd':'#d1b4ff'
   const sky=g.createLinearGradient(0,0,0,h)
   sky.addColorStop(0,'#101533');sky.addColorStop(.54,j%2?'#418690':'#553987');sky.addColorStop(.79,'#f58984');sky.addColorStop(1,'#061938')
   g.fillStyle=sky;g.fillRect(0,0,w,h)
   circle(g,232+66*Math.sin(j),157,71,'#ffd8a7')
   let seed=557+4*j
   const r=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
   for(let i=0;i<105;i++)circle(g,w*r(),120*r(),r()*1.7,'#fff8d8')
   for(let k=0;k<3;k++)for(let i=0;i<46;i++){
    const x=r()*w,y=118+r()*99+24*k
    g.fillStyle=['#1b315e','#192a4b','#0e1d34'][k]
    g.fillRect(x,y,8+25*r(),h-y)
    for(let m=0;m<15;m++)if(r()>.63){g.fillStyle=col;g.fillRect(x+3,y+4+m*8,6,2)}
   }
   g.fillStyle='#111731dc';g.fillRect(0,0,w,36)
   g.fillStyle=col;g.font='bold 17px Consolas';g.fillText('NANHU   /   ROOM  0'+(j+4),14,24)
   g.fillStyle='#f8ecd5';g.font='900 49px "Microsoft YaHei"'
   g.fillText(j%2?'晚风俱乐部':'南湖夜航',52,122)
   g.font='700 13px Consolas';g.fillText('E A S T   ·   W E S T      /      '+(j%2?'21':'18')+'   0 0',53,147)
   g.fillStyle='#d9e5ff6c'
   for(let i=0;i<6;i++)g.fillRect(60+i*68,261,52,12)
 })
}
function poolBallTexture(id){
 return paint(256,128,(g,w,h)=>{
   g.fillStyle=tones[id]
   g.fillRect(0,0,w,h)
   if(!id){for(let k=0;k<4;k++)circle(g,24+64*k,h*.5,3.3,'#be3d36');return}
   g.font='bold 30px Arial';g.textAlign='center';g.textBaseline='middle'
   for(const x of [64,192]){
    circle(g,x,64,22,'#fff5df')
    g.fillStyle='#101629';g.fillText(String(id),x,66)
   }
 })
}

export function clubRoom(room,{sign,light,guest}){
 const mesh=(group,geo,mat,x,y,z)=>{
    const m=new T.Mesh(geo,mat)
    m.position.set(x,y,z)
    m.receiveShadow=true
    group.add(m)
    return m
 }
 const ballGeometry=new T.SphereGeometry(table.r,30,18)
 const balls=tones.map((_,id)=>new T.MeshStandardMaterial({map:poolBallTexture(id),roughness:.202,metalness:.09}))
 const shadowMap=paint(128,128,(g)=>{
    const v=g.createRadialGradient(64,64,1,64,64,64)
    v.addColorStop(0,'#091d1fdb');v.addColorStop(.42,'#0e171997');v.addColorStop(1,'#06111300')
    g.fillStyle=v;g.fillRect(0,0,128,128)
 })
 const shade=new T.MeshBasicMaterial({map:shadowMap,transparent:true,depthWrite:false})
 const plane=new T.PlaneGeometry(.184,.184)
 const tables=layout.map((x,i)=>{
   const g=new T.Group()
   g.position.set(x,table.bed,centerZ);room.add(g)
   const bed=mesh(g,new T.PlaneGeometry(2*table.x,2*table.z),new T.MeshStandardMaterial({map:feltTexture(i?'#116880':'#157662'),roughness:.864}),0,0,0)
   bed.rotation.x=-Math.PI/2
   const rim=new T.MeshStandardMaterial({color:0x201719,roughness:.42})
   const hole=new T.MeshBasicMaterial({color:0x05060a})
   for(const {x,z} of holes){
     mesh(g,new T.TorusGeometry(.104,.022,8,32),rim,x,.008,z).rotation.x=-Math.PI/2
     mesh(g,new T.CircleGeometry(.096,40),hole,x,.012,z).rotation.x=-Math.PI/2
   }
   for(let j=0;j<2;j++){
     const s=j?1:-1
     sign(g,0,-.20,s*.951,.725,.13,i?'02   /   六球挑战':'01   /   三球练习','#1a2230','#fdd787').rotation.y=j?0:Math.PI
   }
   const pieces=presets[i].map(([bx,bz],id)=>{
     const ball=mesh(g,ballGeometry,balls[id],bx,table.r,bz)
     ball.castShadow=true
     const spot=mesh(g,plane,shade,bx,.002,bz)
     spot.rotation.x=-Math.PI/2
     return {ball,spot}
   })
   for(const k of [-1,1])light(room,x+k*.68,2.32,centerZ,0xffedcb,4.78,4.56)
   return {g,pieces}
 })
 for(let i=-3;i<=3;i++){
   const x=i*1.51
   mesh(room,new T.PlaneGeometry(.984,.554),new T.MeshBasicMaterial({map:screenTexture(i),toneMapped:false}),x-.086,1.327,-5.095)
   if(i!==0&&i%3!==0){
     const b=guest(room,x,-3.793,i+7,Math.PI,0,.172,true)
     b.scale.setScalar(.854)
     b.userData.computer=true
   }
 }
 const exit=sign(room,0,2.951,5.79,1.04,.246,'↓　下 楼　EXIT','#144e46','#e6ffea')
 exit.rotation.y=Math.PI
 sign(room,0,2.598,-5.769,9.947,1.194,'电 竞 峰   /   台 球 俱 乐 部','#101928','#abffdd','N A N H U      •      2 F      B I L L I A R D S      &      E - S P O R T S')
 for(const k of [-1,1]){
   sign(room,k*3.47,2.22,5.657,3.23,1.268,k===1?'03　/　练球日':'06　/　约一局','#142a3b','#ffdb95',k===1?'每周三　19:30   基础球路练习':'周六　20:00   校园友谊赛').rotation.y=Math.PI
   light(room,3.46*k,2.82,-4.37,k>0?0x9d83ff:0x3fdada,4.93,6.5)
 }
 const cue=new T.Group()
 function segment(start,len,a,b,color){
   const m=mesh(cue,new T.CylinderGeometry(a,b,len,16),new T.MeshStandardMaterial({color,roughness:.294}),-start-len*.5,0,0)
   m.rotation.z=-Math.PI/2
 }
 segment(0,.03,.012,.013,0x2c606d)
 segment(.03,.049,.013,.014,0xf0e7d1)
 segment(.079,.792,.014,.023,0xcf995c)
 segment(.871,.32,.023,.028,0x122c32)
 segment(1.191,.05,.026,.026,0xfad887)
 segment(1.241,.232,.025,.029,0x243545)
 segment(1.473,.06,.03,.03,0x385055)
 const preview=new T.Group()
 preview.add(cue)
 const guideMaterial=new T.MeshBasicMaterial({color:0xfff4cf,transparent:true,opacity:.78,toneMapped:false,depthWrite:false})
 const objectMaterial=new T.MeshBasicMaterial({color:0xffce54,toneMapped:false,transparent:true,opacity:.85,depthWrite:false})
 const ghost=mesh(preview,new T.RingGeometry(.038,.045,36),guideMaterial,0,.014,0)
 ghost.rotation.x=-Math.PI/2
 const dots=Array.from({length:68},(_,j)=>{
  const m=mesh(preview,new T.CircleGeometry(j<52?.006:.009,8),j<52?guideMaterial:objectMaterial,0,.009,0)
  m.rotation.x=-Math.PI/2
  return m
 })
 preview.visible=false
 function restore(i){
   for(const [j,{ball,spot}]of tables[i].pieces.entries()){
    const [x,z]=presets[i][j]
    ball.position.set(x,table.r,z)
    ball.rotation.set(0,0,0)
    ball.visible=spot.visible=true
    spot.position.set(x,.002,z)
   }
   preview.removeFromParent();preview.visible=false
 }
 function draw(game){
   const {s,balls,cue:ball}=game,t=tables[s.side]
   if(!preview.parent)t.g.add(preview)
   preview.visible=!s.rolling&&!s.over
   for(const [i,p] of balls.entries()){
    const {ball,spot}=t.pieces[i]
    spot.visible=p.active
    ball.visible=p.active||p.sink>.23
    if(!ball.visible)continue
    ball.position.set(p.x,p.active?table.r:table.r-.23*(1-p.sink/.45),p.z)
    ball.rotation.set(p.spinX,0,p.spinZ,'ZXY')
    spot.position.set(p.x,.002,p.z)
   }
   if(!preview.visible)return
   const {x,z,dx,dz,object,hit,reach}=game.guide()
   ghost.position.set(x,.014,z)
   for(let j=0;j<dots.length;j++){
     const q=dots[j]
     if(j<52){
      const d=.068+.044*j
      q.visible=d<reach-.069
      q.position.set(ball.x+dx*d,.012,ball.z+dz*d)
     }else{
      q.visible=!!object
      if(!object)continue
      const t=(j-49)/19
      q.position.set((1-t)*hit.x+t*object.x,.018,(1-t)*hit.z+t*object.z)
      if(Math.abs(q.position.x)>table.x||Math.abs(q.position.z)>table.z)q.visible=false
     }
   }
   const pull=table.r+(s.stroke?.24*(s.stroke/.176)**.74:.067+.201*s.power)
   cue.position.set(ball.x-pull*dx,table.r+.028,ball.z-pull*dz)
   cue.rotation.set(0,-s.aim,-.067,'YXZ')
 }
 return {tables,draw,restore}
}
