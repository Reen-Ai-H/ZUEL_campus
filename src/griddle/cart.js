import * as T from 'three'
import {prepTins} from './produce.js'
import {cookedBase} from './packing.js'
import {noodles} from './sheet.js'
import {whenLoaded,piece,shell,levelController} from './catalogue.js'
import {sizzle} from './sizzle.js'
import {roofFor,signs,counterTone} from './printing.js'

// Accessories overlap in the photo references, never within a single cart.
// Air extraction needs the headroom otherwise occupied by the pendant lights.
function outfitting(id,n){
 const extras=[]
 const smoke=['bbq','jitui','jijia','tiaopi','youyu','choudoufu','eyichi'].includes(id)
 const oak=['shengjian','jiangxiangbing','jianbing','oufen'].includes(id)
 const bigWheels=(oak&&n%2===0)||['youyu','tudoupian','malatang'].includes(id)&&n%4!==1||id==='bbq'
 extras.push(bigWheels?'spokes':'castors')
 if(smoke)extras.push('extract')
 if(!smoke&&id!=='lengmian'&&id!=='tea')extras.push('eave')
 if(oak&&n%3!==2)extras.push('oakWindow')
 else if(id!=='lengmian'&&!smoke&&n%3===2)extras.push('valance')
 if(id==='meihuagao')extras.push('marquee')
 else if(['tea','malatang','jitui','jianbing','tudoupian'].includes(id)&&n%4!==0)extras.push('attic')
 if(!bigWheels&&n%3===1&&id!=='lengmian')extras.push('parcelBox')
 return extras
}
export function makeFrame(parent,stall,serial=0){
 const roof=roofFor(stall.id,serial),extras=outfitting(stall.id,serial)
 shell(parent,roof,counterTone(stall,serial),stall.id,extras)
 parent.add(signs(stall,roof,serial,extras))
 return extras
}
export function ironwork(parent,surface){
 const stock={}
 for(const part of ['hob','hotShelf','pair','base','herb','spice','packing','blade','spoon','boxBottom','boxLid']){
   const o=piece(part,undefined,true,part==='hob'?surface:null)
   stock[part]=o;parent.add(o)
 }
 stock.blade.rotation.y=-1.456;stock.blade.position.set(-.65,.935,-.135)
 stock.spoon.rotation.y=.977;stock.spoon.position.set(.51,.974,-.186)
 stock.boxBottom.position.set(.812,.94,-.185)
 stock.boxLid.position.set(0,.052,-.0585)
 stock.boxBottom.add(stock.boxLid)
 stock.prep=prepTins()
 parent.add(stock.prep)
 return stock
}
const steam={
 lengmian:[0,1.046,-.331,.86],shengjian:[-.273,1.072,-.334,1.61],
 malatang:[.013,1.165,-.335,2.178],jitui:[.015,1.171,-.354,.93],
 bbq:[.0,1.15,-.395,.951],meihuagao:[-.212,1.08,-.32,.425],
 danroubao:[.297,1.074,-.314,.485],shouzhuafan:[-.099,1.217,-.334,.874],
 youyu:[-.047,1.069,-.327,1.583],jiangxiangbing:[0,1.049,-.293,.577],
 choudoufu:[-.083,1.177,-.428,1.104],jijia:[0,1.097,-.355,1.516],
 jianbing:[0,1.052,-.32,.526],tudoupian:[-.083,1.181,-.416,1.013],
 tiaopi:[.021,1.132,-.365,1.276],eyichi:[-.063,1.217,-.36,1.541]
}
export function streetCart(stall,serial){
 const root=new T.Group()
 root.name='cart-'+stall.id
 root.userData.hawker=true
 root.userData.footprint='stall'
 const scene=new T.Group()
 scene.rotation.y=Math.PI
 root.add(scene)
 whenLoaded(root,()=>{
  const extras=makeFrame(scene,stall,serial)
  root.userData.spokes=extras.includes('spokes')
  root.userData.parcels=extras.includes('parcelBox')
  let serving,stock
  if(stall.id==='lengmian'){
   stock=ironwork(scene)
   serving=noodles()
   serving.show(1,.872,0,1,1,1,1,0,0,false)
   serving.group.position.set(-.013,cookedBase,-.319)
   serving.group.rotation.y=-.091
   for(const mesh of serving.group.children)mesh.frustumCulled=true
   scene.add(serving.group)
  }else scene.add(piece(stall.id))
  const level=levelController(scene)
  const source=steam[stall.id]
  const vapour=source?sizzle(scene,true,serial):null
  if(vapour){
   vapour.vapor.position.set(...source.slice(0,3))
   vapour.vapor.scale.set(1.876,2.126,1.557)
  }
  let near=true,last=-1
  root.userData.updateCart=(t,d,cooking)=>{
   level(d)
   const close=d<(near?13.7:12.1)
   if(serving&&close!==near){
     stock.prep.visible=serving.group.visible=close
   }
   near=close
   if(vapour){
    if(d<27){
     const fade=1-T.MathUtils.smoothstep(d,15,26.95)
     const flux=(.874+.134*Math.sin(t*1.413+serial*1.217)+.081*Math.cos(t*3.187+serial*5.331))*source[3]
     vapour.draw(t+serial*1.314,flux*(cooking?1.379:.766)*fade,0)
    }else vapour.vapor.visible=false
   }
   if(serving&&near&&t-last>.055){
    serving.show(1,.863+.117*Math.sin(t*.42),0,1,1,1,1,0,t,cooking)
    last=t
   }
  }
 })
 return root
}
