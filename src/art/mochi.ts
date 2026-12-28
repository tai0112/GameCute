import * as T from 'three'
import { PATCHES, type Cat, type Touch } from '../engine/cat'
import { clamp, type V3 } from '../engine/orbit'
import type { Pile, Soft } from './three'
import { limb, mat, Rig } from './rig'

const CREAM = '#fff2dc', ORANGE = '#ffbd65', INK = '#512e45', ROSE = '#ed839f', EAR = '#ffadad'
/** Tâm hông, ngực và đầu ở bốn tư thế, đơn vị cảnh, gốc ở giữa bốn chân. */
const KEYS = {
  stand: [[0, 0.56, -0.44], [0, 0.6, 0.24], [0, 1.02, 0.52]], sit: [[0, 0.37, -0.26], [0, 0.72, 0.1], [0, 1.24, 0.24]],
  lie: [[0, 0.33, -0.44], [0, 0.31, 0.2], [0, 0.62, 0.5]], crouch: [[0, 0.52, -0.5], [0, 0.36, 0.22], [0, 0.6, 0.62]],
} as const
export const CAT_CAPS = { ball: 46, bead: 34, pill: 18, slab: 8, tube: 4, tip: 26 }

/** Phần vẽ của Mochi. Dáng lấy từ `Cat`; chân luôn nối từ thân xuống đúng mặt đỡ nên không trượt hay lơ lửng. */
const FACE: [Touch['zone'], number, number][] = [['tran', 0, 0.62], ['ma-trai', 0.68, -0.1], ['ma-phai', -0.68, -0.1], ['cam', 0, -0.62]]
/**
 * Vùng mặt gần điểm chạm nhất, theo tọa độ đầu mèo đã chuẩn hóa.
 * Đầu cử động ngay dưới tay nên vùng đang vuốt được giữ tới khi tay sang hẳn vùng khác.
 */
