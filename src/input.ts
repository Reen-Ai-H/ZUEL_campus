import { type Stage } from './stage'
import { type Orders } from './orders'
import { type Plot, diner, counter, length } from './layout'
import { $, panel, btn, icon, esc } from './hud'

interface Interaction {
  canvas: HTMLCanvasElement
  world: Stage
  orders: Orders
  readonly draft?: Plot
  readonly snap: boolean
  find: (key: string) => Plot | undefined
  open: (page: string) => void
  close: () => void
  inspect: (plot: Plot) => void
  begin: (plot: Plot) => void
  updateGhost: () => void
  place: () => void
  action: (value: string) => void
}
// A single binding for pointer, touch and keyboard. Read the current draft on every input.
export function bindInput(state: Interaction) {
  const { canvas, world, orders, find, open, close, inspect, begin, updateGhost, place, action } = state
  let pointer:
    | {
        x: number
        y: number
        id: number
        lastX: number
        lastY: number
        moved: boolean
        pick?: Plot
        offset?: { x: number; z: number }
      }
    | undefined
  const pointers = new Map<number, string>()
  canvas.tabIndex = -1
  const binding = {
    onTap: (_x: number, _y: number): boolean => false,
    reset() {
      world.keys.clear()
      pointers.clear()
      if (pointer && canvas.hasPointerCapture(pointer.id)) canvas.releasePointerCapture(pointer.id)
      pointer = undefined
      world.controls.enabled = !canvas.inert && !world.walking && !state.draft
    },
  }
  function blocked() {
    return canvas.inert || $('hud').classList.contains('playing') || !!$('loading')
  }
  function aim(x: number, y: number) {
    const preview = state.draft
    if (!preview) return
    const p = world.hit(x, y, false).point
    if (!p) return
    const precision = state.snap ? 2 : 100
    preview.x = Math.round((p.x + (pointer?.offset?.x ?? 0)) * precision) / precision
    preview.z = Math.round((p.z + (pointer?.offset?.z ?? 0)) * precision) / precision
    updateGhost()
  }
  // Reserve the pointer before OrbitControls starts panning. A tap still opens the inspector.
  canvas.addEventListener(
    'pointerdown',
    (e) => {
      if (blocked() || e.button !== 0 || pointer || (!world.walking && !e.isPrimary)) return
      canvas.setPointerCapture(e.pointerId)
      pointer = { id: e.pointerId, x: e.clientX, y: e.clientY, lastX: e.clientX, lastY: e.clientY, moved: false }
      if ($('hud').hidden || state.draft || world.walking || orders.purchase) return
      const hit = world.hit(e.clientX, e.clientY)
      const plot = hit.key ? find(hit.key) : undefined
      if (plot && plot !== diner && hit.point) {
        pointer.pick = plot
        pointer.offset = { x: plot.x - hit.point.x, z: plot.z - hit.point.z }
        world.controls.enabled = false
      }
    },
    true,
  )
  canvas.onpointermove = (e) => {
    if (blocked() || (pointer && e.pointerId !== pointer.id)) return
    if (pointer) {
      if (Math.hypot(pointer.x - e.clientX, pointer.y - e.clientY) > 5) pointer.moved = true
      if (pointer.moved && pointer.pick && !state.draft) begin(pointer.pick)
      if (world.walking && $('panel').hidden) world.turn(e.clientX - pointer.lastX, e.clientY - pointer.lastY)
      pointer.lastX = e.clientX
      pointer.lastY = e.clientY
    }
    if (state.draft) aim(e.clientX, e.clientY)
  }
  canvas.onpointercancel = canvas.onlostpointercapture = (e: PointerEvent) => {
    if (pointer?.id !== e.pointerId) return
    if (pointer?.pick) {
      close()
      world.controls.enabled = !world.walking
    }
    pointer = undefined
  }
  canvas.onpointerup = (e) => {
    if (pointer?.id !== e.pointerId) return
    const click = !pointer.moved && Math.hypot(pointer.x-e.clientX,pointer.y-e.clientY) <= 5
    if (blocked()) return binding.reset()
    if (pointer?.pick && state.draft && pointer.moved) {
      aim(e.clientX, e.clientY)
      pointer = undefined
      place()
      return
    }
    if (pointer?.pick) world.controls.enabled = true
    pointer = undefined
    if ($('hud').hidden || !click || e.button !== 0) return
    if (state.draft) {
      aim(e.clientX, e.clientY)
      place()
      return
    }
    if (world.walking && !$('panel').hidden) return close()
    if (world.walking && binding.onTap(e.clientX, e.clientY)) return
    const h = world.hit(e.clientX, e.clientY)
    if (h.key) {
      const s = find(h.key)
      if (s) {
        if (world.walking && length(world.player, counter(s)) > 2.25) world.approach(s)
        inspect(s)
      }
    } else if (h.visitor !== undefined && !world.walking) {
      const c = world.crowd[h.visitor]
      close()
      open('person')
      panel(
        '逛街的同学',
        `<p>${esc(c.activity)}</p>${btn('take:' + h.visitor, 'Footprints', '从这里开始逛', 'wide primary')}`,
      )
    } else close()
  }
  window.addEventListener('keydown', (e) => {
    if (blocked()) return
    if (e.code === 'Escape') {
      if ($('hud').hidden) {
        $('hud').hidden = false
        return
      }
      return close()
    }
    if (e.target instanceof HTMLElement && (e.target.matches('input,textarea,select') || e.target.isContentEditable)) return
    if (!$('panel').hidden) return
    if (e.ctrlKey || e.metaKey) {
      if (e.code === 'KeyZ') {
        e.preventDefault()
        action(e.shiftKey ? 'redo' : 'undo')
      }
      return
    }
    if (e.code === 'KeyH' && !e.repeat && !state.draft) {
      close()
      $('hud').hidden = !$('hud').hidden
      return
    }
    if (e.code === 'Space' && e.target instanceof HTMLButtonElement) return
    if (e.code === 'Space') e.preventDefault()
    if (e.repeat) return
    if ($('panel').hidden) world.keys.add(e.code)
    if ($('hud').hidden && !['Space', 'KeyV'].includes(e.code)) return
    const key = (
      {
        KeyP: 'pause',
        KeyR: state.draft ? 'rotate' : '',
        KeyG: state.draft ? 'snap' : '',
        KeyV: world.walking ? 'first' : 'walk',
        KeyE: world.walking ? 'eat' : '',
        Digit1: 'speed:1',
        Digit2: 'speed:2',
        Digit3: 'speed:4',
      } as Record<string, string>
    )[e.code]
    if (key) action(key)
  })
  window.addEventListener('keyup', (e) => world.keys.delete(e.code))
  window.addEventListener('blur', binding.reset)
  for (const b of $('pad').querySelectorAll('button')) {
    const code = b.dataset.action!
    b.onpointerdown = (e) => {
      if (blocked() || !$('panel').hidden) return
      b.setPointerCapture(e.pointerId)
      pointers.set(e.pointerId,code)
      world.keys.add(code)
    }
    b.onlostpointercapture = b.onpointercancel = b.onpointerup = (e: PointerEvent) => {
      if (pointers.delete(e.pointerId) && ![...pointers.values()].includes(code)) world.keys.delete(code)
    }
  }
  document.onfullscreenchange = () => {
    document.querySelector('[data-action="fullscreen"]')!.innerHTML = icon(
      document.fullscreenElement ? 'Minimize' : 'Maximize',
    )
  }
  return binding
}
