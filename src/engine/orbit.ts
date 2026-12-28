/** Máy quay quanh một điểm, dùng chung cho mọi cảnh. Thuần số học nên kiểm thử được không cần WebGL. */
export interface Aim { yaw: number; pitch: number; x: number; y: number; z: number; span: number }
export type V3 = [number, number, number]
const TAU = Math.PI * 2
const DRAG_GAIN = 0.004875 // rad / CSS px
const COAST_MS = 55
export const deg = (d: number) => (d * Math.PI) / 180
/** Góc tương đương với `to` nằm gần `from` nhất: đi từ 359° sang 0° chỉ xoay một độ. */
export const nearest = (from: number, to: number) => from + ((((to - from) % TAU) + TAU * 1.5) % TAU) - Math.PI
export const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v))

export class Orbit {
  now: Aim = { yaw: 0, pitch: 0.17, x: 0, y: 0, z: 0, span: 9 }
  goal: Aim = { ...this.now }
  W = 1; H = 1; reach = 60
  low = deg(5); high = deg(65); near = 3; far = 60
  // Trong lúc kéo chỉ đo vận tốc. Sau khi nhả mới tích phân phần quán tính.
  private coasting = false
  private vx = 0; private vy = 0
  /** Hướng từ tâm ra máy quay. */
  out(a = this.now): V3 { const c = Math.cos(a.pitch); return [Math.sin(a.yaw) * c, Math.sin(a.pitch), Math.cos(a.yaw) * c] }
  right(a = this.now): V3 { return [Math.cos(a.yaw), 0, -Math.sin(a.yaw)] }
  up(a = this.now): V3 { const s = Math.sin(a.pitch); return [-Math.sin(a.yaw) * s, Math.cos(a.pitch), -Math.cos(a.yaw) * s] }
  /** Tia nhìn qua một điểm ảnh: gốc và hướng đi vào cảnh. */
  ray(px: number, py: number): { o: V3; d: V3 } {
    const a = this.now, e = this.out(), r = this.right(), u = this.up(), sx = (px / this.W - 0.5) * a.span * (this.W / this.H), sy = (0.5 - py / this.H) * a.span
    return { o: [0, 1, 2].map((i) => [a.x, a.y, a.z][i] + e[i] * this.reach + r[i] * sx + u[i] * sy) as V3, d: [-e[0], -e[1], -e[2]] }
  }
  project(p: V3): { x: number; y: number; depth: number } {
    const a = this.now, q = [p[0] - a.x, p[1] - a.y, p[2] - a.z], dot = (v: V3) => q[0] * v[0] + q[1] * v[1] + q[2] * v[2]
    return { x: this.W / 2 + (dot(this.right()) / a.span) * this.H, y: this.H / 2 - (dot(this.up()) / a.span) * this.H, depth: dot(this.out()) }
  }
  /** Xoay theo ngón tay: ngang không giới hạn, dọc bị chặn. */
  turn(dx: number, dy: number, dt = 16) {
    this.coasting = false
    const k = DRAG_GAIN, g = this.goal, n = this.now
    g.yaw -= dx * k; g.pitch = clamp(g.pitch + dy * k, this.low, this.high)
    n.yaw = g.yaw; n.pitch = g.pitch
    const ms = Math.max(4, dt), weight = 1 - Math.exp(-ms / 30)
    this.vx += (-dx * k / ms - this.vx) * weight
    this.vy += (dy * k / ms - this.vy) * weight
  }
  /** Buông tay: còn trớn thì xoay thêm một chút. */
  let(go: boolean) {
    const speed = Math.hypot(this.vx, this.vy)
    this.coasting = go && speed > 0.0006
    if (!this.coasting) { this.vx = this.vy = 0; return }
    // Giới hạn tổng góc trôi cả khi vuốt chéo (tích phân vận tốc giảm mũ).
    const scale = Math.min(1, deg(7) / (speed * COAST_MS))
    this.vx *= scale; this.vy *= scale
  }
  /** Bay tới một góc nhìn theo đường ngắn nhất. */
  fly(a: Partial<Aim>) {
    this.let(false)
    const g = Object.assign(this.goal, a)
    g.yaw = nearest(this.now.yaw, g.yaw); g.pitch = clamp(g.pitch, this.low, this.high)
  }
  snap() { this.let(false); this.now = { ...this.goal } }
  /** Phóng quanh điểm (px, py): điểm dưới ngón tay đứng yên. */
  zoomAt(f: number, px = this.W / 2, py = this.H / 2) {
    const g = this.goal, old = g.span
    g.span = clamp(g.span / f, this.near, this.far)
    const k = old - g.span, sx = (px / this.W - 0.5) * (this.W / this.H) * k, sy = (0.5 - py / this.H) * k, r = this.right(g), u = this.up(g)
    g.x += r[0] * sx + u[0] * sy; g.y += u[1] * sy; g.z += r[2] * sx + u[2] * sy
  }
  /** Dời khung nhìn: trượt trên sàn khi xem phòng, trượt theo mặt tủ khi xem tủ. */
  pan(dx: number, dy: number, floor: boolean) {
    const g = this.goal, k = g.span / this.H, r = this.right(g)
    g.x -= r[0] * dx * k; g.z -= r[2] * dx * k
    if (floor) { const s = Math.max(0.35, Math.sin(g.pitch)), f = (dy * k) / s; g.x -= Math.sin(g.yaw) * f; g.z -= Math.cos(g.yaw) * f } else g.y += (dy * k) / Math.max(0.5, Math.cos(g.pitch))
    this.now.x = g.x; this.now.y = g.y; this.now.z = g.z
  }
  /** Tiến một bước; trả về true nếu máy quay còn đang chạy. Kết quả không phụ thuộc nhịp khung hình. */
  step(dt: number, calm: boolean): boolean {
    const g = this.goal, n = this.now
    if (calm) this.let(false)
    if (this.coasting) {
      const e = Math.exp(-dt / COAST_MS), run = COAST_MS * (1 - e)
      g.yaw += this.vx * run; n.yaw += this.vx * run
      const p = clamp(g.pitch + this.vy * run, this.low, this.high); n.pitch += p - g.pitch; g.pitch = p
      this.vx *= e; this.vy *= e
      if (Math.hypot(this.vx, this.vy) < 2e-5) this.let(false)
    }
    const k = calm ? 1 : 1 - Math.exp(-dt / 105)
    let left = 0
    for (const i of ['yaw', 'pitch', 'x', 'y', 'z', 'span'] as const) { const d = g[i] - n[i]; if (Math.abs(d) < 1e-4) n[i] = g[i]; else { n[i] += d * k; left += Math.abs(d) } }
    return left > 0.002 || this.coasting
  }
}

