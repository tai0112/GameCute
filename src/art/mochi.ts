import * as T from 'three'
import type { Geo } from './models'
import { paint, type Kit } from './three'

/** Mochi: ngồi trên thảm, chớp mắt, vẫy đuôi, nhìn theo tay và nhảy khi được vuốt. */
export function makeMochi(kit: Kit, parent: T.Object3D) {
  const cat = new T.Group(), head = new T.Group(), tail = new T.Group(), eyes = new T.Group()
  const simple = new Map<string, T.ShaderMaterial>()
  const fur = (parent: T.Object3D, g: Geo, c: string, x: number, y: number, z: number, w: number, h: number, d: number, rz = 0) => {
    if (!simple.has(c)) simple.set(c, paint(c))
    const m = new T.Mesh(kit.solids[g], simple.get(c)); m.position.set(x, y, z); m.scale.set(w, h, d); m.rotation.z = rz; parent.add(m); return m
  }
  parent.add(cat); cat.add(head, tail); head.add(eyes)
  head.position.y = 0.86; tail.position.set(0.23, 0.18, -0.12)
  const cream = '#fff2dc', orange = '#ffbd65', ink = '#512e45'
  fur(cat, 'tube', '#ffb9cb', 0, 0.01, 0, 2.5, 0.08, 1.7); fur(cat, 'ball', cream, 0, 0.38, 0, 0.77, 0.77, 0.63); fur(cat, 'ball', '#ed839f', 0, 0.58, 0, 0.77, 0.15, 0.66); fur(cat, 'ball', orange, 0, 0.5, 0.35, 0.17, 0.17, 0.15); fur(head, 'ball', cream, 0, 0, 0, 1.15, 0.91, 0.89)
  for (const s of [-1, 1]) {
    fur(tail, 'ball', s === 1 ? orange : cream, s === 1 ? 0.6 : 0.3, s === 1 ? 0.32 : 0.1, 0, 0.24, 0.56, 0.25, s === 1 ? -0.32 : -1.32)
    fur(head, 'cone', orange, s * 0.36, 0.42, 0, 0.42, 0.42, 0.3, -s * 0.42); fur(head, 'cone', '#ffadad', s * 0.36, 0.41, 0.09, 0.24, 0.27, 0.16, -s * 0.42)
    fur(eyes, 'ball', ink, s * 0.204, 0, 0.419, 0.106, 0.142, 0.076); fur(eyes, 'ball', '#fffff7', s * 0.19, 0.03, 0.454, 0.038, 0.04, 0.03)
    fur(head, 'ball', '#ed839f', s * 0.309, -0.095, 0.365, 0.15, 0.065, 0.06); fur(head, 'ball', '#fffff7', s * 0.076, -0.12, 0.43, 0.19, 0.14, 0.08); fur(cat, 'ball', cream, s * 0.23, 0.14, 0.22, 0.33, 0.26, 0.35)
  }
  fur(head, 'ball', ink, 0, -0.079, 0.485, 0.09, 0.065, 0.044)

  cat.scale.setScalar(1.05)
  let blinkAt = 2500
  return {
    group: cat,
    /** Trả về độ cao cú nhảy, 0 đến 1. */
    live(now: number, calm: boolean, gaze: number, petAt: number) {
      const wave = calm ? 0 : Math.sin(now * 0.003), jump = calm ? 0 : Math.sin(Math.PI * Math.min(1, Math.max(0, now - petAt) / 560))
      head.rotation.set(-0.1 - wave * 0.04, gaze * 0.5, wave * 0.05 + jump * 0.25); tail.rotation.z = 0.22 + wave * 0.34
      if (now > blinkAt + 130) blinkAt = now + 2200 + Math.random() * 2600
      eyes.scale.y = !calm && now > blinkAt ? 0.12 : 1
      return jump
    },
    dispose() { simple.forEach((m) => m.dispose()) },
  }
}
