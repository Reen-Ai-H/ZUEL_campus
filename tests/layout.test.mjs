import { test } from 'node:test'
import assert from 'node:assert/strict'
import { History, initial, parseLayout, invalid, extents, blocked, counter } from '../src/layout.ts'
const ids = initial.map((s) => s.id)
test('初始摊位都能取餐，存档可往返', () => {
  assert.deepEqual(parseLayout(JSON.stringify(initial), ids), initial)
  for (const plot of initial) assert.equal(blocked(counter(plot), initial), false)
})
test('碰撞、旋转、越界及非法存档', () => {
  const plot = { ...initial[0], key: 'other' }
  assert.ok(invalid(plot, initial))
  assert.ok(invalid({ ...plot, x: 27 }, []))
  assert.equal(extents({ ...plot, r: Math.PI / 2 }).z, 1.8)
  for (const bad of [{ key: 'shop' }, { color: '" onclick="abc' }, { x: 500 }, { r: 0.6 }])
    assert.throws(() => parseLayout(JSON.stringify([{ ...plot, ...bad }]), ids))
})
test('撤销、重做及分支', () => {
  const h = new History(initial)
  h.commit([])
  h.undo()
  assert.equal(h.value, initial)
  h.redo()
  assert.equal(h.value.length, 0)
  h.undo()
  h.commit(initial.slice(0, 2))
  h.redo()
  assert.equal(h.value.length, 2)
})