// ───── Giao của tia với các hình đơn giản
export interface Box { lo: V3; hi: V3 }
/** Khoảng cách tới hộp, hoặc null nếu trượt. Tia song song với mặt hộp vẫn đúng, không chia cho 0. */
export function hitBox(o: V3, d: V3, lo: V3, hi: V3): number | null {
  let a = -Infinity, b = Infinity
  for (let i = 0; i < 3; i++) {
    if (Math.abs(d[i]) < 1e-9) { if (o[i] < lo[i] || o[i] > hi[i]) return null; continue }
    let p = (lo[i] - o[i]) / d[i], q = (hi[i] - o[i]) / d[i]
    if (p > q) [p, q] = [q, p]
    a = Math.max(a, p); b = Math.min(b, q)
    if (a > b) return null
  }
  return b < 0 ? null : Math.max(0, a)
}
export function hitBall(o: V3, d: V3, c: V3, r: number): number | null {
  const q: V3 = [o[0] - c[0], o[1] - c[1], o[2] - c[2]], b = q[0] * d[0] + q[1] * d[1] + q[2] * d[2], k = b * b - (q[0] ** 2 + q[1] ** 2 + q[2] ** 2 - r * r)
  return k < 0 ? null : Math.max(0, -b - Math.sqrt(k))
}
export const along = (o: V3, d: V3, t: number): V3 => [o[0] + d[0] * t, o[1] + d[1] * t, o[2] + d[2] * t]
