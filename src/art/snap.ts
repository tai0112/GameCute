import * as T from 'three'
import { gl, shoot, type Gl } from './gl'
import type { Shape } from './models'
import { Pile } from './three'

/** Ảnh nhỏ chụp từ chính mô hình 3D, để giỏ và ảnh mẫu giống hệt món trên kệ. */
let owner: Gl | null = null, scene: T.Scene, pile: Pile
const cam = new T.OrthographicCamera(-0.76, 0.76, 0.76, -0.76, 0.1, 40)
cam.position.set(0, 0.74 + Math.sin(0.17) * 10, 10); cam.lookAt(0, 0.74, 0); cam.updateMatrixWorld()
const M = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler(), P = new T.Vector3(), S = new T.Vector3()
export function snapShape(s: Shape): string {
  const g = gl()
  if (owner !== g) { owner = g; scene = new T.Scene(); pile = new Pile(g.kit, scene, { ball: 24, bead: 24, box: 20, tube: 20, cone: 10, heart: 14, star: 8, slant: 2, slab: 12, pill: 8, torus: 6, dome: 4, bell: 2, tip: 4 }) }
  const k = Math.min(1.16, 1.44 / s.h, 1.4 / s.w)
  pile.begin()
  for (const p of s.parts) pile.add(p.geo, M.compose(P.set(p.at[0] * k, p.at[1] * k + (0.74 - (s.h * k) / 2), p.at[2] * k), Q.setFromEuler(E.set(p.rx, 0, p.rz)), S.set(p.size[0] * k, p.size[1] * k, p.size[2] * k)), p.color, p.finish)
  pile.end()
  return shoot(scene, cam, 144, 144, null).toDataURL('image/png')
}
