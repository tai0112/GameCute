import { INK } from './base'
import { drawFrame, chestOf } from './frame'
import { BAY, CREST, Frame, SHELF, TIER, type Plan } from '../engine/plan'
import { floorOf } from './frame'
import type { Finish, Geo, Shape } from './models'
import { shapeOf } from './models'
import type { Put } from './rig'

/**
 * Tranh 2D vẽ từ đúng bảng hình khối của cảnh 3D: cùng dáng, cùng màu, nhưng là nét SVG viền mận.
 * Trục y của tranh hướng xuống, một đơn vị cảnh là một đơn vị tranh.
 */
type Pt = [number, number, number]
interface Bit { z: number; svg: string }
const n = (v: number) => (Math.round(v * 1000) / 1000).toString()
const TAU = Math.PI * 2
/** Biên dạng phẳng của khối trong ô vuông đơn vị, y hướng lên; dùng cho khối dẹt không lồi. */
const HEART: [number, number][] = Array.from({ length: 28 }, (_, i) => { const a = (i / 28) * TAU, x = Math.sin(a) ** 3, y = (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) / 29; return [x / 2, y + 0.088] })
const STAR: [number, number][] = Array.from({ length: 10 }, (_, i) => { const a = (Math.PI / 5) * i + Math.PI / 2, r = i % 2 ? 0.27 : 0.52; return [Math.cos(a) * r, Math.sin(a) * r - 0.02] })
/** Bán kính theo chiều cao của khối tròn xoay, từ đáy lên. */
const TURN: Partial<Record<Geo, [number, number][]>> = {
  tube: [[-0.5, 0.47], [-0.45, 0.5], [0.45, 0.5], [0.5, 0.47]],
  cone: [[-0.5, 0.48], [-0.45, 0.5], [0.44, 0.3], [0.5, 0.25]],
  tip: [[-0.5, 0.44], [-0.4, 0.5], [0, 0.32], [0.4, 0.08], [0.5, 0.01]],
  bell: [[-0.5, 0.5], [-0.35, 0.42], [0, 0.32], [0.3, 0.22], [0.5, 0.05]],
  dome: [[-0.5, 0.5], [-0.2, 0.48], [0.15, 0.38], [0.38, 0.2], [0.5, 0.02]],
  slant: [[-0.5, 0.5], [0.2, 0.5]],
}
const cloud = new Map<Geo, Pt[]>()
function points(g: Geo): Pt[] {
  let out = cloud.get(g)
  if (out) return out
  out = []
  const turn = TURN[g]
  if (g === 'box' || g === 'slab') { for (const x of [-0.5, 0.5]) for (const y of [-0.5, 0.5]) for (const z of [-0.5, 0.5]) out.push([x, y, z]) }
  else if (g === 'heart' || g === 'star') { for (const [x, y] of g === 'heart' ? HEART : STAR) for (const z of [-0.5, 0.5]) out.push([x, y, z]) }
  else if (g === 'torus') { for (let i = 0; i < 24; i++) { const a = (i / 24) * TAU; for (const y of [-0.5, 0.5]) out.push([Math.cos(a) * 0.5, y, Math.sin(a) * 0.5]) } }
  else if (turn) { for (const [y, r] of turn) for (let i = 0; i < 20; i++) { const a = (i / 20) * TAU; out.push([Math.cos(a) * r, y, Math.sin(a) * r]) } if (g === 'slant') for (let i = 0; i < 20; i++) { const a = (i / 20) * TAU; out.push([Math.cos(a) * 0.5, 0.28 + Math.cos(a) * 0.22, Math.sin(a) * 0.5]) } }
  else for (let j = 0; j <= 8; j++) { const b = (j / 8) * Math.PI, r = Math.sin(b) * 0.5; for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU; out.push([Math.cos(a) * r, Math.cos(b) * 0.5, Math.sin(a) * r]) } }
  cloud.set(g, out)
  return out
}
function hull(p: [number, number][]) {
  p.sort((a, b) => a[0] - b[0] || a[1] - b[1])
  const half = (l: [number, number][]) => { const h: [number, number][] = []; for (const q of l) { while (h.length > 1) { const a = h[h.length - 2], b = h[h.length - 1]; if ((b[0] - a[0]) * (q[1] - a[1]) - (b[1] - a[1]) * (q[0] - a[0]) > 1e-6) break; h.pop() } h.push(q) } h.pop(); return h }
  return [...half(p), ...half([...p].reverse())]
}
const poly = (p: [number, number][]) => p.map(([x, y], i) => (i ? 'L' : 'M') + n(x) + ' ' + n(-y)).join('') + 'Z'
/** Khối nhìn thẳng mặt: hình gọn, góc bo tròn. Tọa độ y hướng xuống, tâm ở gốc. */
function face(g: Geo, w: number, h: number, up: boolean): string | null {
  const a = w / 2, b = h / 2, s = up ? 1 : -1
  const round = (r: number) => `M${n(-a + r)} ${n(-b)}H${n(a - r)}Q${n(a)} ${n(-b)} ${n(a)} ${n(-b + r)}V${n(b - r)}Q${n(a)} ${n(b)} ${n(a - r)} ${n(b)}H${n(-a + r)}Q${n(-a)} ${n(b)} ${n(-a)} ${n(b - r)}V${n(-b + r)}Q${n(-a)} ${n(-b)} ${n(-a + r)} ${n(-b)}Z`
  switch (g) {
    case 'box': return round(Math.min(0.09, Math.min(w, h) * 0.22))
    case 'slab': return round(Math.min(0.07, Math.min(w, h) * 0.3))
    case 'tube': return round(Math.min(0.08, Math.min(w, h) * 0.3))
    case 'pill': return round(Math.min(a, b))
    case 'ball': case 'bead': return `M${n(-a)} 0A${n(a)} ${n(b)} 0 1 1 ${n(a)} 0A${n(a)} ${n(b)} 0 1 1 ${n(-a)} 0Z`
    case 'heart': return `M0 ${n(b * s)}C${n(-a * 1.35)} ${n(b * 0.1 * s)} ${n(-a * 0.95)} ${n(-b * 1.35 * s)} 0 ${n(-b * 0.55 * s)}C${n(a * 0.95)} ${n(-b * 1.35 * s)} ${n(a * 1.35)} ${n(b * 0.1 * s)} 0 ${n(b * s)}Z`
    case 'star': return STAR.map(([x, y], i) => (i ? 'L' : 'M') + n(x * w) + ' ' + n(-y * h * s)).join('') + 'Z'
    case 'cone': return `M${n(-a)} ${n(b * s * 0.94)}Q${n(-a)} ${n(b * s)} ${n(-a * 0.92)} ${n(b * s)}H${n(a * 0.92)}Q${n(a)} ${n(b * s)} ${n(a)} ${n(b * s * 0.94)}L${n(a * 0.58)} ${n(-b * s * 0.94)}Q${n(a * 0.55)} ${n(-b * s)} ${n(a * 0.45)} ${n(-b * s)}H${n(-a * 0.45)}Q${n(-a * 0.55)} ${n(-b * s)} ${n(-a * 0.58)} ${n(-b * s * 0.94)}Z`
    case 'slant': return `M${n(-a)} ${n(b)}V${n(-b * 0.12)}L${n(a * 0.62)} ${n(-b)}Q${n(a)} ${n(-b)} ${n(a)} ${n(-b * 0.6)}V${n(b)}Z`
    case 'torus': return round(Math.min(a, b))
    default: return null
  }
}
/** Bọt sáng và nét viền: khối nhỏ quá thì chỉ tô màu cho khỏi rối. */
function dress(g: Geo, c: string, f: Finish, w: number, h: number, d: string, at: string, plain: boolean): string {
  const least = Math.min(w, h), ink = !plain && least > 0.075, thick = least > 0.5 ? 0.03 : 0.024
  let s = `<path d="${d}" fill="${c}"${f === 'glass' ? ' fill-opacity=".93"' : ''}${ink ? ` stroke="${INK}" stroke-width="${thick}" stroke-linejoin="round"` : ''}/>`
  if (!plain && f !== 'matte' && f !== 'cloth' && least > 0.22) {
    if (g === 'ball' || g === 'bead' || g === 'heart') s += `<ellipse cx="${n(-w * 0.2)}" cy="${n(-h * 0.24)}" rx="${n(w * 0.11)}" ry="${n(h * 0.075)}" fill="#fff" opacity=".7" transform="rotate(-28 ${n(-w * 0.2)} ${n(-h * 0.24)})"/>`
    else if ((g === 'tube' || g === 'pill' || g === 'slant') && h > w * 0.4) s += `<path d="M${n(-w * 0.31)} ${n(-h * 0.26)}V${n(h * 0.2)}" stroke="#fff" stroke-width="${n(Math.min(0.09, w * 0.12))}" stroke-linecap="round" opacity=".6"/>`
  }
  return `<g transform="${at}">${s}</g>`
}
/** Vẽ một bản khối thành chuỗi SVG. `yaw` là góc quay cả vật quanh trục đứng.
 *  `row` dành cho cảnh nhìn chéo từ trên: hàng nào gần thì vẽ sau, trong một hàng thì khối đặt cao hơn vẽ sau, nên hàng bày trên quầy không bị mặt quầy che. */
