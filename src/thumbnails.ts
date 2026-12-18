import * as T from 'three'
import { createCart } from './carts'
const cache = new Map<string, string>()
let renderer: T.WebGLRenderer
// Render the actual cart models on demand, outside the main scene.
export function thumbnails() {
  const imgs = Array.from(document.querySelectorAll<HTMLImageElement>('[data-cart]'))
  if (!renderer) {
    renderer = new T.WebGLRenderer({ alpha: true, antialias: true })
    renderer.setSize(258, 170)
    renderer.toneMapping = T.ACESFilmicToneMapping
  }
  const scene = new T.Scene(),
    camera = new T.OrthographicCamera(-3.15, 3.15, 2.1, -2.1, 0.1, 40)
  camera.position.set(4.2, 5.4, 10)
  camera.lookAt(0, 1.58, 0)
  const sun = new T.DirectionalLight(0xffe8c5, 2.5)
  sun.position.set(3, 6, 6)
  scene.add(sun, new T.HemisphereLight(0xffffff, 0xffddbf, 1.9))
  function next() {
    const img = imgs.shift()
    if (!img?.isConnected) return
    const id = img.dataset.cart!
    if (!cache.has(id)) {
      const m = createCart(id)
      scene.add(m)
      renderer.render(scene, camera)
      cache.set(id, renderer.domElement.toDataURL())
      m.removeFromParent()
      m.traverse((o) => {
        if (o instanceof T.Mesh) {
          o.geometry.dispose()
          o.material.map?.dispose()
          o.material.dispose()
        }
      })
    }
    img.src = cache.get(id)!
    if (imgs.length) requestAnimationFrame(next)
  }
  next()
}
