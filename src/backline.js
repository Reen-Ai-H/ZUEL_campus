import * as T from 'three'

// Printed two-sided fabric, supported by the rear truss. The art is drawn on
// the actual stage, so the skyline and the ink retain their scale up close.
export function lakePrint(){
 const c=document.createElement('canvas')
 c.width=2048;c.height=416
 const g=c.getContext('2d')
 const wash=(...pairs)=>{
   const fill=g.createLinearGradient(0,0,0,416)
   pairs.forEach(([t,col])=>fill.addColorStop(t,col))
   return fill
 }
 const sky=wash([0,'#2a4856'],[.36,'#427379'],[.72,'#f19862'],[1,'#903742'])
 g.fillStyle=sky;g.fillRect(0,0,2048,416)
 g.fillStyle='#ffb664';g.beginPath();g.arc(515,180,139,0,Math.PI*2);g.fill()
 g.fillStyle='#fff1b5';g.beginPath();g.arc(510,181,119,0,Math.PI*2);g.fill()
 let seed=43
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 for(let j=0;j<78;j++){
   const x=rand()*2048,y=rand()*188
   g.fillStyle='rgba(255,225,174,'+(.14+.2*rand())+')'
   g.beginPath();g.ellipse(x,y,rand()*104+4,rand()*3.41+.42,-.053,0,Math.PI*2);g.fill()
 }
 for(let j=0;j<3;j++){
   g.beginPath();g.moveTo(0,416)
   for(let x=0;x<=2050;x+=4){
     g.lineTo(x,193+j*37+34*Math.sin(.009*x+j*1.43)+8*Math.sin(x*.022+j)+rand()*8)
   }
   g.lineTo(2048,416);g.fillStyle=['#bc5a4c','#8b4252','#20414a'][j];g.fill()
 }
 g.fillStyle='#24555d';g.fillRect(0,298,2048,120)
 for(let j=0;j<760;j++){
   const x=rand()*2048,y=rand()*118+298
   const lit=Math.abs(x-510)<rand()*195
   g.fillStyle=lit?'#ffc16e':'#71bbb1'
   g.globalAlpha=rand()*(lit?.95:.62);g.fillRect(x,y,5+rand()*74,1+rand()*3)
 }
 g.globalAlpha=1
 for(let j=0;j<10;j++){
   const x=102+rand()*331,y=59+rand()*137
   g.strokeStyle='#172d39';g.lineWidth=4;g.lineCap='round';g.beginPath()
   g.moveTo(x-26,y-9);g.quadraticCurveTo(x-4,y-6,x,y)
   g.quadraticCurveTo(x+9,y-13,x+22,y-15);g.stroke()
 }
 // Nine low arches and the clock against the sky.
 g.fillStyle='#152f3b';g.strokeStyle='#152f3b';g.lineWidth=13
 for(let i=0;i<9;i++){
    g.beginPath();g.arc(1402+i*76,303,38,Math.PI,2*Math.PI);g.stroke()
 }
 g.fillRect(1356,244,692,19)
 for(let i=0;i<36;i++)g.fillRect(1355+i*20,224,4,23)
 g.fillRect(1356,226,692,5)
 g.fillRect(1770,106,66,144)
 for(let i=0;i<4;i++)g.fillRect(1782+i*14,49,3,61)
 g.fillRect(1778,52,49,5);g.fillRect(1793,34,19,24)
 g.fillStyle='#ffda8e';g.beginPath();g.arc(1803,143,23,0,Math.PI*2);g.fill()
 g.lineWidth=4;g.beginPath();g.moveTo(1791,138);g.lineTo(1803,143);g.lineTo(1807,127);g.stroke()
 g.save();g.translate(1019,194);g.rotate(-.046)
 g.textAlign='center';g.shadowBlur=11;g.shadowColor='#102735';g.shadowOffsetY=5
 g.font='bold 195px KaiTi, STKaiti, serif'
 g.fillStyle='#fff4cf';g.fillText('南湖开唱',0,47)
 g.font='bold 28px Microsoft YaHei';g.fillStyle='#ffdf9b'
 g.fillText('中南大   /   草 地 音 乐 会',0,123)
 g.restore()
 for(let i=0;i<135000;i++){
   g.fillStyle=rand()>.48?'rgba(255,236,196,.16)':'rgba(42,20,24,.16)'
   g.fillRect(rand()*2048,rand()*416,1+rand()*1.8,1+rand())
 }
 const tex=new T.CanvasTexture(c)
 tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=8
 return new T.MeshBasicMaterial({map:tex,side:T.DoubleSide,toneMapped:false})
}