export function draft(draw: (put: Put) => void, yaw = 0, pitch = 0, row?: (z: number) => number): string {
  const bits: Bit[] = [], cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch), front = Math.abs(sy) < 1e-3 && Math.abs(sp) < 1e-3, way = cy < 0 ? -1 : 1
  draw((g, c, x, y, z, w, h, d, f = 'gloss', rx = 0, ry = 0, rz = 0) => {
    const X = x * cy + z * sy, Z0 = z * cy - x * sy, Y = y * cp - Z0 * sp, Z = y * sp + Z0 * cp, plain = c === '#f2b957' && Math.min(w, h) < 0.06
    if (front && !ry && (!rx || Math.abs(rx - Math.PI) < 1e-3)) {
      const p = face(g, w, h, !rx)
      if (p) { bits.push({ z: Z + d / 2, svg: dress(g, c, f, w, h, p, `translate(${n(X)} ${n(-Y)})${rz ? ` rotate(${n((-rz * way * 180) / Math.PI)})` : ''}`, plain) }); return }
    }
    if (front && !ry && !rz && g === 'torus') { bits.push({ z: Z, svg: `<ellipse cx="${n(X)}" cy="${n(-Y)}" rx="${n(w * 0.43)}" ry="${n(d * 0.43)}" fill="none" stroke="${INK}" stroke-width="${n(w * 0.14 + 0.05)}"/><ellipse cx="${n(X)}" cy="${n(-Y)}" rx="${n(w * 0.43)}" ry="${n(d * 0.43)}" fill="none" stroke="${c}" stroke-width="${n(w * 0.14)}"/>` }); return }
    // Khối nghiêng: chiếu từng điểm biên rồi lấy đường bao.
    const a = Math.cos(rx), b = Math.sin(rx), e = Math.cos(ry), k = Math.sin(ry), u = Math.cos(rz), v = Math.sin(rz)
    let far = -Infinity, low = Infinity
    const put = ([px, py, pz]: Pt): [number, number] => {
      let qx = px * w, qy = py * h, qz = pz * d, t = qx * u - qy * v
      qy = qx * v + qy * u; qx = t; t = qy * a - qz * b; qz = qy * b + qz * a; qy = t; t = qx * e + qz * k; qz = qz * e - qx * k; qx = t
      const wx = qx * cy + qz * sy, z1 = qz * cy - qx * sy
      far = Math.max(far, Z + qy * sp + z1 * cp); low = Math.min(low, y + qy)
      return [wx, qy * cp - z1 * sp]
    }
    const flat = (g === 'heart' || g === 'star') && Math.abs(Math.cos(ry + yaw)) > 0.25 && Math.abs(rx) < 1
    const side = Math.cos(ry + yaw) >= 0 ? 0.5 : -0.5, line = flat ? (g === 'heart' ? HEART : STAR).map(([p, q]) => put([p, q, side])) : hull(points(g).map(put)), under = flat ? poly((g === 'heart' ? HEART : STAR).map(([p, q]) => put([p, q, -side]))) : ''
    const xs = line.map((p) => p[0]), ys = line.map((p) => p[1]), W = Math.max(...xs) - Math.min(...xs), H = Math.max(...ys) - Math.min(...ys), at = `translate(${n(X)} ${n(-Y)})`
    bits.push({ z: row ? row(z) * 1000 + low * 20 + z * 0.1 : far, svg: (under ? dress('box', c, 'matte', W, H, under, at, plain) : '') + dress(g, c, f, W, H, poly(line), at, plain) })
  })
  return bits.map((b, i) => ({ b, i })).sort((p, q) => p.b.z - q.b.z || p.i - q.i).map((p) => p.b.svg).join('')
}

