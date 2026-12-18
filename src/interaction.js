import { Raycaster, Vector2 } from 'three'
import { deck } from './survey.ts'
import { length } from './layout.ts'

// In browse mode the editor stays live around its inspector. The full-screen
// layers take ownership of input until they are explicitly dismissed.
export function layerFocus(hud,root,canvas,reset) {
 let current=null
 const focusable=()=>[...current.querySelectorAll('button:not(:disabled),input,select,textarea,[tabindex="0"]')]
   .filter(e=>e.getClientRects().length&&!e.closest('[inert]'))
 function switchTo(next) {
   if(current===next)return
   current=next
   for(const element of [...hud.children,...root.children]){
     if(element!==root)element.inert=!!next && element!==next && !element.contains(next) && !(element.id==='menuShade'&&next.id==='excursions')
   }
   canvas.inert=!!next
   reset()
   if(next) {
     next.setAttribute('role','dialog')
     next.setAttribute('aria-modal','true')
     const first=focusable()[0]
     if(first&&!next.contains(document.activeElement))first.focus({preventScroll:true})
   } else canvas.focus({preventScroll:true})
 }
 function pass(ev,k) {
   if(!current)return false
   if(k==='Tab'){
     ev.preventDefault()
     ev.stopImmediatePropagation()
     const fields=focusable()
     const i=fields.indexOf(document.activeElement)
     fields[(i+(ev.shiftKey?-1:1)+fields.length)%fields.length]?.focus({preventScroll:true})
     return true
   }
   if(['Enter','NumpadEnter','Space'].includes(k)&&current.contains(ev.target)&&ev.target.closest('button')){
     ev.stopImmediatePropagation()
     if(ev.repeat)ev.preventDefault()
     return true
   }
   return false
 }
 return {switchTo,pass}
}

// Choose an actual visible mesh in a tightly packed row. Other interactions
// (doors, signs and the platform) use the projected point above the entrance.
export function streetTap(g,x,y,options,use,toast) {
 const ray=new Raycaster(),cam=g.camera
 const cursor=new Vector2(x/innerWidth*2-1,1-y/innerHeight*2)
 ray.setFromCamera(cursor,cam)
 ray.far=20
 const actors=new Map()
 const add=(node,ref,msg)=>{
   if(node.visible&&length(g.player,ref)<13)actors.set(node,{ref,msg})
 }
 for(const bike of g.fleet.bikes)add(bike.node,bike,'走到车身旁，按 F 借车')
 for(const cat of g.fleet.cats)add(cat.node,cat,'再走近一点，就能和猫打招呼')
 for(const {o} of g.extra.traffic)add(o,o.position,'这辆车有同学在骑，找一辆停好的车吧')
 for(const {object} of ray.intersectObjects([...actors.keys()],true)){
   let root=object
   while(root&&root.visible&&!actors.has(root))root=root.parent
   if(!root?.visible)continue
   const {ref,msg}=actors.get(root)
   const hit=options.find(o=>o.ref===ref)
   if(hit)use(hit)
   else toast(msg)
   return true
 }
 let best=Infinity,target
 for(const choice of options){
   if(choice.id==='order'||choice.ref.node)continue
   const r=choice.ref
   const v=g.player.clone().set(r.x,deck(r)+choice.height*.64,r.z).project(cam)
   const d=Math.hypot(x-(1+v.x)*innerWidth/2,y-(1-v.y)*innerHeight/2)
   if(v.z>0&&v.z<1&&d<Math.min(best,choice.id==='zip'?110:65)){
      target=choice;best=d
   }
 }
 if(target)use(target)
 return !!target
}
