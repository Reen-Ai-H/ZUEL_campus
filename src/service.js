import {recipes,customer} from './recipes.js'
export const accounts=()=>({coins:0,race:0,air:0,practice:0,club:0,dance:0,sales:0,cats:0,level:0,earned:0,cost:0,rep:70,waste:0,lost:0,shifts:0,wallet:100})
export function service({id,data,orders,save,notify,fx}){
 const r=recipes[id]
 if(!r)throw Error('未知摊位 '+id)
 const bill={cash:0,cost:0,sales:0,lost:0,waste:0,tips:0}
 const state={held:'',time:0,ready:false,front:null,line:[],food:null,receipt:null,closed:false,handoff:0,delay:1.65,remaining:0}
 let slot=data.sales+data.lost,serial=0
 const tell=(s,event='warn')=>{notify(s);fx(event);return false}
 function balance(sum){
  orders.wallet+=sum
  data.wallet=orders.wallet
  if(sum<0){bill.cost-=sum;data.cost-=sum}
  else{bill.cash+=sum;data.earned+=sum}
 }
 function admit(){
  const c=customer(r,slot++,data.level,data.rep)
  state.line.push({...c,key:++serial,arrival:state.time})
 }
 admit()
 function waste(){
  if(state.food){data.waste++;bill.waste++}
  state.food=null
  state.held=''
  save()
 }
 const cooked=f=>f.turned&&f.second>=r.second
 const charred=f=>f.first>r.first+8+data.level||r.second>0&&f.second>r.second+7+data.level
 function changeRep(n){data.rep=Math.max(0,Math.min(100,data.rep+n))}
 function retire(note,sum=0){
  state.receipt={...state.front,note,sum}
  state.handoff=1.85
  state.front=null
  state.line.shift()
  state.held='';state.food=null;state.ready=false
  save()
 }
 function step(dt){
  if(!dt||state.closed)return
  state.time+=dt
  if(state.line.length<(data.rep>=80?4:3)&&state.time>state.delay){
   admit()
   state.delay=state.time+Math.max(2.6,9-data.rep*.064)
  }
  if(state.handoff>0){
   state.handoff=Math.max(0,state.handoff-dt)
   return
  }
  if(!state.front&&state.line[0]&&state.time-state.line[0].arrival>1.68){
    const c=state.line[0]
    state.front=c
    c.start=state.time
    // Waiting in the queue consumes some, but never all, of the ordering window.
    c.allowance=Math.max(46,c.patience-Math.max(0,state.time-c.arrival-6)*.25)
    state.remaining=c.allowance
    state.receipt=null
    state.ready=true
    fx('order')
  }
  if(!state.ready)return
  const f=state.food
  if(f?.on&&!f.packed){
    if(f.turned)f.second+=dt
    else f.first+=dt
    if(charred(f)){f.on=false;fx('warn');notify('焦了，点重做换一份吧')}
  }
  state.remaining-=dt
  if(state.remaining<=0){
    if(f)waste()
    changeRep(-3)
    data.lost++;bill.lost++
    retire('要迟到了，今天先走啦。')
    fx('warn')
  }
 }
 function next(){
   const {front:c,food:f,held}=state
   if(!c)return ['','等同学走到窗口']
   if(held)return ['pan',r[held]+' 在手里，点'+r.vessel+'放入']
   if(!f)return ['base','拿起'+r.base+'，放到'+r.vessel+'里']
   if(charred(f))return ['reset','焦了，重做一份']
   if(f.packed)return ['serve','点顾客，把'+r.dish+'递给对方']
   if(!f.pair&&r.style!=='fry')return ['pair','加入'+r.pair]
   if(!f.turned){
    if(f.first>=r.first)return ['tool','趁现在，'+r.tool]
    if(r.hot&&!f.on)return ['pan','点'+r.vessel+'开火']
    return ['','等到金色刻度再'+r.tool]
   }
   if(!f.pair)return ['pair','淋上'+r.pair]
   if(f.on&&f.second>=r.second+3+data.level)return ['pan','快焦了，点'+r.vessel+'关火保温']
   if(!c.garnish&&f.herb)return ['herb','这单不要'+r.herb+'，再点一次挑掉']
   if(c.garnish&&!f.herb)return ['herb','加一点'+r.herb]
   if(f.dose!==c.dose)return ['spice',f.dose>c.dose?'再点调料减量，调到'+c.flavour:c.flavour+' · 加'+(c.dose-f.dose)+'勺'+r.spice]
   if(!cooked(f))return [f.on?'':'pan',f.on?'再等一会儿，熟了就能'+r.pack:'点'+r.vessel+'继续加热']
   return ['pack','好了！'+r.pack+'，递给顾客']
 }
 function act(code){
  if(state.closed||!state.front||!state.ready)return false
  const {food:f,front:c,held}=state
  if(code==='reset'){
    if(!f&&!held)return false
    if(held){state.held='';fx('pick');return true}
    waste()
    notify('换一份，已用食材计入成本')
    fx('bin')
    return true
  }
  if(code==='serve'){
    if(!f?.packed)return tell('先'+r.pack+'，再递给我吧')
    const wrong=f.herb!==c.garnish||f.dose!==c.dose
    if(wrong){
      f.packed=false
      f.errors++
      changeRep(-1)
      save()
      return tell('口味不对，麻烦改一下。'+c.flavour+'，'+(c.garnish?'加':'不要')+r.herb)
    }
    const late=state.remaining<c.allowance*.38
    const great=!late&&!f.errors&&f.first<=r.first+3&&f.second<=r.second+3.5
    const tip=great?(data.rep>=82?3:1):0
    const sum=r.price+data.level+tip
    bill.tips+=tip;bill.sales++;data.sales++
    orders.serving++;orders.total++;orders.revenue+=sum
    data.coins+=great?3:1
    balance(sum)
    changeRep(late?-1:great?3:1)
    retire(late?'等得有点久，下次早点来。':great?['好香！明天还来。','这就是我想吃的味道。','给室友也安利了！'][data.sales%3]:f.errors?'谢谢你帮我改好口味。':'谢谢老板，赶课去啦！',sum)
    fx('till')
    return true
  }
  if(f?.packed)return tell('点顾客递餐，或重做')
  if(f&&charred(f))return tell('这份已经焦了，点重做')
  if(['base','pair','herb','spice'].includes(code)){
   if(held===code){state.held='';fx('pick');return true}
   if(code==='base'&&f)return tell('已经放了'+r.base)
   if(code!=='base'&&!f)return tell('先放'+r.base)
   if(code==='pair'&&f.pair)return tell('已经加过'+r.pair)
   if(code==='pair'&&r.style==='fry'&&!f.turned)return tell('先沥油，再淋'+r.pair)
   if(['herb','spice'].includes(code)&&!f.turned){
    if(!f.errors){f.errors++;notify('调味早了会糊，先'+r.tool)}
    return false
   }
   if(code==='herb'&&f.herb){f.herb=false;state.held='';fx('pick');return true}
   if(code==='spice'&&f.dose>c.dose){f.dose--;state.held='';fx('pick');return true}
   state.held=code;fx('pick');return true
  }
  if(code==='pan'){
    if(held==='base'){
      if(orders.wallet<r.cost)return tell('零钱不足，收摊后领取零用钱')
      balance(-r.cost)
      state.food={first:0,second:0,pair:false,herb:false,dose:0,turned:false,on:false,packed:false,errors:0}
      save()
    }else if(!f)return tell('先拿起'+r.base)
    else if(held==='pair'){
      f.pair=true
      if(r.style==='brew')f.on=true
    }else if(held==='herb')f.herb=true
    else if(held==='spice')f.dose=Math.min(2,f.dose+1)
    else if(r.hot&&(!f.turned||r.second)){
      if(!f.pair&&r.style!=='fry')return tell('先加'+r.pair+'，再开火')
      f.on=!f.on
    }else return tell(next()[1],'pick')
    state.held=''
    fx(held?r[held]==='鸡蛋'?'crack':'drop':'fire')
    return true
  }
  if(!f||held)return tell(next()[1])
  if(code==='tool'){
   if(f.turned)return tell('已经'+r.tool+'了')
   if(!f.pair&&r.style!=='fry')return tell('先加'+r.pair)
   if(f.first<r.first)return tell('再等一等，还没到时候')
   f.turned=true
   f.on=!!r.second
   fx('turn')
   return true
  }
  if(code==='pack'){
   if(!cooked(f)||!f.pair)return tell('还没熟，等热度滑到金色区再'+r.pack)
   f.packed=true
   f.on=false
   fx('pack')
   return true
  }
  return false
 }
 function close(){
   if(state.closed)return bill
   state.closed=true;state.ready=false
   if(state.food)waste()
   data.shifts++
   save()
   return bill
 }
 return {r,state,step,act,next,close,bill,cooked,charred}
}
