import * as T from 'three'
import { mergeVertices, toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

/** Khối riêng cho nhân vật chibi: mặt, mũ tóc, lọn tóc, nơ và váy có nếp gấp. Tất cả tự dựng bằng công thức. */
type P3 = [number, number, number]
/** Lưới từ hàm (hàng, cột); `ring` nối cột cuối với cột đầu và làm mịn pháp tuyến ở đường nối. */
function grid(rows: number, cols: number, at: (i: number, j: number) => P3, uv: (i: number, j: number) => [number, number], ring = true) {
  const pos: number[] = [], tex: number[] = [], index: number[] = [], w = cols + 1
  for (let i = 0; i <= rows; i++) for (let j = 0; j <= cols; j++) { pos.push(...at(i, j)); tex.push(...uv(i, j)) }
  for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) { const a = i * w + j, b = a + w; index.push(a, b, a + 1, b, b + 1, a + 1) }
  // Hướng mặt ra ngoài: thể tích có dấu phải dương.
  let vol = 0
  for (let i = 0; i < index.length; i += 3) { const [a, b, c] = [0, 1, 2].map((k) => index[i + k] * 3); vol += pos[a] * (pos[b + 1] * pos[c + 2] - pos[b + 2] * pos[c + 1]) - pos[a + 1] * (pos[b] * pos[c + 2] - pos[b + 2] * pos[c]) + pos[a + 2] * (pos[b] * pos[c + 1] - pos[b + 1] * pos[c]) }
  if (vol < 0) for (let i = 0; i < index.length; i += 3) [index[i], index[i + 1]] = [index[i + 1], index[i]]
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(tex, 2)); g.setIndex(index); g.computeVertexNormals()
  if (ring) { const n = g.attributes.normal; for (let i = 0; i <= rows; i++) { const a = i * w, b = a + cols, v = new T.Vector3(n.getX(a) + n.getX(b), n.getY(a) + n.getY(b), n.getZ(a) + n.getZ(b)).normalize(); n.setXYZ(a, v.x, v.y, v.z); n.setXYZ(b, v.x, v.y, v.z) } }
  return g
}
const TAU = Math.PI * 2, mix = (a: number, b: number, t: number) => a + (b - a) * t, clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v))
const smooth = (a: number, b: number, v: number) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t) }
const curve = (k: [number, number][], x: number) => { for (let i = 1; i < k.length; i++) if (x <= k[i][0]) { const t = (x - k[i - 1][0]) / (k[i][0] - k[i - 1][0]); return mix(k[i - 1][1], k[i][1], t * t * (3 - 2 * t)) } return k[k.length - 1][1] }
/** Góc quanh trục đứng, 0 là phía trước (+z). */
const spin = (j: number, cols: number) => (j / cols) * TAU - Math.PI

/** Đầu có má phúng phính và cằm nhỏ. Mắt, miệng do bộ tô vẽ thẳng lên bề mặt cong này. */
function face() {
  const g = new T.SphereGeometry(0.5, 36, 26), p = g.attributes.position
  for (let i = 0; i < p.count; i++) { const y = p.getY(i) * 2, k = 1 + 0.07 * Math.exp(-(((y + 0.38) / 0.34) ** 2)) - 0.05 * smooth(-0.62, -0.95, y); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * (1 + (k - 1) * 0.6)); if (y < -0.55) p.setY(i, (-0.55 + (y + 0.55) * 0.9) / 2) }
  g.computeVertexNormals()
  return g
}
/** Mũ tóc ôm đầu, chừa khuôn mặt. `edge` là độ cao mép tóc theo góc, tính theo bán kính đầu. */
function cap(edge: (a: number) => number, low: (y: number, a: number) => number, locks: number, top = 1.14, wide = 1.12, groove = 1) {
  const N = 18, C = 120
  return grid(N + 2, C, (i, j) => {
    const a = spin(j, C), end = Math.acos(clamp(edge(a) / top, -0.999, 0.999)), t = Math.min(1, i / N), q = t * end
    let y = top * Math.cos(q), r = y > 0 ? wide * Math.sin(q) : wide * low(y, a)
    // Rãnh giữa các lọn, sâu dần về đuôi tóc.
    r *= 1 + (0.026 * Math.cos(a * locks) + 0.012 * Math.cos(a * Math.round(locks * 2.6))) * groove * smooth(0.12, 0.7, t)
    if (i > N) { r *= i === N + 1 ? 0.955 : 0.86; y += i === N + 1 ? 0.015 : 0.09 }
    return [Math.sin(a) * r * 0.5, y * 0.5, Math.cos(a) * r * 0.5]
  }, (i, j) => [(j / C) * locks * 3, i / N])
}
const jag = (a: number, n: number, off = 0) => { const f = (((a * n + off) % 1) + 1) % 1; return Math.abs(f - 0.5) * 2 }
/** Mái rẽ lệch, hai bên ôm má, gáy ngắn. */
const mop = () => cap((a) => {
  const k = a - 0.2, s = Math.abs(a), bang = 0.6 - 0.36 * smooth(0, 0.5, Math.abs(k)) - 0.17 * (1 - jag(k + 0.13 * k * k, 2.6, 0.5)) ** 0.8, side = -0.52 - 0.12 * jag(s, 2.2), back = -0.72 - 0.06 * jag(s, 2)
  return s < 1.3 ? mix(bang, side, smooth(0.86, 1.12, s)) : mix(side, back, smooth(1.3, 1.9, s))
}, (y) => 1 - 0.34 * y * y, 11)
/** Tóc ngắn phồng ngang cằm, đuôi cụp vào. */
const bob = () => cap((a) => {
  const s = Math.abs(a), k = a + 0.25, bang = 0.54 - 0.3 * smooth(0, 0.5, Math.abs(k)) - 0.16 * (1 - jag(k, 2.7, 0.5)) ** 0.8
  return mix(bang, -1.02 - 0.07 * jag(s, 1.8), smooth(0.84, 1.1, s))
}, (y, a) => 1 + 0.16 * smooth(0, -0.6, y) - 0.24 * smooth(-0.72, -1.1, y) + 0.02 * Math.cos(a * 6), 12)

