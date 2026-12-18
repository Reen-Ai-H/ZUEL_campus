import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {hour} from './finish.js'
import {foodPrints} from './catalogue.js'
import {detailMap} from '../surfaces.js'

const ivory='#f0e4c7',ink='#332720',red='#872819',gold='#e7bd6a'
const type='"Microsoft YaHei","PingFang SC",sans-serif'
const block='"SimHei","Microsoft YaHei",sans-serif'
const calligraphy='"STXingkai","KaiTi","STKaiti",serif'
const kaishu='"KaiTi","STKaiti",serif'
const han='拾味'
const divisions={
 lengmian:['东北','铁板现烤','现磕鸡蛋','辣度可选'],
 jianbing:['五谷','现摊现做','薄脆','鸡蛋'],
 tea:['茶屋','现煮珍珠','鲜奶','红茶'],
 malatang:['川味','自选鲜蔬','清汤','红汤'],
 youyu:['大连','铁板鲜烤','鲜鱿','洋葱'],
 shengjian:['手工','生煎出锅','鲜肉馅','焦脆底'],
 jitui:['炭火','蜜汁现烤','外焦里嫩','趁热吃'],
 meihuagao:['老式','铜模现烙','蜜豆','桂花'],
 bbq:['炭火','现点现烤','孜然','辣椒'],
 choudoufu:['长沙','外酥里嫩','蒜汁','辣椒'],
 shouzhuafan:['新疆','大锅焖制','羊肉','黄萝卜'],
 oufen:['江南','现冲现卖','桂花','红糖'],
 danroubao:['手工','热锅现烙','鸡蛋','鲜肉'],
 jijia:['铁板','现煎现拌','洋葱','香菜'],
 tudoupian:['酸辣','锅边现切','鲜香','酥脆'],
 eyichi:['干锅','热炒现做','鹅翅','洋葱'],
 jiangxiangbing:['土家','热锅刷酱','芝麻','葱花'],
 tiaopi:['重庆','炭火现烤','爽滑','香辣']
}
export function roofFor(id,n=0){
 if(id==='lengmian')return 'tarp'
 const options={tea:1,jianbing:2,youyu:0,malatang:1,shengjian:2,bbq:0,jitui:2,meihuagao:2,oufen:1}
 return ['tarp','boxroof','arch'][((options[id]??1)+n)%3]
}
function pigment(stall,serial=0){
 if(stall.custom)return new T.Color(stall.color)
 if(serial>=8){
  const vintage={tea:0x6c4233,jitui:0x9b5521,jianbing:0x475339,shengjian:0x512c27,malatang:0x72322a}
  if(vintage[stall.id])return new T.Color(vintage[stall.id])
 }
 const shades={lengmian:0x9e3125,jianbing:0xb26724,tea:0x247467,youyu:0x365374,bbq:0x285d51,
  jitui:0x8e3321,malatang:0xb73725,meihuagao:0xb2346a,shengjian:0x426454,danroubao:0xbc7738,jijia:0x8b3a24}
 return new T.Color(shades[stall.id]||stall.color)
}
export const counterTone=(stall,serial=0)=>'#'+pigment(stall,serial).getHexString()
export function signs(stall,canopy,serial=0,extras=[]){
 const hero=stall.id==='lengmian'
 const theme=pigment(stall,serial).lerp(new T.Color(0x514132),.125)
 const hot='#'+theme.getHexString()
 const plum=stall.id==='meihuagao',photo=foodPrints.get(stall.id)
 const light=!plum&&(canopy==='boxroof'||canopy==='arch'&&serial%2===1)
 const colour=light?hot:ivory,field=light?ivory:hot
 const special=divisions[stall.id]||[han,'现做现卖','本街','小吃']
 const canvas=document.createElement('canvas'),scale=hero||plum?1:.75
 canvas.width=2048*scale;canvas.height=1024*scale
 const ctx=canvas.getContext('2d')
 ctx.scale(scale,scale)
 ctx.textAlign='center';ctx.textBaseline='middle'
 function fill(h,x,y,w,d){ctx.fillStyle=h;ctx.fillRect(x,y,w,d)}
 function box(c,x,y,w,d,t=3){ctx.strokeStyle=c;ctx.lineWidth=t;ctx.strokeRect(x,y,w,d)}
 function print(s,c,x,y,h,w,face=type,weight=700,spacing=0,stroke=0){
   ctx.save();ctx.fillStyle=c;ctx.strokeStyle=c;ctx.lineWidth=stroke
   ctx.font=weight+' '+h+'px '+face
   ctx.translate(x,y)
   const letters=Array.from(String(s)),width=ctx.measureText(s).width+spacing*(letters.length-1)
   ctx.scale(Math.min(1,w/Math.max(1,width)),1)
   if(!spacing){
    if(stroke)ctx.strokeText(s,0,0)
    ctx.fillText(s,0,0)
   }else{
    let x=-width/2
    for(const char of letters){
     const advance=ctx.measureText(char).width
     if(stroke)ctx.strokeText(char,x+advance/2,0)
     ctx.fillText(char,x+advance/2,0);x+=advance+spacing
    }
   }
   ctx.restore()
 }
 // The three printed panels are separate surfaces with a single local atlas.
 // Artwork is regenerated from the current save and the actual menu prices.
 fill(field,0,0,2048,261)
 function picture(img,x,y,w,h){
  if(!img)throw Error('缺少档口印刷照片 '+stall.id)
  ctx.save();ctx.beginPath();ctx.roundRect(x,y,w,h,12);ctx.clip()
  const k=Math.max(w/img.naturalWidth,h/img.naturalHeight)
  const a=img.naturalWidth*k,b=img.naturalHeight*k
  ctx.drawImage(img,x+(w-a)/2,y+(h-b)/2,a,b);ctx.restore()
 }
 const face=hero||canopy==='arch'||serial%7===6?calligraphy:serial%3===1?type:block
 const stroke=face===calligraphy?4:1
 if(hero){
   for(const y of [13,238])fill(gold,18,y,2012,3)
   for(const x of [55,1727]){
    box(gold,x,39,267,175,4)
    box(gold,x+7,46,253,161,1.5)
   }
   print('东 北',ivory,188,99,85,226,kaishu,700)
   print('风 味',gold,188,170,46,211,kaishu,700,8)
   print(stall.name,ivory,1010,132,209,1277,face,400,115,stroke)
   print('现 烤',ivory,1861,99,85,232,kaishu)
   print('鲜 鸡 蛋',gold,1859,168,45,228,kaishu)
 }else{
   if(serial%3!==1){
    fill(colour,37,34,220,182)
    print(special[0],field,147,125,84,193,kaishu,700,4)
   }else{
    print(special[0],colour,149,107,84,217,kaishu,700,4)
    fill(colour,62,169,182,5)
   }
   print(stall.name,colour,1001,131,179,1322,face,face===calligraphy?400:800,49,stroke)
   for(let j=0;j<2;j++)print(special[1].slice(j*2,j*2+2),colour,1851,85+86*j,76,260,kaishu,700,13)
 }
 // Painted apron. Leave the centre generous for a single clear shop name.
 fill(hot,0,264,2048,460)
 const pale=light||serial%4===2
 const ground=pale?ivory:hot,front=pale?hot:ivory
 fill(ground,9,273,2030,442)
 box(front,25,289,1998,410,6)
 if(hero||canopy==='arch')box(front,38,302,1972,383,2)
 const dish=stall.menu[0]
 if(hero){
  print('烤 冷 面',front,889,504,287,1141,calligraphy,400,11,7)
  box(front,101,337,156,315,6)
  print('铁',front,180,417,122,144,kaishu);print('板',front,180,560,122,143,kaishu)
  print(dish[1],front,1659,507,311,278,'Georgia,serif',700)
  print('元',front,1854,437,81,106,kaishu);fill(front,1798,493,116,6);print('份',front,1854,551,79,109,kaishu)
 }else{
  if(plum||serial%5===1){
   fill('#98271e',10,269,2028,452);box('#e0be81',29,291,1989,409,3)
   print('便 民 服 务',ivory,1027,454,204,1596,type,800,39,2)
   print('BIAN   MIN   FU   WU',ivory,1032,619,55,1482,'Arial,sans-serif',600,28)
  }else if(serial%4!==0){
   const right=serial%3===2
   const cx=right?741:1296
   picture(photo,right?1398:62,319,579,348)
   print(stall.name,front,cx,439,184,1169,face,face===calligraphy?400:800,28,stroke)
   fill(front,cx-493,557,986,3)
   print(special[2]+'  ·  '+special[3],front,cx,613,76,926,kaishu,600,14)
  }else{
   print(stall.name,front,1016,494,201,1185,face,face===calligraphy?400:800,41,stroke)
   for(const [j,x]of [211,1836].entries()){
    box(front,x-133,390,266,203,4)
    print(special[2+j],front,x,491,72,219,kaishu,700,3)
   }
  }
 }
 // Duplex menu on a spring clip. The small panel on the right is a kitchen chit.
 const code=stall.id
 const options={tea:'cafe',jitui:'grill',jianbing:'chalk',youyu:'kraft',meihuagao:'plum',
   bbq:'chalk',shengjian:'kraft',malatang:'pot',choudoufu:'pot',tudoupian:'kraft',eyichi:'pot',
   danroubao:'chalk',shouzhuafan:'cafe',oufen:'cafe',jijia:'grill',jiangxiangbing:'kraft',tiaopi:'grill'}
 const style=hero?'chit':serial>=8?({tea:'kraft',jitui:'chalk',jianbing:'grill',shengjian:'chit',malatang:'chit'})[code]||options[code]:options[code]
 const all=stall.menu.slice(0,2)
 const single=all.length<2
 function inkline(x1,y1,x2,y2,color,w,seed){
  ctx.beginPath()
  for(let i=0;i<=40;i++){
   const f=i/40,dx=x1+(x2-x1)*f,dy=y1+(y2-y1)*f
   ctx.lineTo(dx+Math.cos(i*.714+seed)*.74,dy+Math.sin(i*.563+seed)*1.83+1.08*Math.sin(i*1.68))
  }
  ctx.lineWidth=w;ctx.strokeStyle=color;ctx.stroke()
 }
 function write(text,x,y,w,size,col,angle){
   let x0=x-w/2
   const chars=Array.from(text),dw=w/chars.length
   for(const [j,ch]of chars.entries()){
    ctx.save();ctx.translate(x0+(j+.5)*dw,y+Math.sin(j*3.91+serial)*3.9)
    ctx.rotate(angle+.052*Math.sin(j*41.021+serial))
    print(ch,col,0,0,size*(1+.034*Math.sin(j*14+4)),dw*1.185,calligraphy,400,0,1.8)
    ctx.restore()
   }
 }
 const unit=(s)=>/串/.test(s)?'串':/茶|冰沙/.test(s)?'杯':/鸡腿|鸡翅|蛋肉堡|梅花糕/.test(s)?'个':'份'
 if(style==='chalk'){
   fill('#845633',0,728,760,296);fill('#263c35',12,740,736,272)
   box('#c0986d',5,733,749,284,3)
   for(let i=0;i<48;i++){
    const y=752+(i*93)%232
    inkline(27+147*Math.cos(i),y,611+125*Math.cos(i*4.71),y+14*Math.sin(i),'rgba(210,224,186,.025)',3+7*Math.cos(i)**2,i)
   }
   const yellow='#f6c66d'
   for(const [i,[name,price]] of all.entries()){
     const y=single?851:814+119*i
     write(name,265,y,Math.min(431,name.length*(single?103:89)),single?112:89,'#f0e9ca',-.043)
     write(price+'元',591,y,182,single?111:84,yellow,.024)
     if(i===0&&!single)inkline(51,873,698,872,'#b6b08a',1.9,serial)
   }
   if(single){
    inkline(102,915,665,909,yellow,3,serial)
    print(special[1]+'　'+special[2],'#e3d9bd',382,960,39,521,kaishu,500,12)
   }
 }else if(style==='pot'||style==='grill'){
   const mark=style==='pot'?'#a0301c':'#801d17'
   fill(mark,0,728,760,296);box('#d9a458',12,741,735,270,3)
   for(const [i,[name,price]]of all.entries()){
    const y=single?889:817+113*i
    print(name,ivory,269,y,single?112:78,421,block,800,single?14:3)
    print(price,'#ffc861',551,y-2,single?149:94,151,'Arial,sans-serif',800)
    print('元',ivory,666,y-.6,51,64,kaishu,700)
   }
   if(!single)fill('#c28341',44,871,666,2)
   else print(special[1],gold,377,784,42,564,kaishu,700,18)
 }else if(style==='cafe'||style==='plum'){
   const brand=style==='plum'?'#973751':hot
   fill('#eadcbf',0,728,760,296)
   fill(brand,0,728,150,296)
   for(let j=0;j<2;j++)print(special[0].slice(j,j+1),ivory,76,816+j*106,82,129,kaishu,700)
   for(const [i,[name,price]]of all.entries()){
     const y=single?861:819+106*i
     print(name,brand,359,y,single?78:64,348,type,700,3)
     print(price,ink,612,y-3,single?105:79,129,'Georgia,serif',700)
     print('元',ink,701,y+4,43,45,kaishu,600)
   }
   if(single)print(special[1],ink,448,953,43,482,kaishu,500,13)
   else fill(brand,181,871,531,2)
 }else if(style==='kraft'){
   fill('#caa876',0,728,760,296)
   for(let i=0;i<12;i++)fill('rgba(101,49,16,.121)',0,741+i*24,760,1)
   for(const [i,[name,price]]of all.entries()){
    const y=single?872:819+107*i
    write(name,254,y,Math.min(421,name.length*(single?99:82)),single?111:81,ink,-.049)
    ctx.save();ctx.translate(596,y);ctx.rotate(-.052)
    print(price+'元',red,0,0,single?115:81,187,kaishu,800,2,1.6)
    ctx.restore()
    inkline(504,y+48,692,y+45,red,3,serial)
   }
   if(single)print(special[0]+'　'+special[1],ink,358,970,38,523,kaishu,600,11)
   for(const x of [5,609]){
     ctx.save();ctx.translate(x+75,760);ctx.rotate(x===5?-.35:.35)
     fill('rgba(238,219,165,.37)',-77,-16,152,32)
     ctx.restore()
   }
 }else{
   fill('#e9dac0',0,728,760,296)
   box(red,10,737,736,275,4)
   print(hero?'今日价目':special[1],red,378,781,50,429,kaishu,700,11)
   fill(red,42,820,668,3)
   for(const [i,[name,price]] of all.entries()){
    const y=874+i*84
    print(name,ink,256,y,66,439,kaishu,700,2)
    print(price+'元/'+unit(name),red,590,y,63,239,kaishu)
   }
   if(single)print(hero?'不辣　微辣　中辣':special[2]+'　'+special[3],ink,375,956,52,646,kaishu,400,7)
 }
 fill('#e6d7ac',770,728,592,296)
 print('西苑　'+stall.name,ink,1064,774,45,528,kaishu,700,8)
 for(let i=0;i<4;i++)fill('#907d5e',795,828+i*46,544,1.4)
 print('鸡蛋　 葱花　 香菜',ink,1057,860,33,499,kaishu,500,6)
 print('微辣　  不辣　  中辣',red,1064,913,32,502,kaishu,500,2)
 print('取 餐 联',ink,1050,978,26,420,block,400,8)
 fill('#dfd1ae',1371,728,677,296)
 for(const [i,t] of ['油','醋','酱','辣'].entries()){
  const x=1375+167*i
  box(red,x+5,741,151,261,5)
  print(t,ink,x+79,878,116,142,kaishu,600)
 }
 if(plum){
  fill('#b12a61',761,727,1287,297)
  const photos=['meihuagao2','meihuagao','meihuagao3','meihuagao2','meihuagao']
  for(let j=0;j<photos.length;j++){
   const x=775+j*213
   picture(foodPrints.get(photos[j]),x,742,204,258)
   box('#ecd7a3',x+1,743,202,256,4)
  }
  fill('#f0e0bd',1851,734,189,284)
  print('手做糕点',red,1946,767,31,172,kaishu)
  for(const [j,entry]of stall.menu.entries()){
   const y=817+86*j
   print(entry[0],ink,1945,y,30,171,kaishu)
   print(entry[1]+' 元',red,1945,y+39,32,161,kaishu)
  }
  print('趁热吃',ink,1946,989,23,155,kaishu)
 }
 // Diffuse staining and a vertical light falloff from the internal tube.
 const map=new T.CanvasTexture(canvas)
 map.colorSpace=T.SRGBColorSpace;map.anisotropy=8
 const m=new T.MeshStandardMaterial({map,metalness:.071,roughness:.596,side:T.DoubleSide})
 m.name='西苑小摊 · '+stall.name+' · 灯片、烤漆与菜单'
 m.userData.ownsCartMap=true
 m.onBeforeCompile=s=>{
  s.uniforms.wear={value:detailMap('cook_satin.webp')};s.uniforms.duskHour=hour
  s.vertexShader='attribute vec2 printing;varying vec2 raised;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n raised=printing;')
  s.fragmentShader='uniform sampler2D wear;uniform float duskHour;varying vec2 raised;\n'+s.fragmentShader.replace('#include <emissivemap_fragment>',`
    #include <emissivemap_fragment>
    vec2 uv=vMapUv*vec2(2.714,1.569);
    vec3 grime=texture2D(wear,uv).rgb;
    float roll=abs(raised.y-.5);
    float border=1.-smoothstep(.0,.047,.5-roll);
    float tooth=smoothstep(.62,.946,grime.b)*(.42+border*.46);
    diffuseColor.rgb*=.785+grime.r*.227-.083*grime.g-.142*border;
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.347,.271,.159),.471*tooth);
    totalEmissiveRadiance+=raised.x*diffuseColor.rgb*(.331+duskHour*1.563)*(.876+.228*exp(-24.*roll*roll));
    diffuseColor.rgb*=1.-duskHour*.281*raised.x;
  `)
 }
 m.customProgramCacheKey=()=> 'hawker-apron-1'
 const panels=[]
 function faceAt(x,y,z,w,h,ry,rx,px,py,pw,ph,b=0,rz=0){
  const g=new T.PlaneGeometry(w,h)
  g.applyMatrix4(new T.Matrix4().makeRotationFromEuler(new T.Euler(rx,ry,rz,'YXZ')))
  g.translate(x,y,z)
  const uv=g.attributes.uv,light=[]
  for(let i=0;i<4;i++){
   const s=uv.getX(i),t=uv.getY(i)
   light.push(b,t);uv.setXY(i,(px+s*pw)/2048,1-(py+(1-t)*ph)/1024)
  }
  g.setAttribute('printing',new T.Float32BufferAttribute(light,2))
  panels.push(g)
 }
 const [w,h]=({tarp:[2.615,.318],boxroof:[2.703,.282],arch:[2.509,.344]})[canopy]
 faceAt(0,2.337-h*.5,-1.141,w-.034,h-.028,Math.PI,0,6,5,2036,247,.832)
 faceAt(0,.576,-.9713,2.313,.518,Math.PI,0,6,269,2036,447,.019)
 faceAt(-.749,1.351,-.9086,.637,.241,Math.PI,0,4,732,749,288,.031)
 faceAt(-.749,1.351,-.8994,.637,.241,0,0,4,732,749,288,.008)
 if(extras.includes('attic')){
  for(const s of [-1,1])faceAt(s*1.406,2.137,-.215,1.761,.289,s*Math.PI/2,0,7,5,2034,245,.68)
 }
 if(plum){
  faceAt(0,2.522,-1.1317,2.671,.342,Math.PI,0,769,732,1075,283,.63)
  faceAt(.977,1.601,-1.0828,.393,.735,Math.PI,0,1855,735,183,280,.045)
  faceAt(.977,1.601,-1.0711,.393,.735,0,0,1855,735,183,280,.021)
 }
 if(hero){
  faceAt(.849,.93151,-.479,.136,.077,-.096,-Math.PI/2,777,735,575,281)
  for(const [x,z,j]of [[-.493,-.702,0],[-.577,-.711,1],[-.663,-.738,3],[.476,-.717,2],[.555,-.711,0],[.647,-.737,1]]){
   faceAt(x,.985,z+.03341,.038,.057,0,0,1376+167*j,733,162,275)
  }
 }
 const geo=mergeGeometries(panels)
 for(const g of panels)g.dispose()
 const printMesh=new T.Mesh(geo,m)
 printMesh.receiveShadow=true
 printMesh.name=stall.name+' · 经营价目'
 return printMesh
}
