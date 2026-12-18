import {test} from 'node:test'
import assert from 'node:assert/strict'
import {recipes} from '../src/recipes.js'
import {accounts,service} from '../src/service.js'
const setup=(id='lengmian',data=accounts())=>{
 const orders={wallet:data.wallet,serving:0,total:0,revenue:0},events=[],save=[]
 const s=service({id,data,orders,save:()=>save.push({...data}),notify:t=>events.push(t),fx:()=>{}})
 const advance=seconds=>{for(let i=0;i<seconds*20;i++)s.step(.05)}
 advance(1.72)
 const add=key=>{assert.ok(s.act(key),key);assert.ok(s.act('pan'))}
 const prepare=()=>{
  const {r}=s
  add('base')
  if(r.style!=='fry')add('pair')
  if(r.hot)assert.ok(s.act('pan'))
  advance(r.first+.11)
  assert.ok(s.act('tool'))
  if(r.style==='fry')add('pair')
  advance(r.second+.12)
 }
 return {...s,save,orders,data,add,advance,prepare,events}
}
for(const [id,r]of Object.entries(recipes))test('实收、耗材、第二位与重复递餐保护 · '+r.dish,()=>{
 const s=setup(id)
 for(let i=0;i<3;i++){
  const c=s.state.front
  assert.equal(c.dose,[1,0,2][i])
  assert.equal(c.garnish,!!i)
  s.prepare()
  for(let j=0;j<c.dose;j++)s.add('spice')
  if(c.garnish)s.add('herb')
  assert.ok(s.act('pack'))
  assert.ok(s.act('serve'))
  assert.equal(s.act('serve'),false)
  assert.equal(s.bill.sales,i+1)
  s.advance(3)
 }
 assert.equal(s.orders.wallet,100+3*(r.price+1-r.cost))
 assert.equal(s.bill.cash,s.orders.revenue)
 assert.equal(s.bill.cost,3*r.cost)
 assert.equal(s.orders.serving,3)
 assert.equal(s.data.coins,9)
 s.close();s.close()
 assert.equal(s.data.shifts,1)
 assert.equal(s.state.ready,false)
 assert.equal(s.act('base'),false)
})
test('误加香菜退餐不收费，揭开后修正；口碑、结账和二次开张',()=>{
 const s=setup()
 s.prepare()
 s.add('spice');s.add('herb')
 s.act('pack')
 assert.equal(s.act('serve'),false)
 assert.equal(s.orders.wallet,97)
 assert.equal(s.data.rep,69)
 s.act('herb')
 s.act('pack')
 assert.equal(s.act('serve'),true)
 assert.equal(s.orders.wallet,105)
 assert.equal(s.data.rep,70)
 s.close()
 const second=setup('lengmian',s.save.at(-1))
 assert.equal(second.state.front.dose,0)
 assert.equal(second.orders.wallet,105)
})
test('关火、超时、做焦、倒掉重做和中途离开',()=>{
 const s=setup()
 s.add('base');assert.equal(s.act('pan'),false)
 s.add('pair');s.act('pan')
 s.advance(1);s.act('pan')
 const heat=s.state.food.first
 s.advance(11);assert.equal(s.state.food.first,heat)
 s.act('pan');s.advance(13)
 assert.equal(s.charred(s.state.food),true)
 assert.equal(s.act('pack'),false)
 s.act('reset');s.advance(100)
 assert.equal(s.bill.lost,1)
 s.add('base');s.close()
 assert.equal(s.bill.waste,2)
 assert.equal(s.orders.wallet,94);assert.equal(s.bill.sales,0)
})
test('升级改变收入、容错和耐心，放回未入锅的食材不扣费',()=>{
 const s=setup('tea',{...accounts(),level:2})
 assert.equal(s.state.front.patience,127)
 s.act('base');s.act('reset')
 assert.equal(s.orders.wallet,100)
 s.prepare();s.add('spice');s.act('pack');s.act('serve')
 assert.equal(s.bill.cash,13)
 assert.equal(s.bill.cost,4)
})