/** Mũ trùm ôm tóc, chừa khuôn mặt và gáy. */
const hood = () => cap((a) => { const s = Math.abs(a); return mix(0.66, -0.62, smooth(0.55, 1.5, s)) - 0.2 * smooth(1.6, 2.6, s) }, (y) => 1 - 0.1 * y * y, 11, 1.27, 1.235, 0.12)
/** Tai thỏ mềm rủ xuống, dẹt. Gốc ở (0,0), rủ về +x. */
const ear = () => sweep([[0, -0.05], [0.1, 0.16], [0.34, 0.3], [0.62, 0.2], [0.84, -0.06], [0.93, -0.3]], [0.1, 0.17, 0.22, 0.25, 0.255, 0.25, 0.22, 0.15, 0.004], { flat: 0.42, groove: 0, rows: 26, cols: 18 })

/** Ống uốn theo đường cong phẳng xy, tiết diện bầu dục, có rãnh lọn. */
function sweep(path: [number, number][], radii: number[], o: { flat?: number; lobes?: number; groove?: number; rows?: number; cols?: number } = {}) {
  const c = new T.CatmullRomCurve3(path.map(([x, y]) => new T.Vector3(x, y, 0))), rows = o.rows ?? 26, cols = o.cols ?? 20, n = o.lobes ?? 6, v = new T.Vector3(), d = new T.Vector3()
  const ks = radii.map((r, i): [number, number] => [i / (radii.length - 1), r])
  return grid(rows, cols, (i, j) => {
    const t = i / rows, q = (j / cols) * TAU; c.getPoint(t, v); c.getTangent(t, d)
    const r = Math.max(0.0005, curve(ks, t)) * (1 + (o.groove ?? 0.07) * Math.cos(q * n + t * 2.2)), a = Math.cos(q) * r, b = Math.sin(q) * r * (o.flat ?? 1)
    return [v.x - d.y * a, v.y + d.x * a, v.z + b]
  }, (i, j) => [(j / cols) * n * 2, i / rows])
}
/** Đuôi tóc bồng, thắt ở gốc và cong lên ở ngọn. Gốc tọa độ là chỗ buộc, tóc chĩa về +x. */
const tail = () => sweep([[0, 0], [0.15, 0.02], [0.36, -0.16], [0.46, -0.46], [0.36, -0.78], [0.2, -0.98], [0.3, -1.12], [0.52, -1.1], [0.62, -0.94], [0.54, -0.84]], [0.07, 0.2, 0.31, 0.36, 0.33, 0.24, 0.15, 0.1, 0.06, 0.004], { lobes: 5, groove: 0.1, rows: 40, cols: 24 })
/** Lọn thẳng, ngọn nhọn; gốc ở trên. */
const lock = () => sweep([[0, 0], [0.05, -0.3], [0.04, -0.62], [-0.05, -0.86], [-0.16, -1]], [0.1, 0.24, 0.23, 0.14, 0.004], { flat: 0.55, lobes: 3, groove: 0.1, rows: 16, cols: 14 })
/** Lọn xoăn nhỏ hai bên má. */
const curl = () => sweep([[0, 0], [0.06, -0.3], [-0.04, -0.6], [0.02, -0.86], [0.22, -0.92], [0.27, -0.76], [0.17, -0.7]], [0.05, 0.1, 0.09, 0.075, 0.06, 0.04, 0.004], { lobes: 3, rows: 26, cols: 10 })

