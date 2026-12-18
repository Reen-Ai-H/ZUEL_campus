import './campusMap.css'
import {icon} from './hud.ts'
import {campusRoads,campusBuildings,layers,walls,bays,zoneRail,nine,at,en,bounds} from './survey.ts'
import {length,extents} from './layout.ts'
import {course,position,stops} from './course.js'

const clamp=(x,a,b)=>Math.max(a,Math.min(b,x))
const button=(kind,sign,tip)=>'<button data-map="'+kind+'" aria-label="'+tip+'" title="'+tip+'">'+icon(sign)+'</button>'
const palettes=['#ffe19c','#ffb589','#c2e9df']
function paper(){
 function pen(points,closed=false){
  const path=new Path2D()
  let first=true
  for(const [e,n] of points){
    if(first)path.moveTo(e,n)
    else path.lineTo(e,n)
    first=false
  }
  if(closed)path.closePath()
  return path
 }
 const water=layers.water.map(o=>pen(o.poly,true))
 const buildings=campusBuildings.map(o=>pen(o.poly,true))
 const roads=[...campusRoads,nine].map(o=>({shape:pen(o.pts),width:o.width}))
 const outline=[...walls.map(o=>pen(o.pts)),...zoneRail.map(pts=>pen(pts))]
 const block=bays.map(o=>[o.face,o.u,o.side*6,o.v-o.u])
 const track=pen(course)
 return (ctx,s,race)=>{
   ctx.save()
   ctx.lineJoin='round';ctx.lineCap='round'
   const rect=()=>ctx.rect(-700,-450,1850,1100)
   ctx.beginPath();rect();ctx.clip()
   ctx.fillStyle='#2b5951';ctx.fillRect(-700,-450,1850,1100)
   ctx.fillStyle='#204358'
   ctx.lineWidth=1.5/s;ctx.strokeStyle='#437a85'
   for(const poly of water){ctx.fill(poly);ctx.stroke(poly)}
   ctx.lineWidth=1/s;ctx.strokeStyle='#658e7b31'
   ctx.beginPath()
   for(let k=-700;k<1170;k+=100){ctx.moveTo(k,-450);ctx.lineTo(k,650)}
   for(let k=-400;k<=650;k+=100){ctx.moveTo(-700,k);ctx.lineTo(1150,k)}
   ctx.stroke()
   ctx.strokeStyle='#243f3b'
   for(const o of roads){ctx.lineWidth=Math.max(o.width+1.6,2.5/s);ctx.stroke(o.shape)}
   ctx.strokeStyle='#76968a'
   for(const o of roads){ctx.lineWidth=Math.max(o.width,1.3/s);ctx.stroke(o.shape)}
   ctx.strokeStyle='#bdd5b1ab'
   ctx.lineWidth=.8/s
   for(const o of roads)if(o.width>=7)ctx.stroke(o.shape)
   ctx.lineWidth=.76/s;ctx.strokeStyle='#1a3a3f'
   ctx.fillStyle='#668984'
   for(const poly of buildings){ctx.stroke(poly);ctx.fill(poly)}
   ctx.fillStyle='#497368'
   ctx.fillRect(-66.31,-68,49.2,48.7)
   ctx.fillStyle='#728a7f'
   ctx.fillRect(-27,-58.8,3.8,9.6)
   ctx.fillStyle='#607d75'
   ctx.fillRect(-156,5,149,7)
   ctx.fillRect(-21.5,38,8,62)
   ctx.fillRect(2.5,38,8,62)
   for(const rect of block)ctx.fillRect(...rect)
   if(s>.9){
     ctx.lineWidth=.7/s;ctx.strokeStyle='#a1bea1';ctx.setLineDash([3/s,4/s])
     for(const wall of outline)ctx.stroke(wall)
     ctx.setLineDash([])
   }
   if(race){
     ctx.lineWidth=5/s;ctx.strokeStyle='#fff3b2';ctx.stroke(track)
     ctx.lineWidth=2.7/s;ctx.strokeStyle='#e68244';ctx.stroke(track)
     for(const [m] of stops){
      ctx.beginPath();ctx.arc(...en(position(m)),6/s,0,Math.PI*2)
      ctx.fillStyle='#fff7e3';ctx.fill();ctx.stroke()
     }
   }
   ctx.restore()
 }
}
export function campusMap(root,nav,onClose){
 const panel=document.createElement('div')
 panel.id='campusMap'
 panel.hidden=true
 panel.innerHTML='<div id="mapFrame" role="dialog" aria-modal="true" aria-label="南湖校园地图">'+
 '<aside><div class="mapHeading"><small>中南财经政法大学</small><h2>南湖校区</h2></div>'+
 '<div id="mapList"></div><button id="clearRoute">'+icon('Footprints')+'自由漫游</button></aside>'+
 '<div id="mapSheet"><canvas aria-label="南湖地图，点击标记地点"></canvas>'+
 '<div id="mapKey"><span>北</span><span>▲</span></div>'+
 '<button data-map="close">返回　G '+icon('X')+'</button>'+
 '<div id="mapTools">'+button('locate','LocateFixed','我的位置')+button('all','Map','全校')+button('in','Plus','放大')+button('out','Minus','缩小')+'</div>'+
 '<div id="mapCredit">© OpenStreetMap 贡献者 · ODbL</div>'+
 '<div id="mapTip" role="status"></div></div></div>'
 root.append(panel)
 const canvas=panel.querySelector('canvas'),ctx=canvas.getContext('2d'),list=panel.querySelector('#mapList')
 const notice=panel.querySelector('#mapTip')
 const tip='点击地点或空地导航　·　拖动画面，滚轮缩放'
 let terrain,p,yaw,race,items=[],labels=[],drag=null,hover=null,w=0,h=0,scale=1,cx=0,cy=0
 const point=(e,n)=>[w*.5+(e-cx)*scale,h*.5+(cy-n)*scale]
 const chart=(x,y)=>[cx+(x-w*.5)/scale,cy-(y-h*.5)/scale]
 function draw(){
  if(panel.hidden)return
  cx=clamp(cx,-700,1150);cy=clamp(cy,-450,650)
  ctx.fillStyle='#122f35';ctx.fillRect(0,0,w,h)
  ctx.save()
  ctx.translate(w*.5-cx*scale,h*.5+cy*scale)
  ctx.scale(scale,-scale)
  terrain(ctx,scale,race)
  if(scale>1){
    ctx.strokeStyle='#386258'
    ctx.lineWidth=1/scale
    ctx.fillStyle='#d29a5e'
    for(const plot of nav.plots()){
       const [e,n]=en(plot),r=extents(plot)
       ctx.fillRect(e-r.z,n-r.x,2*r.z,2*r.x)
       ctx.strokeRect(e-r.z,n-r.x,2*r.z,2*r.x)
    }
    for(const b of nav.fleet.bikes){
       if(b.owner)continue
       const [e,n]=en(b)
       if(Math.abs(e-cx)*scale>w/2+4||Math.abs(n-cy)*scale>h/2+4)continue
       ctx.save()
       ctx.translate(e,n);ctx.rotate(b.yaw)
       ctx.fillStyle=b.red?'#ed998c':'#77d7d3'
       ctx.fillRect(-.86,-.23,1.72,.46)
       ctx.restore()
    }
    ctx.fillStyle='#193e37'
    for(const cells of nav.fleet.props.cells.values())for(const q of cells){
       if(q.r<.135)continue
       const [e,n]=en(q)
       if(Math.abs(e-cx)*scale>w/2+12||Math.abs(n-cy)*scale>h/2+12)continue
       ctx.beginPath();ctx.arc(e,n,Math.min(q.r*4.78,1.32),0,Math.PI*2);ctx.fill()
    }
  }
  ctx.restore()
  ctx.textAlign='center';ctx.textBaseline='middle'
  ctx.font='600 13px "Microsoft YaHei"'
  ctx.fillStyle='#a5ced7ab'
  for(const [e,n,title] of [[-454,252,'南　湖'],[-325,-306,'云 水 湖'],[768,182,'晓 南 湖']]){
    ctx.fillText(title,...point(e,n))
  }
  if(!race&&nav.route.length){
    ctx.lineCap='round';ctx.lineJoin='round'
    ctx.beginPath();ctx.moveTo(...point(...en(p)))
    for(const q of nav.route)ctx.lineTo(...point(...en(q)))
    ctx.lineWidth=6;ctx.strokeStyle='#293f38';ctx.stroke()
    ctx.lineWidth=3;ctx.strokeStyle='#ffc760';ctx.stroke()
  }
  const [x0,y0]=point(...en(p))
  const taken=[[x0-11,y0-14,x0+11,y0+14]]
  labels=[]
  const priority=o=>o.key===hover?-2:o.key===nav.goal?-1:o.group
  for(const o of [...items].sort((a,b)=>priority(a)-priority(b))){
    const [x,y]=point(...en(o.where))
    if(x<0||y<0||x>w||y>h)continue
    const focus=o.key===hover||o.key===nav.goal
    const tone=focus?'#ffcf74':palettes[o.group]
    const name=o.title.replace(' · 台球','').replace('小青环校赛','环校赛')
    const len=Math.ceil(ctx.measureText(name).width*.5)+9
    let label
    const options=[[0,-23],[0,23],[len+10,0],[-len-10,0],[len+7,-24],[-len-7,24],[len+7,24],[-len-7,-24],[0,-55],[0,55],[len+21,46],[-len-21,-46],[len+21,-46],[-len-21,46]]
    for(const [dx,dy]of options){
      const u=x+dx,v=y+dy
      if(u-len<6||v<14||u+len+6>w||v>h-26)continue
      const area=[u-len-2,v-15,u+len+2,v+15]
      if(taken.some(([l,t,r,b])=>area[0]<r&&area[1]<b&&area[2]>l&&area[3]>t))continue
      taken.push(area)
      label={u,v,len,key:o.key,x,y}
      labels.push(label)
      break
    }
    ctx.beginPath();ctx.arc(x,y,focus?6:4,0,Math.PI*2)
    ctx.fillStyle=tone;ctx.strokeStyle='#153536';ctx.lineWidth=2.4;ctx.stroke();ctx.fill()
    if(label){
      ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(label.u,label.v)
      ctx.lineWidth=1;ctx.strokeStyle=tone;ctx.stroke()
    }
  }
  for(const {u,v,len,key}of labels){
    const tone=palettes[items.find(q=>q.key===key).group]
    const focus=key===hover||key===nav.goal
    ctx.fillStyle=focus?'#ffcf74':'#132e33ef'
    ctx.beginPath();ctx.roundRect(u-len,v-12,len*2,24,7);ctx.fill()
    ctx.strokeStyle=focus?'#ffe4ae':'#92b7a64f';ctx.lineWidth=1;ctx.stroke()
    ctx.fillStyle=focus?'#172f33':tone
    const title=items.find(q=>q.key===key).title
    ctx.fillText(title.replace(' · 台球','').replace('小青环校赛','环校赛'),u,v+.5)
  }
  ctx.save();ctx.translate(x0,y0);ctx.rotate(-yaw-Math.PI*.5)
  ctx.beginPath();ctx.arc(0,0,18,0,Math.PI*2);ctx.fillStyle='#96faed50';ctx.fill()
  ctx.beginPath();ctx.moveTo(0,-14);ctx.lineTo(-10,11);ctx.lineTo(0,7);ctx.lineTo(10,11);ctx.closePath()
  ctx.fillStyle='#7bffea';ctx.strokeStyle='#103638';ctx.lineWidth=3;ctx.stroke();ctx.fill()
  ctx.restore()
  const metres=[1,2,5,10,20,50,100,200,500].find(n=>n*scale>48)||500
  ctx.lineWidth=2;ctx.strokeStyle='#e3efe4';ctx.beginPath()
  ctx.moveTo(19,h-54);ctx.lineTo(19,h-49);ctx.lineTo(19+scale*metres,h-49);ctx.lineTo(19+scale*metres,h-54);ctx.stroke()
  ctx.fillStyle='#f6f8f1';ctx.font='bold 12px Segoe UI';ctx.fillText(metres+' m',19+metres*scale/2,h-62)
 }
 function resize(){
   if(panel.hidden)return
   const ratio=Math.min(2,window.devicePixelRatio)
   w=canvas.clientWidth;h=canvas.clientHeight;canvas.width=w*ratio;canvas.height=h*ratio
   ctx.setTransform(ratio,0,0,ratio,0,0)
   draw()
 }
 const minimum=()=>Math.min(w/1920,h/1160)
 function all(){
   scale=minimum();cx=225;cy=100
 }
 function locate(){
   ;[cx,cy]=en(p);scale=clamp(Math.min(w,h)/230,1,8)
 }
 function zoom(by,x=w/2,y=h/2){
   const [e,n]=chart(x,y)
   scale=clamp(scale*by,minimum(),13)
   cx=e-(x-w/2)/scale;cy=n+(y-h/2)/scale
   draw()
 }
 function close(){
   if(panel.hidden)return
   panel.hidden=true;drag=null;hover=null
   onClose()
 }
 function select(key){
   if(race)return
   nav.choose(key)
   close()
 }
 function open(pos,view,contest=false){
   p=pos;yaw=view;race=contest
   terrain??=paper()
   items=nav.list()
   notice.textContent=race?'小青环校赛　·　依次穿过九座拱门':tip
   list.innerHTML=''
   let group=-1
   for(const o of items){
     if(o.group!==group){
      group=o.group
      list.insertAdjacentHTML('beforeend','<h3>'+['今天的路','吃喝与活动','校园地标'][group]+'</h3>')
     }
     const b=document.createElement('button')
     b.dataset.nav=o.key
     b.innerHTML='<i></i><span>'+o.title+'<small>'+o.hint+'</small></span><em>'+Math.round(length(p,o.where))+' m</em>'
     b.firstChild.style.background=palettes[group]
     b.setAttribute('aria-current',o.key===nav.goal?'true':'false')
     b.onclick=()=>select(o.key)
     b.onpointerenter=()=>{hover=o.key;draw()}
     b.onpointerleave=()=>{hover=null;draw()}
     list.append(b)
   }
   panel.hidden=false
   panel.classList.toggle('courseMap',race)
   list.scrollTop=0
   resize()
   if(race)all()
   else locate()
   draw()
   panel.querySelector('[data-map=close]').focus({preventScroll:true})
 }
 const hit=(x,y)=>labels.find(q=>Math.abs(q.u-x)<=q.len&&Math.abs(q.v-y)<14||Math.hypot(q.x-x,q.y-y)<8)
 canvas.onpointerdown=e=>{
   canvas.setPointerCapture(e.pointerId)
   drag={x:e.offsetX,y:e.offsetY,cx,cy,moved:false}
 }
 canvas.onpointermove=e=>{
   if(drag){
    const dx=e.offsetX-drag.x,dy=e.offsetY-drag.y
    if(Math.hypot(dx,dy)>4)drag.moved=true
    if(drag.moved){cx=drag.cx-dx/scale;cy=drag.cy+dy/scale;draw()}
   }else canvas.style.cursor=hit(e.offsetX,e.offsetY)?'pointer':'crosshair'
 }
 canvas.onlostpointercapture=()=>drag=null
 canvas.onpointerup=e=>{
   if(!drag||drag.moved||race)return
   const x=e.offsetX,y=e.offsetY,tag=hit(x,y)
   if(tag)return select(tag.key)
   const q=at(...chart(x,y))
   if(q.x<bounds.south||q.x>bounds.north||q.z<bounds.west||q.z>bounds.east){
     notice.textContent='这里超出校园范围了，换个位置吧'
     return
   }
   if(!nav.mark(q)){
    notice.textContent='这里不能通行，试着标在旁边的路上'
    return
   }
   close()
 }
 canvas.onwheel=e=>{
   e.preventDefault();zoom(Math.exp(clamp(-e.deltaY*.0018,-.59,.59)),e.offsetX,e.offsetY)
 }
 panel.querySelector('#clearRoute').onclick=()=>select('自由')
 panel.onclick=e=>{
   const name=e.target.closest('button')?.dataset.map
   if(name==='close'||e.target===panel)return close()
   if(name==='all')all()
   if(name==='locate')locate()
   if(name==='in'||name==='out')return zoom(name==='in'?1.72:1/1.72)
   draw()
 }
 window.addEventListener('resize',resize)
 return {open,close,get visible(){return !panel.hidden},key(k){
   if(['G','Escape','P'].includes(k))close()
   if(k==='Equal'||k==='NumpadAdd')zoom(1.4)
   if(k==='Minus'||k==='NumpadSubtract')zoom(1/1.4)
 }}
}
