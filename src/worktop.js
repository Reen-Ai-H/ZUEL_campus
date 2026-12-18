import * as T from 'three'
import {noodleCounter} from './griddle/worktop.js'
import {crust,mist,soup} from './flavour.js'
import {surface,contact} from './surfaces.js'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

// Coordinates are in metres, from inside the cart. The customer stands along -Z.
export function worktop(r,root,theme,stall){
 if(r.id==='lengmian')return noodleCounter(r,root,theme,stall)
 const metal='#919b98',ivory='#fff1d0',black='#252933',walnut='#8c4b2e'
 const tea=r.style==='tea',pan=['iron','grill'].includes(r.style),bowl=['fry','pot','brew'].includes(r.style)
 const objects=[],anchors={},mats=new Map(),geos=new Set(),maps=[]
 function group(o,x=0,y=0,z=0){
  const b=new T.Group();b.position.set(x,y,z);o.add(b);return b
 }
 function mat(c){
  if(c.isMaterial)return c
  if(!mats.has(c)){
   const steel=c===metal||c==='#505864'
   mats.set(c,new T.MeshStandardMaterial({color:c,roughness:steel?.245:c==='#a73215'?.3:.61,metalness:steel?.68:0,envMapIntensity:steel?1.32:1}))
  }
  return mats.get(c)
 }
 function create(o,g,c,x,y,z){
  geos.add(g)
  const m=new T.Mesh(g,mat(c));m.castShadow=m.receiveShadow=true;m.position.set(x,y,z);o.add(m);return m
 }
 const box=(o,c,x,y,z,w,h,d,s=0)=>create(o,s?new RoundedBoxGeometry(w,h,d,1,s):new T.BoxGeometry(w,h,d),c,x,y,z)
 const cyl=(o,c,x,y,z,a,h,b=a,n=24)=>create(o,new T.CylinderGeometry(a,b,h,n),c,x,y,z)
 const ball=(o,c,x,y,z,a,b,d)=>{const m=create(o,new T.SphereGeometry(1,12,8),c,x,y,z);m.scale.set(a,b,d);return m}
 const ring=(o,c,x,y,z,a,t)=>{const m=create(o,new T.TorusGeometry(a,t,6,32),c,x,y,z);m.rotation.x=Math.PI/2;return m}
 const glow=new T.MeshBasicMaterial({color:0xffebbd,toneMapped:false})
 const {normalMap:ironNormal,roughnessMap:ironRough}=surface('metal_plate_02',.3)
 const steel=mat(metal)
 steel.roughnessMap=ironRough;steel.normalMap=ironNormal
 steel.normalScale.set(.25,.25)
 steel.roughness=.45
 const oak=new T.MeshStandardMaterial({...surface('oak_veneer_01',.45),color:'#e9cba7',roughness:.81})
 const enamel=new T.MeshStandardMaterial({color:'#4a4643',roughness:.52,metalness:.55,normalMap:ironNormal,roughnessMap:ironRough,normalScale:new T.Vector2(.36,.36)})
 const oil=new T.MeshStandardMaterial({color:0xe8a651,roughness:.139,transparent:true,depthWrite:false,opacity:.36})
 const cooked=new T.MeshStandardMaterial({color:r.color,map:crust(),bumpMap:crust(),bumpScale:.0011,roughness:.41})
 const broth=new T.MeshStandardMaterial({map:soup(),color:r.style==='pot'?'#c64417':r.style==='brew'?'#e2b485':'#e99739',roughness:.21})
 const lacquer=new T.MeshStandardMaterial({color:r.sweet?'#cd8040':'#a42610',roughness:.21})
 const yolk=new T.MeshStandardMaterial({color:'#ffae12',roughness:.19})
 const cream=new T.MeshStandardMaterial({color:'#fff0bd',roughness:.43})
 const disposable=[glow,enamel,oil,cooked,oak,broth,lacquer,yolk,cream]
 // Only join immobile parts within a single clickable object. Keep all rig pivots.
 function batch(o){
  const byMat=new Map()
  for(const m of [...o.children]){
   if(!m.isMesh)continue
   m.updateMatrix()
   if(!byMat.has(m.material))byMat.set(m.material,[])
   const g=m.geometry.index?m.geometry.toNonIndexed():m.geometry.clone()
   byMat.get(m.material).push(g.applyMatrix4(m.matrix))
   m.removeFromParent()
  }
  for(const [c,list]of byMat){
   const g=mergeGeometries(list)
   create(o,g,c,0,0,0)
   list.forEach(item=>item.dispose())
  }
 }
 function placard(o,title,x,y,z,w,h,bg,fg){
  const cv=document.createElement('canvas');cv.width=640;cv.height=Math.floor(640*h/w)
  const c=cv.getContext('2d')
  c.fillStyle=bg;c.fillRect(0,0,640,cv.height)
  c.fillStyle=fg;c.font='bold '+Math.floor(Math.min(cv.height*.68,550/title.length))+'px Microsoft YaHei'
  c.textAlign='center';c.textBaseline='middle';c.fillText(title,320,cv.height/2,595)
  const map=new T.CanvasTexture(cv);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;maps.push(map)
  const m=new T.MeshBasicMaterial({map,toneMapped:false});disposable.push(m)
  return create(o,new T.PlaneGeometry(w,h),m,x,y,z)
 }
 function station(code,x,z,lift=.91,anchor=.12){
  const o=group(root,x,lift,z)
  o.userData.action=code
  anchors[code]=new T.Vector3(x,lift+.012,z+anchor)
  objects.push(o)
  return o
 }
 const counter=group(root)
 box(counter,theme,0,.435,-.22,3.17,.84,1.49,.045)
 box(counter,metal,0,.871,-.22,3.31,.065,1.61,.027)
 box(counter,oak,0,.909,-.21,3.26,.034,1.52,.017)
 for(let k=-5;k<=5;k++)box(counter,'#533521',k*.3,.927,-.21,.002,.002,1.51)
 for(const s of [-1,1])for(let i=0;i<7;i++)cyl(counter,metal,s*1.585,.929,-.862+i*.215,.01,.006)
 box(counter,metal,0,.96,-.952,3.25,.13,.053,.02)
 box(counter,walnut,0,1.035,-.966,3.31,.035,.084,.014)
 for(const s of [-1,1]){
  box(counter,theme,s*1.48,1.6,-.88,.058,1.64,.056,.012)
  box(counter,metal,s*1.48,1.03,-.88,.081,.25,.083)
  box(counter,theme,s*1.48,1.94,-.87,.076,.07,1.83)
  cyl(counter,black,s*1.21,2.19,-.85,.009,.45)
  cyl(counter,theme,s*1.21,2.006,-.85,.052,.103,.111)
  ball(counter,glow,s*1.21,1.954,-.85,.055,.064,.055)
  for(let j=0;j<3;j++){
   const X=s*(1.1+j*.13)
   cyl(counter,[walnut,'#994030','#e7b44f'][j],X,1.076,-.68,.05,.295,.059)
   cyl(counter,ivory,X,1.236,-.68,.022,.051,.05)
   cyl(counter,'#a83d2e',X,1.29,-.68,.006,.071,.018)
   cyl(counter,ivory,X,1.1,-.68,.051,.07,.055)
  }
  for(let i=0;i<7;i++){
   const x=s*(.13+i*.158)
   const h=2.055+.088*x*x
   cyl(counter,black,x,h+.078,-.955,.007,.155)
   ball(counter,glow,x,h,-.955,.028,.04,.028)
  }
 }
 box(counter,theme,0,2.298,-.93,3.29,.31,.081,.016)
 box(counter,ivory,0,2.16,-.92,3.33,.028,.11)
 for(let j=-8;j<=8;j++)box(counter,j%2?theme:ivory,j*.19,2.48,-.29,.19,.083,1.77,.02)
 for(const s of [-1,1]){
   box(counter,'#3c3028',s*.87,1.94,-.89,.48,.145,.024,.01)
   placard(counter,s<0?r.dish+'  ¥'+r.price:'西 苑  ·  现 做',s*.87,1.94,-.875,.456,.132,'#332b26','#ffe3a7')
 }
 batch(counter)
 contact(root,0,.93,-.316,1.17,1.004,.68,.44)
 for(const s of [-1,1]){
   contact(root,s*.568,.931,.343,.518,.319,.66,.56)
   contact(root,s*1.18,.931,-.68,.66,.47,.48,.91)
 }
 function ingredient(o,key,onPan=false){
  const text=r[key],main=key==='base',g=group(o)
  if(key==='spice'){
   if(onPan){
    for(let i=0;i<46;i++){
     const u=i/45
     if(/面|皮|饼/.test(r.base)){
       const x=Math.sin(u*19)*.187,z=(u-.5)*.284
       const dot=ball(g,lacquer,x,.002,z,.032,.003,.009)
       dot.rotation.y=-.06*Math.cos(u*19)
     }else{
       const x=.13*Math.cos(i*2.4)*Math.sqrt(u),z=.12*Math.sin(i*2.4)*Math.sqrt(u)
       ball(g,lacquer,x,.002,z,tea?.006:.014,.004,.009)
     }
    }
   }else{
    cyl(g,'#6d3421',0,.047,0,.105,.08,.079)
    cyl(g,r.sweet?'#dba14d':'#a73215',0,.09,0,.097,.012)
    for(let i=0;i<27;i++)ball(g,i%2?'#e6883d':'#ffdf8b',.077*Math.sin(i*14)*Math.cos(i),.098,.079*Math.sin(i*3),.004,.004,.006)
    box(g,metal,.116,.133,.016,.175,.012,.023).rotation.z=.39
   }
  }else if(text==='鸡蛋'){
   if(onPan){
    ball(g,cream,.01,.014,.005,.159,.009,.117)
    for(let k=0;k<17;k++){
      const a=k*2.4
      ball(g,cream,.123*Math.cos(a),.013,.084*Math.sin(a),.046+.017*Math.sin(3*a),.008,.035+.01*Math.sin(5*a))
      ball(g,'#fecea0',.14*Math.cos(a),.01,.093*Math.sin(a),.039,.005,.033)
      for(let j=0;j<3;j++){
       const p=a+j*.127
       const size=.0035+.002*Math.sin(14*p)
       ball(g,'#fff8d9',.132*Math.cos(p),.021,.091*Math.sin(p),size,size*.63,size)
      }
    }
    ball(g,yolk,-.016,.032,.008,.056,.024,.051)
    ball(g,'#fff5c1',-.046,.052,.009,.014,.002,.007)
   }else for(let i=0;i<6;i++){
    const x=i%3*.107-.107,z=Math.floor(i/3)*.119-.059
    cyl(g,'#aa8b6a',x,.018,z,.054,.029,.037)
    ball(g,i%2?'#e5a873':'#ffe2b1',x,.068,z,.047,.062,.049).rotation.x=.16*Math.sin(i*3)
   }
  }else if(onPan&&tea&&key!=='herb'){
   const tint=main?'#85412b':'#f7e5b9'
   cyl(g,tint,0,main?.044:.035,0,main?.113:.116,main?.088:.07,main?.097:.113,48)
   if(!main){
     ring(g,ivory,0,.07,0,.113,.003)
     for(let k=0;k<36;k++)ball(g,'#fff3dc',.1*Math.cos(k),.068,.105*Math.sin(k),.009,.006,.01)
   }
  }else if(onPan&&['热水','清水','蜜汁','蒜汁','香醋','油刷','酱料'].includes(text)){
    for(let k=0;k<19;k++){
      const u=k/19
      ball(g,text==='清水'||text==='热水'?'#ffdfac':lacquer,Math.sin(u*13)*.107,.003,(u-.5)*.208,.036,.003,.011)
    }
  }else if(tea&&key!=='herb'||['热水','清水','蜜汁','蒜汁','香醋','油刷','酱料'].includes(text)){
    const col=main?'#9e4e1b':text==='鲜奶'?'#fff3ce':'#ca8733'
    cyl(g,metal,0,.101,0,.1,.2,.087)
    cyl(g,col,0,.205,0,.094,.01,.088)
    ring(g,metal,0,.211,0,.097,.006)
    box(g,metal,.101,.134,0,.05,.112,.034,.009)
    cyl(g,ivory,0,.08,0,.091,.056)
  }else if(text==='珍珠'){
   if(!onPan)cyl(g,'#dfa35b',0,.054,0,.118,.106,.082)
   for(let i=0;i<31;i++)ball(g,'#321c1a',Math.sin(i*1.7)*.087*Math.cos(i),onPan?.012:.107+.008*Math.sin(i),Math.cos(i*4)*.081,.018,.017,.018)
  }else if(/孜然|芝麻|桂花/.test(text)){
    if(!onPan)cyl(g,walnut,0,.036,0,.127,.064,.104)
    if(!onPan)cyl(g,text==='孜然'?'#916134':'#d39833',0,.072,0,.12,.011)
    for(let i=0;i<113;i++){
      const t=Math.sqrt(i/113)
      const x=(onPan?.14:.106)*Math.cos(i*9)*t,z=(onPan?.129:.108)*Math.sin(i*9)*t
      ball(g,text==='芝麻'?'#f7deaa':text==='孜然'?i%2?'#62401c':'#aa7024':'#ffd314',x,onPan?.003:.078,z,.0035,.002,.0075).rotation.y=i
    }
  }else if(key==='herb'||/洋葱|青菜|馅|豆沙|胡萝卜/.test(text)){
    const cols=/芝士|桂花|薄脆|芝麻|胡萝/.test(text)?['#f8af2a','#ffde81']:/洋葱|馅|豆沙/.test(text)?['#9b4666','#f2afa0']:['#469432','#9cca49']
    for(let i=0;i<42;i++){
      const m=box(g,cols[i%2],Math.cos(i*.6)*Math.sin(i*1.4)*.15,onPan?.012:.037+.032*Math.sin(i),.094*Math.sin(i*3.4),onPan?.027:.035,.007,.019)
      m.rotation.set(i*.3,i*.78,i*.42)
    }
  }else if(text==='羊肉串'){
    for(const x of [-.091,0,.091]){
      box(g,ivory,x,.036,.019,.009,.008,.36)
      for(let j=0;j<4;j++)box(g,onPan?cooked:j===2?'#ffbe8b':'#b34128',x,.04,-.12+.061*j,.069,.063,.061,.016).rotation.y=j
    }
  }else if(text==='土豆片'){
    for(let i=0;i<17;i++){
     const m=cyl(g,onPan?cooked:'#f5dc92',Math.cos(i*2.4)*.101,.024+.005*i,Math.sin(i*2.4)*.086,.062,.009)
     m.rotation.set(Math.sin(i*7)*.21,i,.12)
    }
  }else if(text==='羊肉'){
   for(let i=0;i<14;i++)box(g,onPan?cooked:'#c56452',Math.cos(i*1.2)*.12,.022+i*.004,Math.sin(i*1.2)*.076,.06,.041,.055,.013).rotation.y=i
  }else if(text==='鸡腿'||text==='鹅翅'||text==='鸡架'){
    box(g,ivory,.104,.052,0,.172,.039,.043,.012)
    ball(g,onPan?cooked:'#e49368',-.035,.068,0,.124,.078,.095)
  }else if(text==='鱿鱼'){
    for(let j=0;j<5;j++)ring(g,onPan?cooked:'#ffe2ca',-.116+.057*j,.024,0,.048,.014)
    for(let j=0;j<7;j++)box(g,'#dda38e',-.093+j*.032,.02,.084,.015,.023,.13).rotation.y=(3-j)*.13
  }else if(/面皮|苕皮|饼皮/.test(text)){
   for(let j=0;j<(onPan?1:5);j++)box(g,onPan?cooked:'#ffe096',0,.012+j*.014,0,onPan?.467:.299,.016,onPan?.32:.205,.007).rotation.y=j*.04
   for(let j=-16;j<=16;j++)box(g,onPan?cooked:'#ffdc92',j*(onPan?.0137:.0088),onPan?.021:.078,0,.005,.004,onPan?.314:.19).rotation.y=.004*Math.sin(j)
  }else if(/米浆|糊|藕粉|大米/.test(text)){
   if(!onPan)cyl(g,'#c2d4d1',0,.04,0,.126,.079,.095)
   cyl(g,onPan?cooked:'#ffdf9e',0,onPan?.019:.084,0,onPan?.182:.115,.028)
  }else for(let i=0;i<6;i++){
    const x=i%3*.101-.1,z=Math.floor(i/3)*.104-.05
    if(/包|土豆/.test(text))ball(g,onPan?cooked:'#ffde88',x,.04,z,.053,.046,.055)
    else box(g,onPan?cooked:'#ffe7bb',x,.045,z,.092,.087,.091,.013)
  }
  batch(g)
  return g
 }
 const servings={}
 for(const [key,x,z] of [['base',-.83,-.584],['pair',-.766,-.073],['herb',.83,-.584],['spice',.766,-.073]]){
   const o=station(key,x,z,.935,.123)
   anchors[key].y=1.045
   box(o,metal,0,.036,0,.454,.078,.39,.033)
   box(o,'#bdc9bf',0,.079,0,.446,.02,.387,.01)
   box(o,'#86877b',0,.084,0,.417,.012,.363,.005)
   for(const s of [-1,1]){
     box(o,metal,s*.209,.09,0,.013,.022,.377,.005)
     box(o,metal,0,.09,s*.179,.424,.022,.015,.006)
   }
   batch(o)
   contact(root,x,.93,z,.574,.518,.72,.51)
   contact(o,0,.089,z*.001,.43,.34,.57,.96)
   const m=ingredient(o,key);m.position.y=.088
   servings[key]=m
 }
 const panRoot=station('pan',0,-.316,.933,.398)
 box(panRoot,black,0,.049,0,.96,.102,.812,.038)
 box(panRoot,metal,0,.095,0,.954,.022,.823,.01)
 box(panRoot,enamel,0,.111,0,.923,.022,.795,.01)
 if(r.style==='grill'){
  for(let j=-8;j<=8;j++)box(panRoot,metal,j*.05,.139,0,.011,.022,.701)
 }else if(pan){
  for(const s of [-1,1])box(panRoot,metal,s*.45,.144,0,.024,.062,.791)
  box(panRoot,metal,0,.144,-.38,.897,.062,.024)
  for(let i=0;i<63;i++){
     const a=i*15.7,x=.348*Math.sin(i*2.4),z=.302*Math.cos(i*2.41)
     ball(panRoot,oil,x,.124,z,.003+i%5*.003,.001,.002+.002*(i%4)).rotation.y=a
  }
 }else if(bowl){
  cyl(panRoot,metal,0,.206,0,.32,.166,.244)
  ring(panRoot,'#ded8ce',0,.293,0,.315,.014)
  for(const k of [-1,1])box(panRoot,black,k*.364,.24,0,.128,.048,.093,.012)
  cyl(panRoot,broth,0,.292,0,.304,.008,.302,48)
 }else if(tea){
  cyl(panRoot,metal,0,.14,0,.272,.051)
  ring(panRoot,ivory,0,.17,0,.211,.01)
 }else {
  cyl(panRoot,enamel,0,.151,0,.34,.08)
  ring(panRoot,metal,0,.198,0,.34,.014)
 }
 batch(panRoot)
 const pilot=box(panRoot,glow,0,.071,.411,.21,.024,.01)
 const level=bowl?.29:tea?.17:pan?(r.style==='grill'?.148:.124):.193
 const food=group(panRoot,tea?.113:0,level,0)
 const base=ingredient(food,'base',true),pair=ingredient(food,'pair',true),herb=ingredient(food,'herb',true),spice=ingredient(food,'spice',true)
 const isEgg=r.pair==='鸡蛋',shallow=/面皮|苕皮|饼皮|杂粮糊/.test(r.base)
 const relief=shallow?.027:r.base==='鸡腿'||r.base==='鹅翅'||r.base==='鸡架'?.124:r.base==='鸡蛋'?.061:tea?.16:r.style==='grill'?.074:.09
 pair.position.y=isEgg?.022:tea?.086:/洋葱|青菜|土豆|羊肉/.test(r.pair)?.047:relief
 herb.position.y=relief+.004;spice.position.y=relief+.001
 if(tea){
  ring(food,metal,0,.184,0,.121,.005)
  const glass=new T.MeshStandardMaterial({color:0xadf7ff,transparent:true,roughness:.15,opacity:.135,depthWrite:false})
  disposable.push(glass)
  const vessel=create(food,new T.CylinderGeometry(.123,.098,.18,42,1,true),glass,0,.094,0)
  vessel.castShadow=false
  herb.position.y=.16;spice.position.y=.152
 }
 const lid=group(panRoot,0,level,0)
 if(r.style==='bake'){
   cyl(lid,metal,0,.144,0,.27,.054,.34)
   ring(lid,metal,0,.115,0,.33,.013)
   cyl(lid,black,0,.2,0,.057,.072,.037)
   batch(lid)
 }
 const bubbles=[]
 if(bowl)for(let i=0;i<25;i++){
   const m=ball(panRoot,oil,.21*Math.cos(7*i),level,.209*Math.sin(7*i),.015,.012,.015)
   bubbles.push(m)
 }
 const tool=station('tool',-.568,.343,.944,.098)
 box(tool,walnut,0,.017,0,.395,.033,.215,.014)
 const utensil=group(tool,0,.044,0)
 if(tea){
   cyl(utensil,metal,0,.078,0,.081,.155,.068)
   cyl(utensil,black,0,.183,0,.045,.051,.074)
   ring(utensil,metal,0,.114,0,.078,.007)
 }else if(bowl){
   box(utensil,metal,-.052,.035,0,.259,.011,.013)
   box(utensil,black,-.128,.035,0,.099,.025,.027,.005)
   if(r.style==='brew'){
     ball(utensil,metal,.084,.036,0,.066,.012,.044)
   }else{
    ring(utensil,metal,.095,.038,0,.086,.004)
    for(let i=-6;i<=6;i++){
      const u=i*.013,l=Math.sqrt(.086**2-u*u)*2
      box(utensil,metal,.095+u,.037,0,.002,.002,l)
      box(utensil,metal,.095,.036,u,l,.002,.002)
    }
   }
 }else if(r.style==='grill'){
   for(const s of [-1,1]){
    const t=group(utensil,-.158,.017,0)
    t.rotation.y=s*.188
    box(t,metal,.15,0,0,.315,.022,.008,.003)
    box(t,black,.07,0,0,.125,.035,.019,.007)
    box(t,metal,.287,0,-s*.009,.054,.04,.024,.008)
    batch(t)
   }
 }else if(r.style==='bake'){
   for(const s of [-1,1]){
    box(utensil,'#f5d6a7',0,.02,s*.012,.331,.012,.013,.004)
    box(utensil,theme,-.124,.02,s*.012,.089,.013,.014,.004)
   }
 }else{
   box(utensil,metal,.079,.011,0,.177,.009,.145,.004)
   box(utensil,metal,-.025,.018,0,.092,.014,.028,.003)
   box(utensil,black,-.108,.019,0,.136,.049,.051,.014)
   for(let k=-1;k<=1;k++)box(utensil,'#57372c',.08,.016,k*.035,.091,.002,.009)
   for(const x of [-.148,-.076])cyl(utensil,metal,x,.043,0,.005,.003)
 }
 batch(utensil);batch(tool)
 const pack=station('pack',.568,.343,.938,.116)
 for(let j=0;j<4;j++)if(tea||bowl)cyl(pack,ivory,0,.09+j*.014,0,.11,.168,.077)
 else box(pack,ivory,0,.035+j*.023,0,.319,.052,.181,.016)
 if(!tea&&!bowl){
    box(pack,theme,0,.134,0,.063,.006,.178)
    box(pack,theme,0,.079,.09,.063,.111,.004)
 }else ring(pack,theme,0,.213,0,.109,.006)
 batch(pack)
 const takeaway=group(panRoot,0,.22,0)
 if(tea){
   cyl(takeaway,'#e8a454',0,.118,0,.116,.32,.091)
   cyl(takeaway,ivory,0,.283,0,.123,.02)
   cyl(takeaway,black,.034,.369,0,.009,.192)
   ring(takeaway,theme,0,.273,0,.121,.004)
   cyl(takeaway,ivory,0,.109,0,.111,.091,.106)
   for(const s of [-1,1]){
     box(takeaway,theme,0,.112,s*.111,.072,.078,.004,.002)
     for(let j=-1;j<=1;j++)box(takeaway,ivory,j*.015,.111,s*.114,.007,.036,.002)
   }
 }else if(bowl){
   cyl(takeaway,ivory,0,.133,0,.168,.141,.118)
   cyl(takeaway,theme,0,.124,0,.147,.036,.133)
   cyl(takeaway,ivory,0,.216,0,.172,.023)
   ring(takeaway,metal,0,.23,0,.154,.003)
 }else{
   box(takeaway,ivory,0,.144,0,.426,.163,.272,.03)
   box(takeaway,theme,0,.146,0,.097,.168,.281,.009)
   box(takeaway,ivory,0,.176,0,.443,.019,.286,.008)
   for(let j=-5;j<=5;j++)box(takeaway,ivory,j*.034,.133,.136,.019,.05,.005,.002)
 }
 function seal(o,x,y,z,d){
   placard(o,'西 苑',x,y,z,d,d*.5,theme,ivory).rotation.x=-Math.PI/2
   for(const s of [-1,1])box(o,ivory,x,y,z+s*d*.289,d*.8,.002,.002)
 }
 if(!tea&&!bowl){
   seal(takeaway,0,.232,0,.089)
   seal(pack,0,.139,0,.059)
   box(takeaway,'#db9457',-.133,.229,0,.028,.003,.246)
   box(takeaway,'#f9ce95',-.132,.232,0,.024,.002,.238)
   for(const s of [-1,1])box(takeaway,theme,-.133,.234,s*.083,.023,.002,.011)
   for(const z of [-.084,.084])for(let i=-2;i<=2;i++){
    box(takeaway,ivory,i*.017,.231,z,.009,.002,.008).rotation.y=.8
   }
 }
 batch(takeaway)
 const steam=Array.from({length:12},(_,i)=>{
   const m=new T.SpriteMaterial({map:mist(),transparent:true,opacity:0,depthWrite:false,color:'#fff5de'})
   disposable.push(m)
   const wisp=new T.Sprite(m)
   panRoot.add(wisp)
   return wisp
 })
 const hand=group(root)
 const portions={}
 // Only one portion leaves the mise en place. Keep the grip just outside the food.
 const arms=[]
 const localArm=v=>root.localToWorld(v)
 const yAxis=new T.Vector3(0,1,0)
 function mitt(parent,x,y,z,s){
   const m=group(parent,x,y,z)
   const glove='#fff6df'
   ball(m,glove,0,0,0,.064,.041,.077)
   ball(m,glove,-s*.042,.036,-.018,.024,.023,.045).rotation.y=-s*.29
   const axis=group(m,s*.034,-.014,.034)
   arms.push({axis,s,end:new T.Vector3()})
   cyl(axis,glove,0,.034,0,.051,.052,.045)
   cyl(axis,'#dc983a',0,.093,0,.071,.077,.062)
   cyl(axis,'#1e4a48',0,.872,0,.113,1.5,.069)
   cyl(axis,'#f4ce7c',0,.142,0,.071,.009)
   batch(axis);batch(m);return m
 }
 const palms=[-1,1].map(s=>mitt(panRoot,s*(tea?.165:.216),.17,0,s))
 const splits=[]
 for(const [key,m] of Object.entries(servings)){
   const prop=group(hand)
   portions[key]=prop
   if(r[key]==='鸡蛋'&&r.pair==='鸡蛋'){
     ball(prop,'#ffcc91',0,.017,0,.068,.054,.054)
     mitt(prop,-.091,-.024,.04,-1)
     const shells=group(panRoot,0,level+.194,0)
     for(const s of [-1,1]){
        const half=group(shells)
        const shape=new T.SphereGeometry(.055,24,14,0,Math.PI*2,0,Math.PI*.51)
        const m=create(half,shape,'#ffcc91',0,0,0)
        m.scale.y=1.22;m.rotation.z=-s*Math.PI/2
        const lining=create(half,shape,'#fff9e2',0,0,0)
        lining.rotation.z=-s*Math.PI/2;lining.scale.set(.965,1.17,.965)
        mat('#fff9e2').side=T.DoubleSide
        mitt(half,s*.104,-.032,.033,s)
        splits.push({s,half})
     }
   }else if(key==='spice'){
     ball(prop,metal,0,0,0,.047,.019,.063)
     ball(prop,lacquer,0,.013,0,.043,.021,.058)
     box(prop,metal,.084,0,.053,.19,.012,.026,.005).rotation.y=-.6
     mitt(prop,.176,0,.12,1)
   }else{
     const n=m.clone();n.position.set(0,0,0);prop.add(n)
     mitt(prop,key==='herb'?.11:-.11,-.014,.031,key==='herb'?1:-1)
   }
   batch(prop)
 }
 let from='',toss=-2,prior=false,lastFood=null
 const home=cooked.color.clone(),brown=new T.Color('#96522e')
 const burned=new T.Color('#361b12')
 const darkTea=new T.Color('#944016'),milkTea=new T.Color('#df9d62')
 let poured=-1,packed=-1
 function animate(state,point){
  const {food:f,held,time:t}=state
  hand.visible=!!held
  if(held){
    for(const [key,m]of Object.entries(portions))m.visible=key===held
    if(from!==held)hand.position.copy(anchors[held])
    hand.position.lerp(point,.31)
    hand.rotation.y=Math.sin(t*5)*.11
  }
  from=held
  if(lastFood!==f){prior=false;lastFood=f;toss=-2;poured=-1;packed=-1}
  if(f?.turned&&!prior)toss=t
  prior=!!f?.turned
  const lift=t-toss
  const amount=toss<0?0:T.MathUtils.clamp(lift/.68,0,1)
  const turn=Math.sin(amount*Math.PI)
  food.visible=!!f&&!f.packed
  pilot.visible=!!f?.on&&r.hot
  takeaway.visible=!!f?.packed
  for(const p of palms)p.visible=takeaway.visible
  const crack=T.MathUtils.smoothstep(t-poured,0,.43)
  for(const {s,half}of splits){
    half.visible=!!f?.pair&&poured>=0&&crack<1
    half.position.set(s*(.008+crack*.39),crack*.088,.21*crack)
    half.rotation.set(0,-s*crack*.8,s*crack*1.7)
    half.scale.setScalar(1-T.MathUtils.smoothstep(crack,.64,1))
  }
  if(f){
    if(f.pair&&poured<0)poured=t
    food.position.y=level+turn*(tea?.174:pan?.207:.084)
    food.rotation.x=pan?amount*Math.PI*2:tea?turn*Math.sin(amount*13)*.55:0
    food.rotation.y=r.style==='brew'?amount*Math.PI*1.45:0
    const heat=f.first+f.second
    const over=f.first>r.first+7||r.second>0&&f.second>r.second+6
    cooked.color.copy(home).lerp(brown,Math.min(.87,.065*heat)).lerp(burned,over?.91:0)
    if(isEgg){
      const flatten=f.turned?1:Math.min(.64,heat*.152)
      pair.scale.set(1+.19*flatten,1-.83*flatten,1+.15*flatten)
      const drop=T.MathUtils.smoothstep(t-poured,.06,.275)
      pair.position.y=.021+.155*(1-drop)
      pair.scale.x*=.26+.74*drop;pair.scale.z*=.29+.71*drop
      yolk.color.setHex(flatten<.61?0xffb323:0xffc755)
    }
    if(tea){
      const blend=amount
      mat('#85412b').color.copy(darkTea).lerp(milkTea,blend)
      mat('#f7e5b9').color.setHex(0xf7e5b9).lerp(milkTea,blend)
      pair.scale.y=T.MathUtils.smoothstep(t-poured,0,.4)
    }
    herb.visible=f.herb
    spice.visible=f.dose>0
    spice.scale.x=f.dose===2?1.11:.86
    pair.visible=f.pair
    if(f.packed&&packed<0)packed=t
    if(!f.packed)packed=-1
    const open=T.MathUtils.smoothstep(t-packed,0,.27)
    const parcelY=bowl?.265:tea?.223:.202
    takeaway.position.set((1-open)*.316,parcelY+.052*Math.sin(open*Math.PI),.18*(1-open))
    takeaway.rotation.y=(1-open)*-.23
    for(const [j,p] of palms.entries()){
      p.position.y=takeaway.position.y+(tea?.071:.048)
      p.position.z=takeaway.position.z+.077
      p.position.x=takeaway.position.x+(2*j-1)*(tea?.139:bowl?.145:.194)
    }
  }
  // Match the tool's action to its job. The selectable tray stays at its original position.
  utensil.position.set(.453*turn,.044+turn*(bowl?.431:.31),-.535*turn)
  utensil.rotation.set(-.58*turn,turn*.68,-turn*.5)
  if(r.style==='bake'){
    lid.visible=!!f&&(f.on||f.turned&&amount<1)&&!f.packed
    lid.rotation.x=amount*1.09
    lid.position.y=level+.156*turn
    lid.position.z=-.472*amount
  }
  for(const {axis,s,end} of arms){
    let visible=true
    for(let p=axis;p&&p!==root;p=p.parent)if(!p.visible){visible=false;break}
    if(!visible)continue
    axis.parent.worldToLocal(localArm(end.set(s*.366,1.058,1.32)))
    axis.quaternion.setFromUnitVectors(yAxis,end.sub(axis.position).normalize())
  }
  bubbles.forEach((s,i)=>{
    const k=(i*.716+t*(1.81+i*.097))%1
    s.visible=!!f?.on&&r.hot
    s.position.y=level+.009+k*.012
    s.scale.setScalar(.003+.013*Math.sin(k*Math.PI))
  })
  steam.forEach((s,i)=>{
    const k=(t*.86+i*.277)%1
    s.visible=!!f?.on&&r.hot
    if(!s.visible)return
    s.position.set(.149*Math.cos(9*i)+.073*k*Math.sin(1.9*t+i),level+.069+k*.42,.113*Math.sin(i*2))
    s.scale.set(.091+.2*k,.107+.283*k,1)
    s.material.rotation=Math.sin(t*1.35+i)*.486
    s.material.opacity=.19*Math.sin(Math.PI*k)
  })
 }
 function destroy(){
   for(const m of [...disposable,...mats.values(),...maps,...geos])m.dispose()
   root.removeFromParent()
 }
 return {anchors,objects,animate,destroy,parcel(){const pack=takeaway.clone();pack.visible=true;return pack}}
}
