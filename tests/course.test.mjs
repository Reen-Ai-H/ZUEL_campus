import { test } from 'node:test'
import assert from 'node:assert/strict'
import { position, stops, bumps, risk } from '../src/course.js'
import { deck, at, en } from '../src/survey.ts'
import { blocked, diner, initial } from '../src/layout.ts'
import { outside } from '../src/terrain.ts'
test('环校赛从文泰出发，过九孔桥和青云桥后回到起点', () => {
  assert.equal(stops.length, 9)
  assert.equal(stops.at(-1)[0], position.lengthM)
  assert.deepEqual(en(position(0)), en(position(position.lengthM)))
  assert.ok(position.lengthM > 3400 && position.lengthM < 3500)
  for (let d = 0; d < position.lengthM; d += 0.2)
    assert.equal(outside(position(d), 0.45), false, '赛道受阻 ' + d)
  assert.equal(bumps.length, 8)
  for (let i = 1; i < stops.length; i++) assert.ok(stops[i][0] > stops[i - 1][0])
  assert.ok(deck(at(775, 20)) > 3.6)
  assert.ok(!outside(at(775, 20), 0.4) && outside(at(775, 10), 0.4))
  assert.equal(risk(6), 0)
  assert.ok(risk(8) < risk(12) && risk(12) < risk(14) && risk(14) < 1)
})
test('一楼手抓饭右侧过道能走到底，吧台与餐桌保留碰撞', () => {
  for (let z = -6; z >= -12.3; z -= 0.15) assert.equal(blocked({ x: 1.34, z }, [...initial, diner]), false)
  for (const x of [0, 2.4]) assert.ok(blocked({ x, z: -9 }, [...initial, diner]))
})

test('西苑四处巷口按墙线通行，侧面墙体不能穿过',()=>{
 for(const [x,side,radius] of [[-18.3,-1,1.5],[10.6,-1,1.6],[-10.6,1,1.6],[18.3,1,1.5]]){
  for(let j=0;j<=92;j++){
    const z=side*(7.378+j*.099)
    assert.equal(blocked({x,z},[...initial,diner],.278),false,'巷口不可走 '+x+' / '+z)
    if(Math.abs(z)<8.1||Math.abs(z)>15.97)continue
    for(const sign of [-1,1])
      assert.equal(outside({x:x+sign*(radius+.12),z},.217),true,'墙被穿透 '+x+' / '+z)
  }
 }
})
