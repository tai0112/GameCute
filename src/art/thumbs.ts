import { useSyncExternalStore } from 'react'
import * as T from 'three'
import { gl, shoot, type Gl } from './gl'
import { GOODS } from './goods'
import { SHAPES, STICKER_SHAPES, type Shape } from './models'
import { Pile } from './three'

/** Ảnh nhỏ chụp từ chính mô hình 3D, để giỏ và ảnh mẫu giống hệt món trên kệ. */
let owner: Gl | null = null, scene: T.Scene, pile: Pile
const cam = new T.OrthographicCamera(-0.76, 0.76, 0.76, -0.76, 0.1, 40)
cam.position.set(0, 0.74 + Math.sin(0.17) * 10, 10); cam.lookAt(0, 0.74, 0); cam.updateMatrixWorld()
const M = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler()
function snap(s: Shape): string {
  const g = gl()
  if (owner !== g) { owner = g; scene = new T.Scene(); pile = new Pile(g.kit, scene, { ball: 24, bead: 24, box: 20, tube: 20, cone: 10, heart: 14, star: 8, slant: 2, slab: 12, pill: 8, torus: 6, dome: 4, bell: 2, tip: 4 }) }
  const k = Math.min(1.16, 1.44 / s.h, 1.4 / s.w)
  pile.begin()
  for (const p of s.parts) pile.add(p.geo, M.compose(new T.Vector3(p.at[0] * k, p.at[1] * k + (0.74 - (s.h * k) / 2), p.at[2] * k), Q.setFromEuler(E.set(p.rx, 0, p.rz)), new T.Vector3(...p.size).multiplyScalar(k)), p.color, p.finish)
  pile.end()
  return shoot(scene, cam, 144, 144, null).toDataURL('image/png')
}
function sheet(shapes: Map<string, Shape>) {
  let pics: Map<string, string> | null = null, busy = false
  const subs = new Set<() => void>()
  function run() {
    busy = true
    const out = new Map<string, string>(), todo = [...shapes.keys()]
    // Chia nhỏ theo khung hình để không khựng lúc mở phòng.
    const work = () => {
      try { for (const c of todo.splice(0, 4)) out.set(c, snap(shapes.get(c)!)) } catch { return }
      if (todo.length) { requestAnimationFrame(work); return }
      pics = out; subs.forEach((f) => f())
    }
    requestAnimationFrame(work)
  }
  return () => useSyncExternalStore((f) => { subs.add(f); if (!busy) run(); return () => { subs.delete(f) } }, () => pics)
}
export const useThumbs = sheet(new Map<string, Shape>([...SHAPES, ...Object.entries(STICKER_SHAPES).map(([k, s]) => ['st:' + k, s] as const)]))
export const useGoods = sheet(GOODS)
