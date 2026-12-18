import { centralShops, storefront } from '../src/frontages.ts'
import { markets, bridges, buildings, bays, laneLots, layers, at, en } from '../src/survey.ts'
import { invalid, counter, parseLayout } from '../src/layout.ts'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { blocked, initial, length } from '../src/layout.ts'
import { walkMap } from '../src/path.ts'
import { gates, channels, places, photos, westWalk } from '../src/geography.ts'

const map = walkMap(initial)
test('同名双门大小有别，六条通道可双向通行，门柱与围栏不可穿越', () => {
  const [large, small] = gates
  assert.equal(large.name, small.name)
  assert.notEqual(large.z, small.z)
  assert.ok(large.lanes > small.lanes)
  for (const g of gates) {
    for (const z of channels(g)) {
      for (const direction of [-1, 1]) {
        const path = map.route({ x: g.x + 5 * direction, z }, { x: g.x - 5 * direction, z })
        assert.ok(path.some((p) => p.x === g.x && p.z === z))
        for (const p of path) assert.ok(!blocked(p, initial))
      }
      for (const k of [-1, 1]) assert.ok(blocked({ x: g.x, z: z + k }, initial))
    }
  }
  assert.ok(blocked({ x: -77, z: -22 }, initial))
})

test('所有地标落点可站立并能步行到街心', () => {
  for (const {
    name,
    walk: [x, z],
  } of places) {
    assert.equal(blocked({ x, z }, initial), false, name)
    const end = { x: 0, z: 0 },
      path = map.route({ x, z }, end)
    assert.ok(path.length, name)
    assert.ok(length(path[0], { x, z }) < 0.6, name)
    assert.deepEqual(path.at(-1), end, name)
    for (const point of path) assert.equal(blocked(point, initial), false, name)
  }
})
test('环湖小门外沿横街可直达汉驿大门，不用穿教学楼', () => {
  const path = westWalk.slice(1).flatMap((goal, index) => map.route(westWalk[index], goal))
  assert.ok(path.some((p) => p.x === gates[0].x && Math.abs(p.z - gates[0].z) < 4))
  for (const p of path) assert.equal(blocked(p, initial), false)
  assert.ok(path.some((p) => p.x === gates[1].x && Math.abs(p.z - gates[1].z) < 2))
  assert.ok(path.every((p) => p.x <= -66 && p.x >= -83))
})
test('查看器坐标、楼体关系、南北门与门牌不丢失', () => {
  assert.equal(buildings.length, 161 - 3 + 151)
  assert.equal(layers.roads.length, 353)
  assert.equal(layers.shops.length, 123)
  assert.equal(layers.photo_spots.length, 11)
  assert.deepEqual(at(2, -6), { x: gates[0].x, z: gates[0].z })
  assert.deepEqual(en({ x: places[3].center[0], z: places[3].center[1] }), [42, 486])
  for (const shop of centralShops) assert.ok(storefront(shop.name), shop.name)
  for (const lot of laneLots)
    assert.equal(blocked(at(lot.e + lot.sign * 4.7, lot.n), initial), false, lot.doors[0].name)
  const ids = [...laneLots.flatMap((l) => l.doors), ...centralShops, ...bays.flatMap((b) => b.doors)].map(
    (s) => s.id,
  )
  assert.equal(new Set(ids).size, layers.shops.filter((s) => !s.name.includes('(POI)')).length)
})
test('四个摆摊区都能放摊、存档和走到餐台', () => {
  for (const area of markets) {
    const plot = { ...initial[0], key: 'new', ...area.center }
    assert.equal(invalid(plot, initial), '', area.name)
    const all = [...initial, plot]
    assert.deepEqual(
      parseLayout(
        JSON.stringify(all),
        initial.map((s) => s.id),
      ),
      all,
    )
    const target = counter(plot),
      path = walkMap(all).route({ x: plot.x + 3, z: plot.z + 3 }, target)
    assert.ok(path.length > 0)
    assert.ok(length(path.at(-1), target) < 0.61)
    for (const pt of path) assert.equal(blocked(pt, all), false)
  }
})

test('桥面双向连续，不能从侧面穿出护栏', () => {
  for (const bridge of bridges) {
    const [a, b] = bridge.pts
    const dx = b[0] - a[0],
      dy = b[1] - a[1],
      len = Math.hypot(dx, dy)
    for (let i = 0; i <= 100; i++) {
      const e = a[0] + (dx * i) / 100,
        n = a[1] + (dy * i) / 100
      assert.ok(!blocked(at(e, n), initial), bridge.name)
      for (const k of [-1, 1]) {
        const w = (bridge.width * k) / (len * 2)
        assert.ok(blocked(at(e + w * dy, n - w * dx), initial), bridge.name)
      }
    }
    for (const [u, v] of [
      [a, b],
      [b, a],
    ])
      assert.ok(map.route(at(u[0], u[1]), at(v[0], v[1])).length > 0)
  }
})
test('实景机位保留调查方向，初始摊车不挡落脚点', () => {
  for (const [i, p] of photos.entries()) {
    const [x, z, yaw] = p.walk
    assert.equal(yaw, -90 - layers.photo_spots[i].look)
    assert.ok(!blocked({ x, z }, initial), p.name)
  }
})