export function backline(g,{box,pole,mesh}){
 const frame=0x46525a,alu=0x9e9785,rubber=0x272632,wire=0x302830
 const tube=(a,b,d=.022,c=frame)=>pole(g,a,b,d,c)
 const foot=-1.51,head=4.97
 for(const side of [-1,1]){
   const x=4.2*side
   box(g,x,.616,foot,.51,.064,.51,frame)
   for(const a of [-.15,.15])for(const b of [-.15,.15]){
     tube([x+a,.585,foot+b],[x+a,head+.121,foot+b],.033,alu)
   }
   for(let k=0;k<12;k++){
     const y=.66+k*.35
     const d=k%2?.15:-.15
     tube([x+d,y,foot+.15],[x-d,y+.35,foot+.15])
     tube([x+.15,y,foot+d],[x+.15,y+.35,foot-d])
     tube([x-.15,y,foot+d],[x-.15,y+.35,foot-d])
   }
   for(const y of [2.81,3.53,4.28])tube([side*3.8,y,-1.33],[x,y,-1.38],.012,rubber)
   for(const u of [2.73,3.96]){
     tube([side*u,4.85,foot+.15],[side*u,4.85,-.69],.046)
     tube([side*u,4.87,-.69],[side*u,4.67,-.69],.049)
   }
   for(const x0 of [3.82*side]){
     for(const h of [1.02,1.85]){
       for(const a of [-1,1]){
         box(g,x0+a*.343,h,1.56,.025,.793,.034,frame)
         box(g,x0,h+a*.377,1.56,.71,.025,.034,frame)
         for(const b of [-1,1])tube([x0+a*.309,h+b*.321,1.565],[x0+a*.309,h+b*.321,1.576],.012,alu)
       }
       mesh(g,new T.TorusGeometry(.27,.014,6,40),x0,h,1.568,frame)
       mesh(g,new T.TorusGeometry(.149,.008,6,32),x0,h,1.604,frame)
       for(let j=-6;j<=6;j++)box(g,x0+j*.04,h,1.65,.005,Math.sqrt(.076-.0016*j*j)*2,.005,rubber)
       box(g,x0,h-.323,1.568,.127,.044,.02,0xd7b876)
     }
     box(g,x0,.588,1.18,.78,.05,.8,rubber)
   }
   for(const x0 of [side*2.1]){
     for(let j=-8;j<=8;j++)box(g,x0+j*.058,.862,2.001,.012,.341,.018,0x464550).rotation.x=-.35
   }
   for(const j of [1,2,3,4]){
     const x0=side*(j+.02)
     box(g,x0,.289,2.068,.013,.463,.01,0x4b2a24)
   }
 }
 for(const z of [foot-.15,foot+.15]){
  for(const y of [head-.135,head+.135])tube([-4.34,y,z],[4.34,y,z],.036,alu)
  for(let k=0;k<24;k++){
     const d=k%2?.135:-.135,x0=-4.2+k*.35
     tube([x0,head-d,z],[x0+.35,head+d,z])
  }
 }
 for(const y of [2.768,4.337])tube([-3.95,y,-1.36],[3.95,y,-1.36],.033,rubber)
 for(let j=-4;j<=4;j++)tube([j*.932,4.318,-1.365],[j*.932,4.835,-1.36],.012,wire)
 for(const x of [-4.13,-2.99,-.9,.9,3.1,4.13])tube([x,.03,2.065],[x,.536,2.065],.019,frame)
 box(g,0,.54,2.08,9.52,.053,.05,0x442b26)
 // Physical cable runs with a slack loop behind the microphone and the monitors.
 for(const pts of [
  [[.11,.61,1.16],[.54,.59,1.36],[.8,.59,1.13],[.52,.59,1],[.39,.59,1.39],[1.43,.59,1.58],[3.64,.59,.79]],
  [[-1.7,.59,1.5],[-2.65,.59,1.31],[-2.96,.59,.27],[-3.05,.59,.77],[-3.64,.59,.78]],
 ]){
  mesh(g,new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(...p))),50,.013,6,false),0,0,0,wire)
 }
}
