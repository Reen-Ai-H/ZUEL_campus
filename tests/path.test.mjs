import { test } from 'node:test'
import assert from 'node:assert/strict'
import { initial, blocked, counter, diner, length } from '../src/layout.ts'
import { walkMap } from '../src/path.ts'
test('街心到每一个取餐台都有可达路径', () => {
  const map = walkMap(initial)
  for (const s of [...initial, diner]) {
    const to = counter(s)
    const route = map.route({ x: 0, z: 0 }, to)
    assert.ok(route.length)
    for (const point of route) assert.equal(blocked(point, initial), false)
    assert.ok(length(route.at(-1), to) < 0.65)
  }
})
