import test from 'node:test'
import assert from 'node:assert/strict'
import {Orders,progress,current} from '../src/orders.ts'
import {diner} from '../src/layout.ts'

const lamb={name:'羊肉手抓饭',price:20}
function player(){
 const log=[]
 const o=new Orders({stalls:[{id:'shouzhuafan',dishes:[lamb]}]},s=>log.push(s))
 const record=Object.freeze({task_id:'test',calls:[],outcome:'failed',order:{dish:lamb.name},charged:0})
 o.purchase=diner.key
 o.jobs.set(diner.key,{index:-1,wait:0,pending:false,player:true,complete:false,ticket:record})
 const step=(s=1)=>o.update(s,[diner],diner.key)
 step()
 return {o,log,step,record}
}
test('Unserved automatic order and a separate local remake debit exactly once',()=>{
 const {o,step,record}=player()
 assert.equal(o.missed.record,record)
 assert.equal(o.wallet,100)
 assert.equal(o.food,'')
 assert.equal(o.remake(diner),true)
 assert.equal(o.remake(diner),false)
 assert.match(progress(o.jobs.get(diner.key)),/备餐/)
 step()
 assert.equal(current(o.jobs.get(diner.key)).tool,'fetch_ingredient')
 step(1.15)
 assert.equal(current(o.jobs.get(diner.key)).tool,'use_station')
 step(2.6)
 assert.equal(o.wallet,100)
 step(.81)
 assert.equal(o.food,lamb.name)
 assert.equal(o.wallet,80)
 assert.equal(o.remade,1)
 assert.equal(o.total,1)
 assert.equal(o.serving,0)
 assert.equal(o.revenue,0)
 assert.equal(record.outcome,'failed')
 assert.equal(o.remake(diner),false)
 step(1)
 assert.equal(o.wallet,80)
})
test('Cancellation clears the lock and a removed till cannot claim payment',()=>{
 const {o,step}=player()
 assert.ok(o.remake(diner))
 step()
 o.cancel()
 assert.equal(o.purchase,'')
 assert.equal(o.jobs.size,0)
 assert.ok(o.remake(diner))
 o.update(1,[],'')
 assert.equal(o.wallet,100)
 assert.equal(o.purchase,'')
 assert.equal(o.jobs.size,0)
 assert.equal(o.remake(diner),false)
})
import { kitchen } from '../src/orders.ts'

test('18 个摊位的 24 道菜都能本地接单、交付且只收一次款', () => {
  assert.equal(kitchen.stalls.length, 18)
  assert.equal(kitchen.stalls.flatMap(s => s.dishes).length, 24)
  for (const stall of kitchen.stalls) {
    const plot = { ...diner, id: stall.id }
    for (const dish of stall.dishes) {
      const game = new Orders(kitchen, () => {})
      game.request(plot, dish)
      assert.equal(game.wallet, 100)
      assert.equal(game.purchase, plot.key)
      for (let i = 0; i < 80; i++) game.update(0.1, [plot], plot.key)
      assert.equal(game.food, dish.name)
      assert.equal(game.wallet, 100 - dish.price)
      assert.equal(game.revenue, dish.price)
      assert.equal(game.serving, 1)
      assert.equal(game.purchase, '')
    }
  }
})

test('取消或余额不足都不扣钱', () => {
  const game = new Orders(kitchen, () => {})
  game.request(diner, lamb)
  game.cancel()
  assert.equal(game.wallet, 100)
  game.wallet = 1
  game.request(diner, lamb)
  assert.equal(game.purchase, '')
  assert.equal(game.wallet, 1)
})
