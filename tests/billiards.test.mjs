import {billiards,table} from '../src/billiards.js'
import {test} from 'node:test'
import assert from 'node:assert/strict'
function settle(game,frames=60){
 for(let i=0;i<frames*12&&(game.s.rolling||game.s.stroke>0);i++)game.step(1/frames)
 assert.ok(!game.s.rolling&&!game.s.stroke)
}
test('瞄准线和第一颗球的碰撞、落袋、杆数一致',()=>{
 const strikes=[]
 const g=billiards(0,(...a)=>strikes.push(a))
 g.adjust(Math.atan2(.776,1.604),.568)
 const line=g.guide()
 assert.equal(line.hit.id,1)
 assert.ok(line.object.x>g.balls[1].x)
 assert.ok(g.strike())
 assert.equal(g.strike(),false)
 settle(g)
 assert.ok(!g.balls[1].active)
 assert.equal(g.s.potted,1)
 assert.equal(g.s.shots,1)
 assert.ok(strikes.some(q=>q[0]==='pocket'))
})
test('白球入袋后自动回到合法空位，其他球的状态保留',()=>{
 const g=billiards()
 g.adjust(Math.atan2(-table.z-g.cue.z,-g.cue.x),.7)
 g.strike();settle(g)
 assert.equal(g.s.fouls,1)
 assert.equal(g.s.potted,0)
 assert.ok(g.cue.active)
 assert.ok(g.balls.slice(1).every(b=>b.active&&Math.hypot(g.cue.x-b.x,g.cue.z-b.z)>2*table.r))
})
test('打空和碰库会消耗杆数，不会多算进球',()=>{
 const g=billiards()
 for(let i=0;i<8;i++){g.adjust(Math.PI,.05);g.strike();settle(g)}
 assert.ok(g.s.over)
 assert.equal(g.s.shots,8)
 assert.equal(g.s.potted,0)
 assert.equal(g.strike(),false)
})
test('不同帧率下的球阵会散开，运动没有穿过库边',()=>{
 for(const fps of [22,60,120]){
   const g=billiards(1)
   g.adjust(0,1);g.strike();settle(g,fps)
   assert.ok(g.balls.filter(b=>Math.abs(b.z)>.15).length>=2)
   assert.ok(g.balls.filter(b=>b.active).every(b=>Math.abs(b.x)<table.x&&Math.abs(b.z)<table.z))
 }
})
