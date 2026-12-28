import { useSyncExternalStore } from 'react'
import * as T from 'three'
import { GOODS } from './goods'
import { SHAPES, type Shape } from './models'
import { makeKit, Pile } from './three'

/** Ảnh nhỏ chụp từ chính mô hình 3D, để giỏ và ảnh mẫu giống hệt món trên kệ. */
function sheet(shapes: Map<string, Shape>) {
let pics: Map<string, string> | null = null, busy = false
const subs = new Set<() => void>()
function shoot() {
  busy = true
  const canvas = document.createElement('canvas')
  let r: T.WebGLRenderer
  try { r = new T.WebGLRenderer({ canvas, alpha: true, antialias: true, preserveDrawingBuffer: true }) } catch { return }
  const SIZE = 144
  r.setPixelRatio(1); r.setSize(SIZE, SIZE, false); r.toneMapping = T.NoToneMapping
  const kit = makeKit(), scene = new T.Scene(), cam = new T.OrthographicCamera(-0.76, 0.76, 1.5, -0.02, 0.1, 40)
  cam.position.set(0, 0.74 + Math.sin(0.17) * 10, 10); cam.lookAt(0, 0.74, 0); cam.top = 0.76; cam.bottom = -0.76; cam.updateProjectionMatrix()
  const pile = new Pile(kit, scene, { ball: 20, bead: 16, box: 14, tube: 14, cone: 8, heart: 10, star: 6, slant: 2 })
  const m = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), out = new Map<string, string>(), todo = [...shapes.keys()]
  // Chia nhỏ theo khung hình để không khựng lúc mở phòng.
  const work = () => {
    for (const c of todo.splice(0, 6)) {
      const s = shapes.get(c)!, k = Math.min(1.16, 1.44 / s.h, 1.4 / s.w)
      pile.begin()
      for (const p of s.parts) pile.add(p.geo, m.compose(new T.Vector3(p.at[0] * k, p.at[1] * k + (0.74 - (s.h * k) / 2), p.at[2] * k), q.setFromEuler(e.set(p.rx, 0, p.rz)), new T.Vector3(...p.size).multiplyScalar(k)), p.color, p.finish)
      pile.end(); r.render(scene, cam); out.set(c, canvas.toDataURL('image/png'))
    }
    if (todo.length) { requestAnimationFrame(work); return }
    pile.dispose(); kit.dispose(); r.dispose(); r.forceContextLoss()
    pics = out; subs.forEach((f) => f())
  }
  work()
}
return { shoot() { if (!busy) shoot() }, use: () => useSyncExternalStore((f) => { subs.add(f); if (!busy) shoot(); return () => { subs.delete(f) } }, () => pics) }
}
const beauty = sheet(SHAPES), market = sheet(GOODS)
export const useThumbs = beauty.use
export const useGoods = market.use
