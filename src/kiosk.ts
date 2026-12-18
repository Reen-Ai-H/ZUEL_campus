import * as T from 'three'
import { clearCart } from './griddle/catalogue.js'
import { createCart } from './carts'
import { person } from './people'
import { current, type Orders } from './orders'
import { diner, type Plot } from './layout'

// A stand owns the cart's private GPU resources. Actor geometry is shared.
export function release(group: T.Group) {
  if (group.userData.hawker) clearCart(group)
  else group.removeFromParent()
}
export function kiosk(plot: Plot, index: number) {
  const group = new T.Group(),
    shop = plot.key === diner.key
  const model = shop ? new T.Group() : createCart(plot.id, plot.title, plot.color,index)
  const chef = person(index, true)
  group.add(model, chef.body)
  chef.body.position.z = shop ? -.21 : -.454
  if(shop)chef.body.position.y=.032
  chef.body.scale.setScalar(shop?1.032:1.068)
  group.rotation.y = plot.r
  group.position.set(plot.x, 0, plot.z)
  group.userData.plot = plot.key
  const utensil = ['bbq','jitui','youyu','eyichi','jijia','tiaopi','shengjian','meihuagao','danroubao'].includes(plot.id) ? '@tongs'
    : ['lengmian','jianbing','jiangxiangbing'].includes(plot.id) ? '@slice' : plot.id === 'tea' ? '@whisk' : '@spoon'
  let inHand = ''
  function step(t: number, dt: number, orders: Orders, eye: T.Vector3) {
    const j = orders.jobs.get(plot.key),
      tool = current(j)?.tool
    const target =
      tool === 'fetch_ingredient' || tool === 'inspect_storage' ? -0.63 : tool === 'check_recipe_book' ? 0.6 : 0
    const dx = target - chef.body.position.x
    chef.body.position.x += dx * Math.min(1, dt * 7)
    chef.body.rotation.y = dx * 1.1
    const cooking = tool === 'use_station'
    const prop = !tool || j?.complete ? '' :
      tool === 'serve_order'
        ? j?.remake?.name||j?.ticket?.order.dish || ''
        : cooking
          ? utensil
          : tool === 'fetch_ingredient' || tool === 'substitute'
            ? plot.id === 'tea' ? '@whisk' : '@tray'
            : tool === 'check_recipe_book' ? '@ticket' : ''
    if (prop !== inHand) {
      chef.hold(prop)
      inHand = prop
    }
    const dist = group.position.distanceTo(eye)
    chef.pose(t, Math.abs(dx), !!tool && !j?.complete, 0, dist)
    if(!shop)model.userData.updateCart?.(t,dist,cooking)
  }
  return {
    plot,
    group,
    step,
    chef,
    dispose() {
      release(model)
      group.removeFromParent()
    },
  }
}
