import { Vector3 } from 'three'
import { places } from './geography'
import { btn } from './hud'
import type { Stage } from './stage'

// The labels use the game's projection so they follow pan, rotation and zoom.
const landmarks = [
  [0, '西北1门 · 小吃街', 4],
  [4, '西北1门 · 环湖', 4],
  [1, '西苑小吃街', 6],
  [6, '文泰楼', 12],
  [7, '逸夫图书馆', 13],
  [8, '环湖操场', 1],
  [9, '文济楼', 9],
  [10, '文瀚楼', 15],
  [11, '文澴楼', 11],
  [12, '环湖公寓', 6],
  [16, '中原楼', 24],
  [3, '政院小区北门', 12],
  [17, '易乐源', 6],
  [18, '江湖区', 6],
  [19, '晓湖园', 10],
  [20, '云湖园', 7],
  [22, '政院小区', 12],
  [24, '文泉楼', 17],
  [32, '九孔桥', 6],
  [33, '文波楼', 28],
  [34, '文澜楼', 19],
  [36, '南湖音乐会', 5],
  [25, '旧体育场', 1],
  [26, '南湖会堂', 12],
  [28, '青云桥', 2],
  [30, '新体育场', 4],
  [31, '治国路北门', 3],
] as const
export function mapPins(world: Stage, hud: HTMLElement) {
  const layer = document.createElement('div')
  layer.id = 'landmarks'
  hud.prepend(layer)
  const pins = landmarks.map(([index, label, h]) => {
    const {
      center: [x, z],
    } = places[index]
    layer.insertAdjacentHTML(
      'beforeend',
      btn('place:' + index, null, label, index === 0 || index === 4 ? 'gatePin' : ''),
    )
    return { button: layer.lastElementChild as HTMLButtonElement, worldPoint: new Vector3(x, h, z) }
  })
  const screen = new Vector3()
  return (busy: boolean) => {
    layer.hidden = busy || world.walking || world.camera.position.distanceTo(world.controls.target) < 240
    if (layer.hidden) return
    const used: { x: number; z: number; w: number }[] = []
    for (const { button, worldPoint } of pins) {
      screen.copy(worldPoint).project(world.camera)
      const x = Math.round(((1 + screen.x) * innerWidth) / 2),
        z = Math.round(((1 - screen.y) * innerHeight) / 2),
        w = button.offsetWidth / 2
      const skip =
        x < 85 + w ||
        x > innerWidth - w - 12 ||
        z < 89 ||
        z > innerHeight - 72 ||
        used.some((p) => Math.abs(p.x - x) < w + p.w + 5 && Math.abs(p.z - z) < 35)
      button.style.visibility = skip ? 'hidden' : 'visible'
      if (skip) continue
      button.style.left = x + 'px'
      button.style.top = z + 'px'
      used.push({ x, z, w })
    }
  }
}