export function faceZone(x: number, y: number, z: number, prev?: Touch['zone']): Touch['zone'] {
  if (z < -0.25) return 'tran'
  let zone: Touch['zone'] = 'tran', least = Infinity
  for (const [k, u, v] of FACE) { const d = Math.hypot(x - u, y - v) - (k === prev ? 0.42 : 0); if (d < least) { least = d; zone = k } }
  return zone
}
export function makeMochi() {
  const rig = new Rig(), root = rig.root, head = rig.joint(root, 0, 1.2, 0.2), earL = rig.joint(head, 0.34, 0.3, 0), earR = rig.joint(head, -0.34, 0.3, 0), eyes = rig.joint(head, 0, 0, 0), jaw = rig.joint(head, 0, -0.19, 0.4)
  const add = rig.add.bind(rig)
  add(head, 'ball', CREAM, 0, 0, 0, 1.15, 0.91, 0.89)
  // Vằn trán và mảng lông sau đầu: nhìn từ sau vẫn nhận ra Mochi.
  add(head, 'ball', ORANGE, 0, 0.13, -0.09, 1.02, 0.75, 0.82); for (const x of [-0.13, 0, 0.13]) add(head, 'bead', '#f09a3e', x, 0.4 - Math.abs(x) * 0.25, 0.2, 0.05, 0.05, 0.22, 'gloss', 0.75)
  for (const [j, s] of [[earL, 1], [earR, -1]] as const) { add(j, 'tip', ORANGE, 0.03 * s, 0.17, 0, 0.5, 0.52, 0.34, 'gloss', 0, 0, -s * 0.36); add(j, 'tip', EAR, 0.03 * s, 0.15, 0.1, 0.29, 0.36, 0.18, 'gloss', 0, 0, -s * 0.36) }
  for (const s of [-1, 1]) {
    add(eyes, 'ball', INK, s * 0.204, 0, 0.419, 0.11, 0.148, 0.076); add(eyes, 'bead', '#fffff7', s * 0.19, 0.034, 0.454, 0.04, 0.042, 0.03)
    add(head, 'ball', ROSE, s * 0.319, -0.1, 0.36, 0.15, 0.07, 0.06); add(head, 'ball', '#fffff7', s * 0.076, -0.12, 0.43, 0.19, 0.14, 0.09)
    for (const q of [0, 1]) add(head, 'slab', '#cbb09a', s * 0.42, -0.1 - q * 0.055, 0.4, 0.24, 0.01, 0.01, 'matte', 0, s * 0.5, s * (0.08 - q * 0.22))
  }
  add(head, 'ball', INK, 0, -0.079, 0.485, 0.09, 0.065, 0.044); add(jaw, 'ball', '#fff6e6', 0, 0, 0.02, 0.17, 0.09, 0.1); add(jaw, 'bead', '#e2647f', 0, 0.02, 0.055, 0.07, 0.035, 0.03)

  const a = new T.Vector3(), b = new T.Vector3(), c = new T.Vector3(), hips = new T.Vector3(), chest = new T.Vector3(), mid = new T.Vector3(), q = new T.Quaternion(), e = new T.Euler(), I = new T.Matrix4(), M = new T.Matrix4(), o3 = new T.Vector3(), d3 = new T.Vector3()
  const tail: T.Vector3[] = Array.from({ length: 7 }, () => new T.Vector3())
  let scale = 1.05
  /** Mốc sống lưng theo s: 0 ở vai, 1 ở mông. */
  const spine = (s: number, out: T.Vector3) => { const k = 1 - s; out.set(0, 0, 0).addScaledVector(chest, k * k).addScaledVector(mid, 2 * k * s).addScaledVector(hips, s * s); return out }
  return {
    root, head,
    set scale(v: number) { scale = v }, get scale() { return scale },
    /** Đặt dáng theo trạng thái hiện tại rồi ghi vào chồng khối đang động. */
    draw(cat: Cat, pile: Pile, shade: Soft, calm: boolean, floor: number) {
      const p = cat.pose, w = { sit: p.sit, lie: p.lie, crouch: p.crouch, stand: Math.max(0, 1 - p.sit - p.lie - p.crouch) }, sum = w.sit + w.lie + w.crouch + w.stand
      const key = (i: number, out: T.Vector3) => { out.set(0, 0, 0); for (const k of ['stand', 'sit', 'lie', 'crouch'] as const) { const v = KEYS[k][i], n = w[k] / sum; out.x += v[0] * n; out.y += v[1] * n; out.z += v[2] * n } return out }
      const breathe = calm ? 0 : Math.sin(cat.phase * 2.1) * 0.012, walking = clamp(cat.speed / 1.2, 0, 1), step = cat.phase * 9.5
      root.position.set(cat.x, cat.y + floor, cat.z); root.rotation.y = cat.yaw; root.scale.setScalar(scale)
      key(0, hips); key(1, chest); key(2, a)
      hips.y += Math.sin(step) * 0.025 * walking; chest.y += Math.cos(step) * 0.025 * walking + breathe
      if (p.crouch > 0.3 && cat.mode === 'rinh' && !calm) hips.x += Math.sin(cat.phase * 13) * 0.035 * p.crouch
      // Lưng cong lên đúng chỗ tay hoặc lược đang đi qua.
      const arch = p.arch, at = p.archAt
      chest.y += arch * 0.05 * (1 - at); hips.y += arch * 0.11 * at; mid.addVectors(chest, hips).multiplyScalar(0.5); mid.y += 0.05 + arch * 0.24; mid.z += arch * (0.5 - at) * 0.16
      chest.x += p.lean * 0.07; a.x += p.lean * 0.16
      // Cổ là điểm tựa: đầu nghiêng quanh cổ chứ không quay tại chỗ.
      head.rotation.copy(e.set(p.pitch, p.yaw, p.roll, 'YXZ'))
      const neck = b.copy(a).add(c.set(0, -0.34, -0.12)); head.position.copy(neck).add(c.set(0, 0.34, 0.12).applyQuaternion(q.setFromEuler(e)))
      earL.rotation.set(-p.earL * 0.5, 0, -p.earL * 0.75); earR.rotation.set(-p.earR * 0.5, 0, p.earR * 0.75)
      eyes.scale.y = 1 - p.lid * 0.87; eyes.position.y = p.lid * -0.012; jaw.position.y = -0.17 - (p.chew ? Math.abs(Math.sin(cat.phase * 16)) * 0.07 * p.chew : 0)
      root.updateMatrixWorld(true)
      const R = root.matrixWorld
      const blob = (v: T.Vector3, sx: number, sy: number, sz: number, color: string, rx = 0, geo: 'ball' | 'bead' | 'tip' = 'ball', rz = 0) => pile.add(geo, mat(v.x, v.y, v.z, sx, sy, sz, rx, 0, rz).premultiply(R), color, 'gloss')
      const tilt = Math.atan2(chest.y - hips.y, chest.z - hips.z)
      blob(hips, 0.8, 0.72, 0.78, CREAM, -tilt); blob(mid, 0.74, 0.66, 0.74, CREAM, -tilt); blob(chest, 0.7, 0.66, 0.66, CREAM, -tilt)
      blob(c.copy(chest).lerp(head.position, 0.42), 0.58, 0.5, 0.5, CREAM); blob(c.copy(chest).lerp(head.position, 0.5), 0.72, 0.15, 0.62, ROSE, p.sit * 0.12); blob(c.copy(chest).lerp(head.position, 0.45).add(d3.set(0, -0.07, 0.31)), 0.17, 0.17, 0.15, ORANGE)
      // Vằn lưng nằm phẳng, lông rối dựng lên; chải tới đâu gọn tới đó.
      const nx = -Math.sin(tilt), ny = Math.cos(tilt)
      for (let i = 0; i < PATCHES; i++) {
        const s = (i + 0.5) / PATCHES, r = 0.335, mess = 1 - cat.tidy[i]
        spine(s, c); c.y += ny * r * 0.98; c.z += nx * r
        if (i % 2 === 0) blob(c, 0.5, 0.09, 0.15, ORANGE, -tilt)
        for (let k = -1; k <= 1; k++) { const j = Math.sin(i * 5.3 + k * 2.1); o3.copy(c); o3.x += k * 0.16; o3.y += -Math.abs(k) * 0.05 + mess * 0.045; blob(o3, 0.12, 0.05 + mess * 0.2, 0.12, i % 2 ? CREAM : ORANGE, -tilt + (0.9 - mess * 0.9) * -1.2 + j * mess * 0.7, 'tip', j * mess * 0.8) }
      }
      // Bốn chân: bàn chân đặt trên mặt đỡ, thân đi tới đâu chân nối tới đó.
      for (const s of [-1, 1]) {
        const g = (phase: number) => ({ z: Math.sin(step + phase) * 0.19 * walking, y: Math.max(0, Math.cos(step + phase)) * 0.12 * walking })
        const f = g(s > 0 ? 0 : Math.PI), h = g(s > 0 ? Math.PI : 0), reach = s < 0 ? p.paw : p.paw * 0.4
        a.set(chest.x + s * 0.2, chest.y - 0.12, chest.z + 0.06)
        b.set(s * 0.2, 0.09 + f.y + reach * (0.32 + Math.sin(cat.time * 18) * 0.1), chest.z + 0.1 + f.z + p.lie * 0.36 + p.crouch * 0.24 + p.sit * 0.12 + reach * 0.42)
        limb(pile, a, b, 0.12, CREAM, 'gloss', R); blob(c.copy(b).add(d3.set(0, -0.005, 0.05)), 0.27, 0.17, 0.32, '#fffaf0')
        for (const k of [-1, 1]) blob(o3.copy(c).add(d3.set(k * 0.05, 0.02, 0.145)), 0.018, 0.06, 0.03, '#e2bfa6', 0, 'bead')
        a.set(s * 0.24, hips.y - 0.05, hips.z + 0.02); b.set(s * 0.29, 0.08 + h.y, hips.z + 0.12 + h.z + p.sit * 0.26 + p.lie * 0.24)
        limb(pile, a, b, 0.15, CREAM, 'gloss', R); blob(c.copy(b).add(d3.set(0, -0.005, 0.07)), 0.27, 0.16, 0.36, '#fffaf0')
        if (p.sit + p.lie > 0.4) blob(o3.set(s * 0.29, hips.y - 0.07, hips.z + 0.08), 0.36, 0.46, 0.56, CREAM)
      }
      // Đuôi bảy đốt, mỗi đốt trễ hơn đốt trước.
      let ang = 2.5 - p.curl * 0.6 + p.crouch * 0.45, side = 0
      c.set(hips.x, hips.y - 0.02, hips.z - 0.32)
      tail.forEach((t, i) => {
        const sway = calm ? 0 : Math.sin(cat.phase * (p.wag > 0.6 ? 7.5 : 2.4) - i * 0.55) * p.wag * 0.34
        t.copy(c); side += sway * 0.5 + (p.lie + p.sit * 0.3) * 0.2; ang -= 0.16 + p.curl * 0.24
        c.x += Math.sin(side) * 0.145; c.y = Math.max(0.12, c.y + Math.sin(ang) * 0.15); c.z -= Math.max(-0.4, Math.cos(side)) * Math.abs(Math.cos(ang)) * 0.12
        if (i) limb(pile, tail[i - 1], t, 0.13 - i * 0.004, i > 4 ? CREAM : i % 2 ? '#f5a94f' : ORANGE, 'gloss', R)
      })
      rig.draw(pile)
      const air = cat.mode === 'vo' ? cat.y : 0
      shade.add('blob', mat(cat.x, floor + cat.y - air + 0.09, cat.z, 1.5 * scale, 1.7 * scale, 1, -Math.PI / 2, 0, cat.yaw), '#6b3f58', 0.42 - air * 0.3)
    },
    /** Tia nhìn chạm vào vùng nào trên mèo? Tính trong hệ riêng của đầu và thân nên xoay máy quay không đổi kết quả. */
    hit(o: V3, d: V3, brush: boolean, prev?: Touch['zone']): { t: number; touch: Touch } | null {
      const egg = (m: T.Matrix4, cx: number, cy: number, cz: number, rx: number, ry: number, rz: number) => {
        I.copy(m).multiply(M.makeTranslation(cx, cy, cz)).invert(); o3.set(...o).applyMatrix4(I); d3.set(...d).transformDirection(I); const len = a.set(...d).applyMatrix4(M.copy(I).setPosition(0, 0, 0)).length(); d3.multiplyScalar(len)
        const O = [o3.x / rx, o3.y / ry, o3.z / rz], D = [d3.x / rx, d3.y / ry, d3.z / rz], A = D[0] ** 2 + D[1] ** 2 + D[2] ** 2, B = O[0] * D[0] + O[1] * D[1] + O[2] * D[2], C = O[0] ** 2 + O[1] ** 2 + O[2] ** 2 - 1, k = B * B - A * C
        if (k < 0) return null
        const t = (-B - Math.sqrt(k)) / A
        return t < 0 ? null : { t, p: [o3.x + d3.x * t, o3.y + d3.y * t, o3.z + d3.z * t] as V3 }
      }
      const h = egg(head.matrixWorld, 0, 0.06, 0, 0.62, 0.55, 0.48)
      let best: { t: number; touch: Touch } | null = null
      if (h) { const x = h.p[0] / 0.62, y = h.p[1] / 0.55, z = h.p[2] / 0.48; 
        best = { t: h.t, touch: { zone: faceZone(x, y, z, prev), p: h.p, s: 0, brush } } }
      for (let i = 0; i <= 4; i++) {
        spine(i / 4, c); const g = egg(root.matrixWorld, c.x, c.y, c.z, 0.43, 0.41, 0.42)
        if (g && (!best || g.t < best.t)) { const p: V3 = [c.x + g.p[0], c.y + g.p[1], c.z + g.p[2]], l = (hips.x - chest.x) ** 2 + (hips.y - chest.y) ** 2 + (hips.z - chest.z) ** 2, s = clamp(((p[1] - chest.y) * (hips.y - chest.y) + (p[2] - chest.z) * (hips.z - chest.z)) / l, 0, 1); best = { t: g.t, touch: { zone: 'lung', p, s, brush } } }
      }
      for (const v of tail) { const g = egg(root.matrixWorld, v.x, v.y, v.z, 0.16, 0.16, 0.16); if (g && (!best || g.t < best.t)) best = { t: g.t, touch: { zone: 'duoi', p: [v.x + g.p[0], v.y + g.p[1], v.z + g.p[2]], s: 1, brush } } }
      return best
    },
    /** Điểm trên người mèo theo hệ thế giới, cho kiểm thử, máy quay và lược. */
    point(z: Touch['zone'], s = 0.5): V3 {
      const v = z === 'lung' ? (spine(s, c), c.y += 0.36, c.applyMatrix4(root.matrixWorld)) : z === 'duoi' ? c.copy(tail[3]).applyMatrix4(root.matrixWorld)
        : c.set(...(({ tran: [0, 0.42, 0.3], 'ma-trai': [0.31, -0.02, 0.4], 'ma-phai': [-0.31, -0.02, 0.4], cam: [0, -0.33, 0.34] } as Record<string, V3>)[z])).applyMatrix4(head.matrixWorld)
      return [v.x, v.y, v.z]
    },
  }
}
export type Mochi = ReturnType<typeof makeMochi>
