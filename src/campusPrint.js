import * as T from 'three'

// Small print on real panels. All notices are original in-world copy.
// This is also used by the storefront renderer, so the glyphs stay legible
// on Chinese Windows installations and the atlas can be packed after layout.
export function printed(width,height,draw,options={}){
 const canvas=document.createElement('canvas')
 canvas.width=width;canvas.height=height
 const ctx=canvas.getContext('2d')
 function fill(col,x=0,y=0,w=width,h=height){
  ctx.fillStyle=col;ctx.fillRect(x,y,w,h)
 }
 function text(copy,x,y,size,ink,weight=400,align='left',family='Microsoft YaHei',max=width){
  ctx.fillStyle=ink;ctx.font=weight+' '+size+'px "'+family+'","Microsoft YaHei",sans-serif'
  ctx.textAlign=align;ctx.textBaseline='middle';ctx.fillText(copy,x,y,max)
 }
 function line(points,ink,weight=1){
  ctx.beginPath();ctx.strokeStyle=ink;ctx.lineWidth=weight
  points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.stroke()
 }
 function circle(x,y,r,ink,weight=0){
  ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2)
  if(weight){ctx.lineWidth=weight;ctx.strokeStyle=ink;ctx.stroke()}else{ctx.fillStyle=ink;ctx.fill()}
 }
 draw({ctx,text,fill,circle,line,width,height})
 const map=new T.CanvasTexture(canvas)
 map.colorSpace=T.SRGBColorSpace;map.anisotropy=8
 map.name=options.name||'印刷品'
 return new T.MeshStandardMaterial({map,roughness:.707,metalness:.012,...options})
}
export function panel(parent,x,y,z,w,h,mat,angle=0,tilt=0){
 const geom=new T.PlaneGeometry(w,h)
 const node=new T.Mesh(geom,mat)
 node.name=mat.map.name
 node.receiveShadow=true
 node.position.set(x,y,z)
 node.rotation.order='YXZ'
 node.rotation.y=angle;node.rotation.z=tilt
 parent.add(node)
 return node
}
function bulletin({ctx,text,fill,line,circle}){
 const green='#15473e',orange='#a64229',grey='#3b4844',blue='#275467',paper='#f2f1e8'
 fill('#b3b7a9')
 // Glass-fronted notice case, its faded fabric back can be seen between pages.
 for(let j=0;j<1050;j+=3)fill('#e9eddc27',0,j,1460,1)
 function sheet(x,y,w,h,a,col,draw){
  ctx.save();ctx.translate(x,y);ctx.rotate(a)
  ctx.shadowBlur=5;ctx.shadowColor='#1f271d77';ctx.shadowOffsetY=4
  fill(col,0,0,w,h);ctx.shadowColor='transparent'
  ctx.beginPath();ctx.rect(0,0,w,h);ctx.clip()
  draw()
  for(const X of [19,w-19]){circle(X,13,5.2,'#515e5885');circle(X,11,4.6,'#d7d7c5');circle(X-1,10,1.5,'#fffdf7')}
  ctx.restore()
 }
 const body=(xs,x,y,size=17,lead=34)=>xs.forEach((s,i)=>text(s,x,y+i*lead,size,grey,400,'left','SimSun'))
 sheet(31,34,432,551,-.009,paper,()=>{
  text('教 学 楼 管 理 提 示',216,69,32,orange,700,'center','SimSun')
  line([[31,105],[401,105]],orange,3);line([[31,113],[401,113]],orange,1)
  body(['同学们好！','　　请按课表使用教室。课间休息时，','请放低交谈音量，在楼梯、走廊靠右行','走，给赶课的同学留出通道。','','　　请带走桌上物品。最后离开的同学','请关好门窗，关闭电扇和照明。','','　　谢谢大家的理解与配合！'],36,155,19,33)
  text('教学楼值班室',386,487,18,grey,400,'right','SimSun')
  circle(331,470,45,'#b64f3f91',2);text('★',331,471,35,'#b64f3f9c',500,'center')
 })
 sheet(492,30,404,557,.012,'#e9eee9',()=>{
  fill(green,0,0,404,101)
  text('文泰楼  /  课后自习',23,55,31,'#f7f4e8',700)
  text('STUDY SPACES',25,131,14,green,700,'left','Arial')
  ;[['01','先看门口课表','有课的教室请提前让座'],['02','请勿长期占座','贵重物品请随身带走'],['03','保持安静','接打电话请移步走廊'],['04','离开时请随手关灯','把整洁留给下一位同学']].forEach(([n,a,b],j)=>{
   const y=190+84*j;line([[23,y-27],[380,y-27]],'#93aca3',1.2)
   text(n,26,y+7,29,green,700);text(a,91,y-1,22,green,700);text(b,91,y+29,16,grey)
  })
  text('ZUEL    ·    WENTAI',24,527,13,green,700,'left','Arial')
 })
 sheet(930,49,443,634,-.017,'#204f56',()=>{
  const sky=ctx.createLinearGradient(0,8,311,633)
  sky.addColorStop(0,'#acc4ba');sky.addColorStop(.52,'#f7e6c2');sky.addColorStop(.6,'#e7caa0');sky.addColorStop(1,'#426975')
  ctx.fillStyle=sky;ctx.fillRect(0,0,443,634)
  circle(343,286,38,'#ee9463')
  for(let j=0;j<3;j++)for(let i=0;i<33;i++){
   const x=i*16-12,y=328-j*12+(i*i%17)
   circle(x,y,31+(i*23%11),['#8da699','#749386','#3a6962'][j])
  }
  fill('#547b7f',0,335,443,300)
  for(let i=0;i<119;i++){
   const x=i*183.73%429,y=338+(31*i)%254
   line([[x,y],[x+11+i%27,y-.5]],i%3?'#d9d8ba85':'#f7c58eac',1.8)
  }
  for(let i=0;i<8;i++){
   ctx.beginPath();ctx.arc(7+i*64,389,28,Math.PI,Math.PI*2)
   ctx.strokeStyle='#e0ceaa';ctx.lineWidth=9;ctx.stroke()
  }
  fill('#d2c39f',0,351,443,8)
  text('六月的',31,89,55,green,700,'left','KaiTi')
  text('南湖来信',26,163,72,green,700,'left','KaiTi')
  text('毕业季  /  校园摄影征集',32,232,22,green,700)
  text('留下你最舍不得的一段路。',30,553,24,'#f8f2da',500,'left','KaiTi')
  text('NANHU  /  06',31,600,15,'#f8f2da',700,'left','Arial')
 })
 sheet(36,615,392,397,.019,'#f1e0ac',()=>{
  text('寻 物 启 事',196,63,39,'#4a3e30',700,'center','KaiTi')
  body(['　　周二下午，在文泰楼一楼自习','时落下一把深蓝色折叠伞，伞柄上','挂着一只小橘猫。','　　如果捡到，麻烦放在值班室。','谢谢！'],32,134,20,36)
  text('一位忘带伞的同学',357,348,20,'#4d4238',500,'right','KaiTi')
 })
 sheet(473,628,418,384,-.018,'#ecebe2',()=>{
  text('自习与上课  /  常见问题',28,51,26,blue,700)
  fill(blue,26,86,363,3)
  body(['怎样查找下一节课的教室？','请核对个人课表和临时调课通知。','','哪里可以询问失物？','请前往一楼门厅值班室登记。','','雨天地滑，请注意脚下安全。'],27,129,19,33)
 })
 sheet(938,719,441,280,.009,paper,()=>{
  fill('#ae422d',0,0,11,280)
  text('请勿在楼内停放电动车',29,51,30,orange,700)
  body(['车辆请停放在楼前划线区域内，','留出坡道和消防通道。','离开时请带走随身物品。'],32,119,21,39)
 })
}
export function entryLettering(parent){
 const book=printed(1420,1060,bulletin,{name:'文泰楼公告栏 · 自习与六月摄影征集',roughness:.437})
 panel(parent,4.835,1.299,3.716,1.588,1.199,book)
 const head=printed(1250,122,({text,fill,line})=>{
  fill('#25493f');text('校 园 公 告 栏',52,62,62,'#f0ead9',600)
  text('CAMPUS  BULLETIN',1198,64,26,'#ced8c9',600,'right','Arial')
  line([[521,65],[857,65]],'#a0afa3',2)
 },{name:'公告栏 · 搪瓷顶标'})
 panel(parent,4.835,1.987,3.723,1.604,.143,head)
 const tile=printed(671,975,({text,fill,line,circle})=>{
  fill('#e9e7d9')
  const green='#174338',black='#253532'
  for(let i=0;i<2;i++)line([[18+i*9,18+i*9],[653-i*9,18+i*9],[653-i*9,957-i*9],[18+i*9,957-i*9],[18+i*9,18+i*9]],green,i?1:4)
  text('中南财经政法大学',335,142,60,green,600,'center','STXingkai')
  text('ZHONGNAN UNIVERSITY OF ECONOMICS AND LAW',335,205,18,green,700,'center','Arial')
  line([[75,256],[595,256]],green,3)
  text('文泰楼',335,401,160,black,700,'center','KaiTi')
  text('WENTAI  BUILDING',335,551,43,green,600,'center','Arial')
  line([[80,662],[590,662]],green,2)
  text('教 学 区 域',335,756,46,black,600,'center')
  text('请 保 持 安 静',335,843,37,green,500,'center')
 },{name:'文泰楼 · 南湖校区门牌',roughness:.352,metalness:.139})
 panel(parent,-4.355,1.827,3.042,.671,.975,tile)
 const exit=printed(775,283,({text,fill,line,circle})=>{
  fill('#0c6146');text('安全出口',470,99,111,'#ecfbe8',700,'center')
  text('E  X  I  T',465,211,60,'#def1df',700,'center','Arial')
  line([[80,213],[145,73],[187,141],[222,139]],'#f3fff5',23)
  line([[127,144],[171,184],[207,226]],'#f3fff5',23)
  circle(171,45,27,'#f3fff5');line([[26,250],[26,24],[111,24]],'#ecfff0',14)
 },{name:'门厅 · 安全出口',emissive:0xffffff,emissiveIntensity:.89})
 exit.emissiveMap=exit.map;panel(parent,0,3.476,-4.607,.824,.361,exit)
 const reminder=printed(192,192,({text,fill,circle})=>{
  fill('#a53623');circle(96,96,81,'#fff2dc',5);text('推',96,94,106,'#f8efdf',600,'center')
 },{name:'门把手 · 推'})
 for(const x of [-2.614,-2.169,2.615])panel(parent,x,1.803,1.027,.105,.105,reminder)
 const sign=printed(512,1016,({text,fill,line})=>{
  fill('#17463c');text('楼层索引',256,98,72,'#e4e5d5',700,'center')
  for(let i=0;i<5;i++){
   line([[45,207+i*148],[467,207+i*148]],'#bccbbb',2)
   text(5-i+'F',52,278+148*i,68,'#eed3a7',600)
   text(i===4?'门厅 · 值班室':'教室  /  走廊',190,278+148*i,41,'#eef2e3')
  }
 },{name:'东门 · 教学楼索引'})
 for(const x of [-3.556,3.556])panel(parent,x,2.053,-.816,.479,.953,sign)
 const fire=printed(568,168,({text,fill})=>{
  fill('#8f281f');text('消 火 栓',284,85,102,'#f5efe1',700,'center')
 },{name:'消防设施铭牌'})
 panel(parent,-2.771,1.837,-5.24,.658,.186,fire)
}

