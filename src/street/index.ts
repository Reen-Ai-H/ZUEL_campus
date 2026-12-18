import { campus } from './campus'
import * as T from 'three'
import {marketStreet} from '../market/index.js'
import { Batch, Palette, skipLayout } from './batch'
import { ground, details } from './lane'

export function buildStreet(scene: T.Scene) {
  const palette = new Palette()
  const root = new T.Group()
  root.name = '南湖 · 政院小区'
  scene.add(root)
  const batch = (name: string) => new Batch(palette, root, name)
  const base = batch('街巷')
  const far = batch('西侧门面'),
    near = batch('东侧门面')
  ground(base)

  // The physical elevations replace the old flat façades. Preserve the
  // established random sequence for every tree and market outside this block.
  const xiyuan=marketStreet(root)
  skipLayout(2163 + 2336 + 1048)
  near.group.rotation.y = Math.PI
  details(far,'west')
  details(near,'east')
  skipLayout(774 + 688)
  for (const b of [base,far,near]) b.end()
  const animate = campus(palette, root)
  palette.signs.map!.needsUpdate = true
  const kitchenLight = new T.PointLight(0xffd399, 5.2, 6.8, 1.75)
  kitchenLight.position.set(-0.44, 2.7, -9.71)
  root.add(kitchenLight)
  const look = new T.Vector3()
  near.group.visible = false
  return {
    xiyuan,
    update(
      _seconds: number,
      overhead: boolean,
      camera: T.Camera,
      night: boolean,
      market: boolean,
      level: number,
    ) {
      camera.getWorldDirection(look)
      // View down the street: both façades can be shown. A cutaway is needed on the camera side.
      const side = look.z,
        flat = Math.abs(side) < 0.04 && Math.abs(look.y) > 0.93
      far.group.visible = !market || !overhead || (flat ? camera.position.z >= 0 : side < 0.095)
      near.group.visible = !market || !overhead || (flat ? camera.position.z < 0 : side > -0.095)
      animate(night, camera.position, overhead && market, overhead, _seconds,far.group.visible,near.group.visible)
      xiyuan.update(camera,far.group.visible,near.group.visible,level,_seconds)
      palette.light.opacity = night ? 0.46 : 0.17
      palette.signs.emissiveIntensity = night ? 0.92 : 0.44
      kitchenLight.intensity = night ? 3.8 : 2.1
    },
  }
}
