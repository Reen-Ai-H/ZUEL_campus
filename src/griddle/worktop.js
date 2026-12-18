import * as T from 'three'
import {clearCart} from './catalogue.js'
import {iron} from './finish.js'
import {makeFrame,ironwork} from './cart.js'
import {pairOfHands} from './hands.js'
import {noodles,warmingSide} from './sheet.js'
import {mountReflection} from './reflection.js'
import {sizzle} from './sizzle.js'
import {packer,stoveZ,watchBox,cookedBase} from './packing.js'
import {Produce,cilantro,scallion,sliver,seed,seeds} from './produce.js'
import {stalls} from '../carts/signs.ts'

const v=(x,y,z)=>new T.Vector3(x,y,z),pi=Math.PI
const {smoothstep:ease,lerp,clamp}=T.MathUtils
export function noodleCounter(r,counter,theme,stall){
 const root=new T.Group()
 root.name='西苑 · 烤冷面工作台'
 counter.add(root)
 const actual=stalls.find(s=>s.id==='lengmian')
 const name=stall?.title?.trim()||actual.name
 makeFrame(root,{...actual,name,menu:[[r.dish,r.price]],color:theme,custom:!!stall?.color})
 const mat=iron(true),pan=mat.userData.browning,kit=ironwork(root,mat)
 const dish=noodles(),hands=pairOfHands(root),vapour=sizzle(root),packing=packer(kit,dish,hands)
 const side=warmingSide(),frank=side.mesh
 root.add(dish.group,frank)
 const anchors={},objects=[]
 function at(code,p,...parts){
  anchors[code]=p
  for(const a of parts){a.userData.action=code;objects.push(a)}
 }
 at('pan',v(0,1.037,-.152),kit.hob)
 at('base',v(-.539,1.031,-.511),kit.base)
 at('pair',v(-.536,1.025,-.198),kit.pair,...kit.prep.children.slice(2))
 at('herb',v(.536,1.047,-.492),kit.herb,kit.prep.children[0])
 at('spice',v(.514,1.046,-.183),kit.spice,kit.prep.children[1],kit.spoon)
 at('tool',v(-.744,1.001,-.044),kit.blade)
 at('pack',v(.803,1.002,-.088),kit.packing,kit.boxBottom)
 // Drop targets behind the eggs and the griddle remain the actual tray and
 // hob meshes. During a flip screen-space buttons and the real pan still work.
 const herbs=new Produce(),rgen=seed(987)
 for(let i=0;i<8;i++)cilantro(herbs,.017*(rgen()-.5),0,.024*(rgen()-.5),rgen()*pi*2,.018,rgen)
 const pinch=herbs.mesh('leaf','拿起的香菜')
 const chopped=new Produce()
 for(let i=0;i<42;i++){
   const x=(rgen()-.5)*.037,z=(rgen()-.5)*.028,y=-.01+rgen()*.011
   if(i%4)scallion(chopped,x,y,z,rgen,.926,true)
   else sliver(chopped,x,y,z,rgen,.009)
 }
 const onions=chopped.mesh('leaf','撮起的葱圈和洋葱')
 root.add(onions)
 const sauce=new Produce()
 sauce.oval(0,.0119,0,.0201,.0044,.0194,0x93240d,0,0,17,6,.142)
 seeds(sauce,0,.0154,0,rgen,21,.017,true)
 const spoonful=sauce.mesh('glaze','舀起的辣酱')
 kit.spoon.add(spoonful);root.add(pinch)
 const blade=kit.blade,spoon=kit.spoon
 const grip=v(0,1.166,-.319),palm=new T.Vector3(),q=new T.Vector3()
 let prior='',last=null,began=-5,cracked=-5,turnAt=-5,herbAt=-5,spiceAt=-5,packAt=-5
 let dose=0,servo=false,flip=0,returnToFace=false,progress=0
 function animate(state,point){
  const {time:t,food:f,held}=state
  hands.before()
  if(last!==f){
   began=f?t:-5
   cracked=turnAt=herbAt=spiceAt=packAt=-5
   dose=0;last=f
   packing.reset()
  }
  if(f?.pair&&cracked<0)cracked=t
  if(f?.turned&&turnAt<0)turnAt=t
  if(f?.herb&&herbAt<0)herbAt=Math.max(t,turnAt+1.018)
  if(!f?.herb)herbAt=-5
  if(f&&dose!==f.dose){spiceAt=f.dose>dose?Math.max(t,turnAt+1.018):-5;dose=f.dose}
  if(f?.packed&&packAt<0)packAt=t
  if(!f?.packed&&packAt>=0){packAt=-5;packing.reset()}
  if(held&&prior!==held)grip.copy(anchors[held])
  if(held){
   const s=held==='base'||held==='pair'?-1:1
   q.set(clamp(point.x,-.545,.545)*.175+.046*s,1.139,clamp(point.z,-.586,-.101)*.326-.236)
   grip.lerp(q,.191)
  }
  prior=held
  const crack=t-cracked,age=t-turnAt,cu=t-began
  const deposit=ease(cu,0,.251),tip=ease(age,.256,.709),rise=Math.sin(tip*pi)
  const raw=clamp((f?.first||0)/r.first,0,1),second=clamp((f?.second||0)/r.second,0,1)
  const burnt=f?Math.max(ease(f.first,r.first+2.9,r.first+8),ease(f.second,r.second+2.51,r.second+7)):0
  const laid=cracked<0?0:ease(crack,.226,.561)
  const chili=dose>0?dose-(spiceAt<0?0:1-ease(t-spiceAt,.109,.461)):0
  const greens=herbAt<0?0:ease(t-herbAt,.115,.442)
  const turning=turnAt<0?0:tip
  flip=turnAt>=0?rise:0
  const loading=held==='base'
  dish.group.visible=!!f||loading
  const baseH=lerp(1.04318,cookedBase,turning)
  const pry=turnAt<0?0:ease(age,.163,.246)-ease(age,.262,.384)
  dish.group.position.set(0,baseH+.177*flip+pry*.0181,stoveZ)
  dish.group.rotation.set(pi*(1-turning),.019*Math.sin(turning*pi),.067*flip,'YXZ')
  if(loading||f&&deposit<1){
   const w=loading?0:deposit
   dish.group.position.lerp(grip,1-w);dish.group.position.y+=.021*Math.sin(w*pi)
   dish.group.rotation.z=-.112*(1-w)
   if(w<.951)hands.place(hands.left,palm.copy(dish.group.position).add(q.set(-.126,.016,.026)),.193,-.361,.12)
  }
  if(held==='pair')hands.crack(grip,0,true)
  else if(cracked>=0&&crack<.541)hands.crack(grip,crack)
  kit.prep.children[6].visible=held!=='pair'&&!f?.pair
  // The same right hand scatters the aromatics and then reaches for
  // whatever the player selected. Fast consecutive taps are still accepted.
  const free=turnAt<0||age>=1.018
  const scatter=turnAt<0?0:clamp((age-.736)/.352,0,1)
  const scooping=turnAt>=0&&age>.381&&age<1.018
  onions.visible=scooping&&age<.769
  if(scooping){
    const bring=ease(age,.412,.742),back=ease(age,.768,1.017)
    q.set(lerp(.657,.042,bring)+.443*back,lerp(1.008,1.152,bring)+.071*Math.sin(bring*pi)+.075*back,
      lerp(-.474,stoveZ-.012,bring)+.219*back)
    onions.position.copy(q)
    hands.place(hands.right,palm.copy(q).add(q.set(.041,.026,.039)),.291+.186*bring,.74-.13*bring,-.131-.319*Math.sin(bring*pi))
  }
  pinch.visible=free&&(held==='herb'||herbAt>=0&&t-herbAt<.217)
  if(pinch.visible){
   const w=held==='herb'?0:ease(t-herbAt,.0,.227)
   pinch.position.copy(grip).lerp(q.set(.006,1.055,stoveZ),w)
   hands.place(hands.right,palm.copy(pinch.position).add(q.set(.045,.023,.042)),.413,.419,-.109)
  }
  spoonful.visible=free&&(held==='spice'||spiceAt>=0&&t-spiceAt<.241)
  spoon.position.set(.51,.974,-.186);spoon.rotation.set(0,.977,0,'YXZ')
  if(free&&(held==='spice'||spiceAt>=0&&t-spiceAt<.691)){
    const a=held==='spice'?0:t-spiceAt,u=ease(a,0,.176),back=ease(a,.396,.691),brush=ease(a,.161,.448)
    spoon.position.copy(grip).lerp(q.set(-.084+.169*brush,1.069+.025*brush,stoveZ),u)
    spoon.position.lerp(q.set(.51,.974,-.186),back)
    spoon.position.y+=.082*Math.sin(back*pi)
    spoon.rotation.set(-.082,lerp(.639,.977,back),1.491*Math.sin(brush*pi),'YXZ')
    hands.onTool(spoon,.124,.002,.084)
  }
  blade.position.set(-.65,.935,-.135);blade.rotation.set(0,-1.456,0,'YXZ')
  // The egg breaks against the moving edge. 0..0.462 is the outward
  // stroke, 0.472..1 the pull back. See the arrival channel of egg_film.
  const push=ease(crack,.789,1.081),pull=ease(crack,1.077,1.446)
  const sweep=cracked<0?0:.462*push+.538*pull
  if(cracked>=0&&crack>.522&&crack<1.761&&turnAt<0){
   const reach=ease(crack,.522,.798),out=ease(crack,1.437,1.761)
   const touch=reach-out
   const turn=Math.sin(pi*pull),arc=Math.sin(pi*push)
   const x=-.020+.125*push-.209*pull
   const z=stoveZ-.009-.012*arc+.018*turn+.011*pull
   blade.position.set(lerp(-.65,x,touch),lerp(.935,1.04812,touch)+
     .146*Math.sin(reach*pi)+.123*Math.sin(out*pi)+.0051*(push-pull)**4,lerp(-.135,z,touch))
   blade.rotation.set(-.219*touch-.103*arc-.131*turn,
     lerp(-1.456,-1.417+.094*arc-.197*turn,touch),.013*(arc-turn),'YXZ')
   hands.onTool(blade,.213,.003,.047,hands.left)
  }
  // A lengthwise-split frank waits on the cooler back of the griddle.
  // Reuse the same geometry and local heat response on the spatula and
  // in the dish. Only the latter is partitioned for packing.
  const transfer=turnAt>=0&&age>=1.293
  frank.visible=!transfer
  frank.position.set(-.073,1.03765,-.515)
  frank.rotation.y=-.064
  side.uniforms.heat.value.set(.728+.272*raw,0,0,0)
  if(turnAt>=0&&age<1.754){
   const enter=ease(age,.013,.174),exit=ease(age,.514,.937)
   const a=enter-exit,shove=ease(age,.168,.249)-ease(age,.343,.506)
   blade.position.set(lerp(-.65,-.177,a)+.229*shove,lerp(.935,1.04146,a)+.132*Math.sin(enter*pi)+.135*Math.sin(exit*pi),
    lerp(-.135,-.326,a)-.036*shove)
   blade.rotation.y=lerp(-1.456,-1.384,a)
   blade.rotation.x=-.219*Math.sin(ease(age,.247,.474)*pi)
   if(age<.406){
    const lift=ease(age,.254,.311)-ease(age,.322,.405)
    blade.position.y+=.029*lift;blade.position.z+=.0125*lift
   }
   const reach=ease(age,.414,.742),slip=ease(age,.693,.893),carry=ease(age,.897,1.188)
   const letGo=ease(age,1.171,1.293),away=ease(age,1.274,1.489),stow=ease(age,1.417,1.754)
   const loft=Math.sin(carry*pi)
   const centre=lerp(-.073,0,carry),seat=lerp(-.515,stoveZ,carry)
   const lip=lerp(1.04123,1.0537,carry)+.062*loft+.0021*slip-.00759*letGo
   const nose=seat+.024-.078*slip+.039*letGo+.131*away
   blade.position.lerp(q.set(centre+.003*(1-carry),lip+.013*Math.sin(away*pi),nose),reach)
   blade.position.y+=.084*Math.sin(reach*pi)
   blade.rotation.y=lerp(blade.rotation.y,-.064*(1-carry),reach)
   blade.rotation.x=lerp(blade.rotation.x,-.012-.076*loft-.213*letGo,reach)
   if(!transfer){
     const h=1.03765+.00481*slip+.062*loft+.0136*carry-.01094*letGo
     frank.position.set(centre,h,seat)
     frank.rotation.set(-.043*loft,-.064*(1-carry),.028*loft,'YXZ')
   }
   blade.position.lerp(q.set(-.65,.935,-.135),stow)
   blade.position.y+=.122*Math.sin(stow*pi)
   blade.rotation.y=lerp(blade.rotation.y,-1.456,stow)
   blade.rotation.x*=1-stow
   hands.onTool(blade,.213,.003,.047,hands.left)
  }
  const packedAge=packAt<0?0:t-packAt
  const roll=packAt<0?0:packing.pack(packedAge)
  returnToFace=packAt>=0&&packedAge>watchBox
  progress=packedAge
  servo=!!f?.packed&&packing.ready
  kit.boxBottom.userData.action=servo?'serve':'pack'
  if(!f&&state.handoff>.37&&state.receipt?.sum)kit.boxBottom.visible=false
  else kit.boxBottom.visible=true
  dish.show(raw,second,burnt,laid,turning,chili,greens,roll,t,f?.on,sweep,scatter,transfer)
  pan.set(f?deposit*(1-flip)*(1-ease(packedAge,1.864,2.013)):0,.043*flip-ease(packedAge,1.141,1.29),roll,raw)
  const intensity=f&&packAt<0?(f.on?.241+.891*Math.max(raw,.47*second):.186*raw):0
  vapour.draw(t,intensity,f?.on?Math.min(1,raw*1.773):0)
 }
 const unmount=mountReflection(root,mat,kit,dish,[frank,onions])
 return {anchors,objects,animate,parcel:packing.parcel,destroy(){unmount();clearCart(root);counter.removeFromParent()},griddle:true,
   get canPass(){return servo},get flip(){return flip},get returnToFace(){return returnToFace},get progress(){return progress}}
}