export function shelterPrint(shed){
 const board=printed(2304,204,({ctx,text,fill,line,circle})=>{
  fill('#1e453e')
  line([[8,8],[2296,8],[2296,196],[8,196],[8,8]],'#bccec0',4)
  line([[621,31],[621,170]],'#9bb6a9',2)
  for(let j=0;j<2;j++)circle(92+j*121,127,34,'#e4eee4',8)
  line([[92,127],[132,69],[157,127],[92,127],[181,80],[213,127],[166,56],[191,56]],'#e4eee4',7)
  line([[117,64],[147,64]],'#e4eee4',8)
  text('文泰楼',299,81,79,'#f0efe8',600)
  text('WENTAI',303,151,32,'#bdccbf',600,'left','Arial')
  text('非 机 动 车 停 车 区',735,82,76,'#f3f2e8',600)
  text('B I C Y C L E     P A R K I N G',743,151,27,'#c3d5c9',600,'left','Arial')
  line([[1688,35],[1688,169]],'#a0b9aa',2)
  text('请在白线内有序停放',1777,73,46,'#f6f0df',500)
  text('保持通道畅通',1777,135,39,'#dddcc5',400)
  for(let k=0;k<1852;k++){
   const y=(41.78*k)%200
   fill('rgba(37,34,19,'+(.043+.164*y/200)+')',((k*511.137)%2303),y,1.13+k%5,.4+k%2)
  }
 },{name:'文泰楼 · 非机动车雨棚搪瓷牌',roughness:.51,metalness:.057})
 panel(shed,0,2.906,2.137,4.886,.443,board)
}