/** Một cánh nơ phồng: chụm ở gốc, xòe về +x, có nếp gấp gần nút. */
function loop() {
  const rows = 18, cols = 26, H: [number, number][] = [[0, 0.11], [0.2, 0.24], [0.5, 0.42], [0.78, 0.5], [0.93, 0.45], [1, 0.02]], D: [number, number][] = [[0, 0.1], [0.3, 0.24], [0.7, 0.3], [0.93, 0.2], [1, 0.01]]
  return grid(rows, cols, (i, j) => {
    const t = Math.sin(((i / rows) * Math.PI) / 2), q = (j / cols) * TAU, c = Math.cos(q), s = Math.sin(q), fold = 1 + 0.16 * Math.cos(q * 6) * (1 - smooth(0.05, 0.75, t))
    return [t - 0.13 * smooth(0.6, 1, t) * (1 - Math.abs(c)), Math.sign(c) * Math.abs(c) ** 0.85 * curve(H, t) * fold + 0.06 * t, s * curve(D, t) * fold]
  }, (i, j) => [Math.sin(((i / rows) * Math.PI) / 2) * 3.6, Math.cos((j / cols) * TAU) * 1.9])
}
/** Dải ruy băng rủ, ngọn xẻ chéo. */
const ribbon = () => grid(8, 12, (i, j) => { const t = i / 8, q = (j / 12) * TAU, w = 0.16 + 0.34 * t; return [Math.cos(q) * w + 0.12 * Math.sin(t * 3), -t - (i === 8 ? 0.12 * Math.cos(q) : 0), Math.sin(q) * (0.09 - 0.05 * t) + 0.07 * Math.sin(t * 4)] }, (i, j) => [i / 3, j / 6])

export const BELL: [number, number][] = [[-0.5, 0.5], [-0.3, 0.472], [-0.05, 0.415], [0.2, 0.33], [0.4, 0.23], [0.5, 0.18]]
export const bell = (t: number) => { for (let i = 1; i < BELL.length; i++) if (t <= BELL[i][0]) { const [a, r] = BELL[i - 1], [b, q] = BELL[i]; return r + ((q - r) * Math.max(0, t - a)) / (b - a) } return 0.18 }
/** Váy có nếp gấp thật, có đáy nên nhìn từ dưới không rỗng. */
function skirt() {
  const rows = 12, cols = 90
  return grid(rows + 2, cols, (i, j) => {
    const a = spin(j, cols), t = Math.min(1, i / rows), y = 0.5 - t, r = i > rows ? (i === rows + 1 ? 0.44 : 0) : bell(y) * (1 + (0.05 * Math.cos(a * 15) + 0.016 * Math.cos(a * 8 + 1)) * t * t)
    return [Math.sin(a) * r, i > rows ? (i === rows + 1 ? -0.47 : -0.3) : y, Math.cos(a) * r]
  }, (i, j) => [(j / cols) * 20, Math.min(1, i / rows) * 3.4])
}
/** Bèo nhún: vành ngắn lượn sóng. */
function frill() {
  const cols = 132, R = [0.42, 0.455, 0.49, 0.5, 0.47, 0.4], Y = [0.5, 0.2, -0.25, -0.5, -0.42, 0.3]
  return grid(5, cols, (i, j) => { const a = spin(j, cols), w = Math.cos(a * 22), k = i === 0 || i === 5 ? 0 : i === 3 ? 1 : 0.6; return [Math.sin(a) * (R[i] + 0.018 * w * k), Y[i] + (i === 3 || i === 4 ? 0.13 * w : 0), Math.cos(a) * (R[i] + 0.018 * w * k)] }, (i, j) => [(j / cols) * 22, i / 5])
}
/** Tạp dề bo tròn áp lên mặt trước váy, viền nhún. */
function apron() {
  const rows = 12, cols = 36, A = 0.86
  return grid(rows + 1, cols, (i, j) => {
    const q = (j / cols) * 2 - 1, a = q * A * (1 - 0.18 * (1 - Math.min(1, i / rows))), low = -0.4 + 0.46 * Math.abs(q) ** 3.2 + 0.018 * Math.cos(q * 30), t = Math.min(1, i / rows), y = mix(0.5, low, t), side = smooth(0.93, 1, Math.abs(q)), r = bell(y) * (i > rows ? 1.0 : 1.085 - 0.07 * side) + (i > rows ? 0 : 0.008)
    return [Math.sin(a) * r, y + (i > rows ? 0.02 : 0), Math.cos(a) * r]
  }, (i, j) => [(j / cols) * 4, Math.min(1, i / rows) * 4], false)
}
/** Vòng cung: quai giỏ. */
const arch = () => sweep(Array.from({ length: 9 }, (_, i) => { const a = Math.PI - (i / 8) * Math.PI; return [Math.cos(a) * 0.46, Math.sin(a) * 0.94] as [number, number] }), [0.05, 0.045, 0.045, 0.045, 0.05], { lobes: 3, groove: 0.16, rows: 22, cols: 8 })
/** Vành trăng khuyết. */
const moon = () => { const s = new T.Shape(); s.absarc(0, 0, 0.46, 0.7, TAU - 0.7, false); s.absarc(0.2, 0, 0.34, TAU - 1.05, 1.05, true); return toCreasedNormals(mergeVertices(new T.ExtrudeGeometry(s, { depth: 0.12, bevelEnabled: true, bevelSize: 0.04, bevelThickness: 0.05, bevelSegments: 2, curveSegments: 14 })).translate(0, 0, -0.06), 1) }

export const CHIBI = { face, mop, bob, tail, lock, curl, loop, ribbon, skirt, frill, apron, arch, moon, hood, ear }
export type ChibiGeo = keyof typeof CHIBI
