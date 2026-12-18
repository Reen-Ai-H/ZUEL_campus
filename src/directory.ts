import { storefront, centralShops, shopRows, upperSigns } from './frontages'
import { $, btn, esc, panel } from './hud'
import { places, photos, type Place } from './geography'
import { at, bays, southLane, laneLots, buildings, extent, layers } from './survey'

type Entry = { place: Place; kind: string }
const index: Entry[] = places.map((place) => ({ place, kind: '地标' }))
for (const shop of layers.shops) {
  const central = centralShops.includes(shop) ? storefront(shop.name) : undefined
  const bay = bays.find((b) => b.doors.includes(shop))
  const sign = shop.side.endsWith('W') ? 1 : -1
  const lane = laneLots.find((b) => b.doors.includes(shop))
  const n = central ? central.n : bay ? (bay.u + bay.v) / 2 : (lane?.n ?? shop.y)
  const e = central ? central.e : bay ? bay.face : (lane?.e ?? shop.x)
  const { x, z } = at(e, n)
  const shopView: Place = {
    name: shop.name,
    center: [x, z],
    eye: [0.8, 3.75, sign * 6.7],
    walk: [x, z + sign * 4.7, sign > 0 ? 0 : 180],
    aim: central?.aim ?? 3 + 1.7 * Math.max(0, (bay ?? lane)?.doors.indexOf(shop) ?? 0),
    pitch: -0.23,
  }
  index.push({
    place: shopView,
    kind: shop.name.includes('(POI)') ? '地图地点' : shop.side.startsWith('lane') ? '支巷约位' : '主街调查',
  })
}
// 旧标注中的补充门牌也可检索，明确区分来源。
for (const name of [...shopRows.map(([name]) => name), ...upperSigns.values()]) {
  if (index.some((i) => i.place.name.includes(name))) continue
  const { e, n, aim } = storefront(name)!
  const { x, z } = at(e, n),
    sign = z < 0 ? 1 : -1
  index.push({
    kind: '街景补充',
    place: {
      name,
      center: [x, z],
      eye: [0.9, 3.52, sign * 7.1],
      walk: [x, z + sign * 5.7, sign === 1 ? 0 : 180],
      aim,
      pitch: -0.28,
    },
  })
}
for (const [i, name] of southLane.entries()) {
  if (index.some((v) => v.place.name === name)) continue
  const { x, z } = at(-152 + i * 10, 5)
  index.push({
    kind: '横街约位',
    place: { name, center: [x, z], eye: [-9, 3, 1], walk: [x - 6, z, -90], aim: 2.61, pitch: -0.18 },
  })
}
for (const b of buildings) {
  if (!('name' in b) || !b.name || index.some((v) => v.place.name.includes(b.name))) continue
  const { left, right, top, bottom } = extent(b.poly)
  const c = at((left + right) / 2, (top + bottom) / 2),
    span = Math.max(30, right - left, top - bottom)
  index.push({
    kind: '校园建筑',
    place: {
      name: b.name,
      center: [c.x, c.z],
      eye: [span * 1.12, span * 0.78, span * 0.52],
      walk: [top - 55, c.z, 90],
      aim: 6,
      pitch: -0.24,
    },
  })
}
for (const road of layers.roads) {
  if (!road.name || index.some((v) => v.place.name.includes(road.name))) continue
  const [e, n] = road.pts[Math.floor(road.pts.length / 2)]
  const { x, z } = at(e, n)
  index.push({
    kind: '道路',
    place: { name: road.name, center: [x, z], eye: [-35, 67, 34], walk: [x, z, -90] },
  })
}
for (const poi of layers.pois) {
  if (!poi.name || index.some((v) => v.place.name === poi.name)) continue
  const c = at(poi.x, poi.y)
  index.push({
    kind: '地图地点',
    place: { name: poi.name, center: [c.x, c.z], eye: [32, 34, 18], walk: [c.x, c.z, 90] },
  })
}
export function destination(id: string) {
  const [kind, n] = id.split(':')
  return kind === 'photo' ? photos[+n] : index[+n].place
}
export function directory() {
  const place = (i: number) => btn('place:' + i, 'MapPin', places[i].name, 'line')
  const group = (title: string, numbers: number[]) => '<h3>' + title + '</h3>' + numbers.map(place).join('')
  panel(
    '逛逛南湖',
    `
  <input id="lookup" type="search" autocomplete="off" placeholder="查店名、道路、教学楼或宿舍" aria-label="搜索南湖地点"/>
  <div id="results" hidden></div>
  <div id="placesList">
  <div class="atlases">${btn('place:13', 'Map', '校区全景', 'primary')}${btn('place:23', 'Map', '西苑整街', 'primary')}</div>
  ${btn('stroll', 'Route', '步行导览 · 环湖小门至西苑大门', 'line')}
  <details class="angles"><summary>实景机位 · 11 处</summary><p>按资料中的朝向取景。部分站位移至路面，易乐源室内机位移到档口旁。数字为与原点的距离，遇到摊车会就近避让。</p>
   ${photos.map((p, i) => btn('photo:' + i, 'Camera', esc(p.name) + (p.offset ? ' · 约' + p.offset.toFixed(1) + '米' : ''), 'line')).join('')}
  </details>
  ${group('西苑与校门', [0, 4, 5, 14, 15, 1, 2, 3, 17, 18, 22, 21])}
  ${group('南湖一日', [35,32,33,34,36,37,38,39])}
  ${group('教学区与环湖', [6, 7, 16, 27, 8, 9, 10, 11, 12, 19, 20, 24, 25, 26, 28, 29, 30, 31])}
  <p class="credits">道路与建筑数据 © OpenStreetMap 贡献者 · ODbL<br>店面依据南湖街面调查，部分位置为估算。</p>
  </div>`,
  )
  const input = $<HTMLInputElement>('lookup')
  input.oninput = () => {
    const q = input.value.trim().toLowerCase()
    $('placesList').hidden = !!q
    const list = $('results')
    list.hidden = !q
    if (!q) return
    const entries = index
      .map((entry, i) => ({ ...entry, i }))
      .filter((e) => e.place.name.toLowerCase().includes(q))
    list.innerHTML =
      '<p>' +
      entries.length +
      ' 个地点 · 选择后前往</p>' +
      entries
        .map(
          ({ place, kind, i }) =>
            `<button data-action="poi:${i}" class="line"><span>${esc(place.name)}</span><small>${kind}</small></button>`,
        )
        .join('')
  }
}
