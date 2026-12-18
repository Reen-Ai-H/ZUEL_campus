import test from 'node:test'
import assert from 'node:assert/strict'
import {position,bumps,stops} from '../src/course.js'
import {circuit} from '../src/circuit.js'
import {rideLine,timeToLand,onCable,landing,medals,duration} from '../src/zipline.js'
import {blocked} from '../src/layout.ts'
import {accounts} from '../src/service.js'

function race(random=()=>.99){
 let ledger=accounts(),marks=[],notices=[],result=[]
 const r=circuit({data:ledger,random,award:n=>ledger.coins+=n,celebrate:n=>marks.push(n),toastFx:s=>notices.push(s),finish:(...s)=>result.push(s)})
 let t=0
 function pass(d,lane=0,v=5,back=false){
   const p=position(d,lane)
   return r.step(.083,{...p,yaw:p.angle+(back?0:Math.PI)},{speed:v},t+=.083)
 }
 return {ledger,marks,result,pass,notices}
}
test('环校赛全程打卡、减速与重复结算保护',()=>{
 const r=race(()=>0)
 for(let i=0;i<position.lengthM;i++)r.pass(i)
 const end=r.pass(position.lengthM),time=r.ledger.race
 assert.equal(end.next,9)
 assert.equal(end.falls,0)
 assert.equal(end.splits.length,9)
 assert.equal(r.marks.length,9)
 assert.equal(r.ledger.coins,stops.length*5+bumps.length)
 for(let j=0;j<4;j++)assert.deepEqual(r.pass(j),end)
 assert.equal(time,r.ledger.race)
 assert.equal(r.ledger.coins,53)
 assert.equal(r.result.length,1)
})
test('错过拱门后需从正面补打，逆行与退出无提前奖励',()=>{
 const r=race()
 for(let i=0;i<188;i++)r.pass(i)
 for(let i=188;i<194;i++)r.pass(i,4)
 assert.match(r.pass(195,4).warning,/漏过/)
 assert.equal(r.marks.length,0)
 r.pass(191,0,4,true)
 assert.match(r.pass(186,0,4,true).warning,/逆行/)
 r.pass(187)
 assert.equal(r.pass(191).next,1)
 assert.equal(r.pass(194).next,1)
 assert.deepEqual(r.marks,[0])
 assert.equal(r.ledger.coins,0)
 assert.equal(r.ledger.race,0)
})
test('高速压带会摔倒，扶起后不二次触发同一道',()=>{
 const r=race(()=>0)
 const b=bumps[0]
 for(let i=0;i<b;i++)r.pass(i)
 assert.ok(r.pass(b+1,0,13).tumble>1)
 for(let i=0;i<18;i++)r.pass(b+1)
 assert.equal(r.pass(b+2).tumble,0)
 r.pass(b-2,0,4,true)
 assert.equal(r.pass(b+1,0,13).tumble,0)
 assert.equal(r.notices.filter(x=>x.includes('摔')).length,1)
})
test('滑索全程连续且可安全走出，出口受阻换侧',()=>{
 const p=landing((q,r)=>blocked(q,[],r))
 assert.ok(p)
 assert.equal(onCable(0),0)
 assert.equal(onCable(duration.rise+duration.travel),1)
 assert.ok(landing(q=>q.z>856)?.sign===-1)
 assert.equal(landing(()=>true),null)
 for(let t=0;t<timeToLand;t+=.2){
  assert.ok(onCable(t+.2)-onCable(t)<.009)
  assert.ok(onCable(t+.2)>=onCable(t))
 }
})
test('滑索退出、未达标、再玩提升、同分重玩和重复结算',()=>{
 const data=accounts(),awards=[]
 const start=()=>rideLine(data,n=>{awards.push(n);data.coins+=n},()=>{})
 let line=start()
 line.step(16,0)
 assert.equal(data.coins,0)
 assert.equal(data.air,0)
 line=start()
 let low=line.step(timeToLand,0)
 assert.ok(low.finished&&!low.success)
 assert.equal(low.points,medals.filter(c=>!c.side).length)
 assert.equal(data.air,low.points)
 for(let i=0;i<2;i++){
  line=start()
  let s=line.step(.01,0)
  for(let j=0;j<1500&&!s.finished;j++)s=line.step(.04,s.next?.side||0)
  assert.equal(s.points,68)
  assert.ok(s.finished&&s.success)
  assert.equal(s.top,68)
  assert.equal(s.gain,i?0:68-low.points)
  assert.deepEqual(line.step(1,0),s)
  assert.equal(data.coins,68)
 }
 assert.deepEqual(awards,[low.points,68-low.points])
})