const shapes = new Map<string, string>()
/** Tranh của một mẫu khối, đáy ở gốc tọa độ. */
export function draftShape(key: string, s: Shape, yaw = 0, pitch = 0): string {
  const id = `${key}:${yaw.toFixed(2)}:${pitch.toFixed(2)}`
  let v = shapes.get(id)
  if (v === undefined) { v = draft((put) => s.parts.forEach((p) => put(p.geo, p.color, p.at[0], p.at[1], p.at[2], p.size[0], p.size[1], p.size[2], p.finish, p.rx, 0, p.rz)), yaw, pitch); if (shapes.size > 600) shapes.clear(); shapes.set(id, v) }
  return v
}
export const draftItem = (model: string, yaw = 0, pitch = 0) => draftShape(model, shapeOf(model), yaw, pitch)

/** Khoảng nhô lên của vật trên nóc, để ảnh và khung nhìn không cắt mất. */
export const ROOF = (plan: Plan) => (plan.look === 'tiem' || plan.look === 'dahoi' ? CREST + 2.4 : CREST + 0.9)
const cases = new Map<string, string>()
/** Cả chiếc tủ trống: vỏ, bóng dưới từng tầng, ánh đèn và chân tủ. */
export function draftCase(plan: Plan, back = false): string {
  const key = `${plan.key}|${plan.look}|${plan.style}|${plan.step}|${back}`
  let v = cases.get(key)
  if (v !== undefined) return v
  const f = new Frame(plan), hw = f.width / 2, base = -floorOf(f)
  v = `<ellipse cx="0" cy="${n(base)}" rx="${n(hw * 1.03)}" ry=".26" fill="#8a4a5e" opacity=".2"/>` + draft((put) => drawFrame(put, f, chestOf(f)), back ? Math.PI : 0)
  if (!back) for (let b = 0; b < f.bays; b++) {
    const x = f.bayX(b) - BAY / 2 + 0.16, w = BAY - 0.32
    for (let t = 0; t < plan.lines[b].length; t++) {
      const y = -f.floor(t)
      // Mép khay trên hắt bóng xuống, mặt khay dưới sáng hơn một chút: đủ thấy khay có độ dày.
      v += `<rect x="${n(x)}" y="${n(y - TIER + SHELF)}" width="${n(w)}" height=".17" fill="#8a4a5e" opacity=".13"/><rect x="${n(x)}" y="${n(y - 0.13)}" width="${n(w)}" height=".13" fill="#8a4a5e" opacity=".1"/><path d="M${n(x + 0.1)} ${n(y + 0.045)}H${n(x + w - 0.1)}" stroke="#fff" stroke-width=".035" stroke-linecap="round" opacity=".8"/>`
    }
  }
  if (cases.size > 24) cases.delete(cases.keys().next().value!)
  cases.set(key, v)
  return v
}
