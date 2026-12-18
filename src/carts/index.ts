import type * as THREE from 'three'
import {streetCart} from '../griddle/cart.js'
import { stalls } from './signs'

export const catalog: { id: string; name: string; color: string; description: string }[] = stalls.map(
  ({ id, name, color, description }) => ({ id, name, color, description }),
)

export function bindMenus(menus: import('../orders').Info['stalls']) {
  for (const stall of stalls) {
    const source = menus.find((s) => s.id === stall.id)
    if (!source?.dishes.length) throw new Error('厨房菜单缺少 ' + stall.id)
    stall.menu = source.dishes.map((d) => [d.name, d.price])
  }
}

export function createCart(id: string, title?: string, color?: string,serial=0): THREE.Group {
  const base = stalls.find((s) => s.id === id)
  if (!base || !base.menu.length) throw new Error('未知摊位或尚未绑定菜单 ' + id)
  const stall = { ...base, name: title?.trim() || base.name, color: color || base.color,custom:!!color }
  return streetCart(stall,serial)
}
