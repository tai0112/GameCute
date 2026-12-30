import * as T from 'three'
import { GEOS, type Finish, type Geo } from './models'
import { Pile, type Kit } from './three'

export type Put = (g: Geo, c: string, x: number, y: number, z: number, w: number, h: number, d: number, f?: Finish, rx?: number, ry?: number, rz?: number) => void
const M = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler(), P = new T.Vector3(), S = new T.Vector3(), A = new T.Vector3(), Y = new T.Vector3(0, 1, 0)
/** Ma trận dùng tạm; phải dùng hoặc sao chép ngay. Xoay quanh trục đứng trước, rồi nghiêng. */
export const mat = (x: number, y: number, z: number, w: number, h: number, d: number, rx = 0, ry = 0, rz = 0) => M.compose(P.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz, 'YXZ')), S.set(w, h, d))
export type Caps = Partial<Record<Geo, number>>
export const count = (draw: (put: Put) => void): Caps => { const n: Caps = {}; draw((g) => { n[g] = (n[g] ?? 0) + 1 }); return n }
/** Dựng một cụm đứng yên thành vài lượt vẽ gộp. */
export function bake(kit: Kit, parent: T.Object3D, draw: (put: Put) => void) {
  const pile = new Pile(kit, parent, count(draw))
  pile.begin(); draw((g, c, x, y, z, w, h, d, f = 'gloss', rx = 0, ry = 0, rz = 0) => pile.add(g, mat(x, y, z, w, h, d, rx, ry, rz), c, f)); pile.end()
  return pile
}
/** Khúc tay chân tròn nối hai điểm, không bao giờ hở khớp. */
export function limb(pile: Pile, a: T.Vector3, b: T.Vector3, r: number, color: string, finish: Finish = 'gloss', on?: T.Matrix4) {
  A.subVectors(b, a); const l = A.length() || 1e-6
  M.compose(P.addVectors(a, b).multiplyScalar(0.5), Q.setFromUnitVectors(Y, A.divideScalar(l)), S.set(r * 2, l + r * 1.3, r * 2))
  pile.add('pill', on ? M.premultiply(on) : M, color, finish)
}
interface Piece { on: T.Object3D; geo: Geo; color: string; m: T.Matrix4; finish: Finish }
/** Khung khớp phân cấp: mỗi khớp mang một nhóm khối, vẽ gộp chung với cả cảnh. */
export class Rig {
  root = new T.Group(); pieces: Piece[] = []
  joint(parent: T.Object3D, x: number, y: number, z: number) { const j = new T.Group(); j.position.set(x, y, z); parent.add(j); return j }
  add(on: T.Object3D, geo: Geo, color: string, x: number, y: number, z: number, w: number, h: number, d: number, finish: Finish = 'gloss', rx = 0, ry = 0, rz = 0) { this.pieces.push({ on, geo, color, m: mat(x, y, z, w, h, d, rx, ry, rz).clone(), finish }) }
  draw(pile: Pile) { this.root.updateMatrixWorld(true); for (const p of this.pieces) if (p.on.visible) pile.add(p.geo, M.multiplyMatrices(p.on.matrixWorld, p.m), p.color, p.finish, undefined, p.on.userData.coverage) }
}
export const roomFor = (n: number): Caps => Object.fromEntries(GEOS.map((g) => [g, n]))
