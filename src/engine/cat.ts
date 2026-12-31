import { clamp, nearest, type V3 } from './orbit'

/**
 * Hành vi của Mochi, không phụ thuộc giao diện hay nhịp khung hình.
 * Ba lớp tách nhau: cảm nhận tay (stroke, fast), trạng thái (mode), và dáng (pose) để phần vẽ dùng.
 * Trục của mèo: +z là phía trước, +x là bên trái của chính mèo.
 */
export type Zone = 'tran' | 'ma-trai' | 'ma-phai' | 'cam' | 'lung' | 'duoi'
export type Tool = 'tay' | 'luoc' | 'khan' | 'can-cau' | 'banh'
/** Điểm chạm: vùng, tọa độ trong hệ của đầu hoặc thân mèo, và `s` là vị trí dọc lưng 0 (vai) đến 1 (mông). */
export interface Touch { zone: Zone; p: V3; s: number; brush: boolean; wipe?: boolean }
export type Mode = 'nam' | 'ngoi' | 'di' | 'rinh' | 'vo' | 'vuon' | 'an' | 'mung'
export type Event = 'tim' | 'meo' | 'an' | 'vo' | 'day'
export interface Pose {
  sit: number; lie: number; crouch: number
  /** Mi mắt 0 mở, 1 khép. */
  lid: number
  yaw: number; pitch: number; roll: number
  earL: number; earR: number
  arch: number; archAt: number
  wag: number; curl: number
  /** Chân trước đang vươn: 0 đến 1. */
  paw: number; chew: number; lean: number
}
export interface Spot { x: number; z: number; y: number; lie: boolean }
export interface World { spots: Record<string, Spot>; hub: { x: number; z: number }; bounds: { x0: number; x1: number; z0: number; z1: number }; posts: { x: number; z: number; r: number }[] }
export const PATCHES = 6
const smooth = (a: number, b: number, v: number) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t) }
const STEP = 1 / 120
/** Tham số thử nghiệm, đơn vị giây và đơn vị cảnh mỗi giây. */
export const FEEL = { slow: 0.08, calm: 0.3, brisk: 4.2, fast: 6.5, build: 0.6, fade: 0.8, heart: 1.5, more: 1, full: 5, digest: 18 }

export class Cat {
  x = 0; y = 0; z = 0; yaw = 0
  mode: Mode = 'ngoi'; time = 0; phase = 0; speed = 0
  pose: Pose = { sit: 1, lie: 0, crouch: 0, lid: 0, yaw: 0, pitch: 0, roll: 0, earL: 0, earR: 0, arch: 0, archAt: 0.4, wag: 0.3, curl: 0.4, paw: 0, chew: 0, lean: 0 }
  /** Mức hưởng ứng 0 đến 1, tăng khi vuốt đều, giảm khi dừng hoặc buông. */
  stroke = 0; purr = 0
  clean = 0
  tidy = [0.45, 0.25, 0.5, 0.3, 0.55, 0.35]
  ball = { x: 0, z: 0, y: 0.26, vx: 0, vz: 0, held: false, spin: 0 }
  feather: V3 | null = null
  treat: V3 | null = null
  events: Event[] = []
  /** Trong trận: đứng yên một chỗ, chỉ phản ứng nhẹ. */
  still = false
  /** Khi đang xếp tủ: chỉ quanh quẩn ở những chỗ này để luôn nhìn thấy nhau. */
  haunts: string[] | null = null
  private touch: Touch | null = null; private last: Touch | null = null; private from: V3 | null = null
  private v = 0; private hurry = 0; private joy = 0; private given = 0; private flick = 0; private turned = 0; private gaze: V3 | null = null; private gazeFor = 0
  private talk = 0; private wavePaw = 0; private spin = 0
  private path: Spot[] = []; private goal: Spot | null = null; private rest = 6; private kicks = 0; private leap = { x: 0, z: 0, x1: 0, z1: 0 }; private charge = 0; private seed = 7; private wait = 0; private floor = 0; private bored = 0
  constructor(public world: World) {}
  private rand() { this.seed = (Math.imul(this.seed, 1664525) + 1013904223) >>> 0; return this.seed / 4294967296 }

  /** Báo điểm chạm mới nhất. Gọi bao nhiêu lần cũng được: chỉ vị trí lúc tick mới có nghĩa. */
  feel(t: Touch | null) {
    if (t && !this.touch) { this.flick = 1; this.from = null; this.v = 0; this.hurry = 0; if (this.mode === 'di' && !this.still) { this.path = []; this.floor = 0; this.set('ngoi') } }
    if (t && this.touch && t.zone !== this.touch.zone && (t.zone === 'lung') !== (this.touch.zone === 'lung')) this.from = null
    this.touch = t
    if (t) this.last = t
  }
  beginCare() {
    if (this.mode === 'di') {
      this.path = []
      this.floor = 0
      this.set('ngoi')
    }
    this.gazeFor = 0
    this.grooming = true
  }
  grooming = false
  brushing = false
  /** A drop at the mouth completes the bite even when the finger lifts early. */
  releaseTreat(cancel = false) {
    const t = this.treat, m = this.mouth()
    this.treat = !cancel && t && !this.busy && Math.hypot(t[0]-m[0], t[1]-m[1], t[2]-m[2]) < 0.62 ? m : null
  }
  offerTreat(): boolean {
    if (this.still || this.busy || this.treat) return false
    this.feather = null
    this.treat = this.mouth()
    return true
  }
  get touching() { return this.touch }
  /** Nhìn theo một điểm trong phòng một lúc, ví dụ món vừa đặt lên kệ. */
  watch(p: V3, secs = 1.6) { this.gaze = p; this.gazeFor = secs }
  /** Phản ứng ngắn khi bạn chơi gửi tim: giật tai và ngẩng lên, không di chuyển. */
  cheer() { this.flick = 1; this.turned = 0.9 }
  party() { if (!this.busy) this.set('mung') }
  /** Gọi Mochi kêu meo meo dễ thương. */
  meow() { this.talk = 0.9; this.flick = 1; this.turned = 1 }
  /** Mochi ngồi giơ chân trước đập tay chào bé. */
  highFive() { this.wavePaw = 1.3; this.flick = 1; this.turned = 1; if (this.mode === 'nam') this.set('ngoi') }
  /** Mochi bật nhảy xoay vòng 360° vui vẻ. */
  spinJump() { if (this.busy) return; this.spin = 0.6; this.set('mung') }
  /** Đổi giữa cuộn tròn ngủ gật và ngồi dậy. */
  nap() { if (this.busy) return false; this.path = []; this.set(this.mode === 'nam' ? 'ngoi' : 'nam'); return this.mode === 'nam' }
  get busy() { return this.mode === 'vo' || this.mode === 'an' || this.mode === 'mung' }
  put(s: Spot, yaw = 0) { this.x = s.x; this.z = s.z; this.y = this.floor = s.y; this.yaw = yaw; this.path = []; this.goal = s; this.set(s.lie ? 'nam' : 'ngoi'); Object.assign(this.pose, { sit: s.lie ? 0 : 1, lie: s.lie ? 1 : 0, crouch: 0 }) }
  goTo(s: Spot) {
    if (this.busy) return
    this.goal = s
    const d = Math.hypot(s.x - this.x, s.z - this.z)
    if (d < 0.15) { this.set(s.lie ? 'nam' : 'ngoi'); return }
    const h = this.world.hub, direct = this.clear(this, s)
    this.path = direct ? [s] : [{ ...h, y: 0, lie: false }, s]; this.set('di')
  }
  /** Gọi mèo: đến gần nếu đường trống. */
  call(x: number, z: number) { this.flick = 1; this.watch([x, 1.4, z], 2); if (this.still) return; const b = this.world.bounds; this.goTo({ x: clamp(x, b.x0, b.x1), z: clamp(z, b.z0, b.z1), y: 0, lie: false }) }
  private clear(a: { x: number; z: number }, b: { x: number; z: number }) {
    const dx = b.x - a.x, dz = b.z - a.z, l = dx * dx + dz * dz || 1
    return this.world.posts.every((p) => { const t = clamp(((p.x - a.x) * dx + (p.z - a.z) * dz) / l, 0, 1), d = Math.hypot(a.x + dx * t - p.x, a.z + dz * t - p.z); return d > p.r || Math.hypot(b.x - p.x, b.z - p.z) < p.r || Math.hypot(a.x - p.x, a.z - p.z) < p.r })
  }
  private set(m: Mode) { if (m !== this.mode) { this.mode = m; this.time = 0; this.charge = 0 } }

  tick(dt: number) {
    let left = clamp(dt, 0, 0.25)
    const to = this.touch?.p, a = this.from ?? to, n = Math.max(1, Math.ceil(left / STEP - 1e-6)), h = left / n
    // Vận tốc tay tính trên cả quãng giữa hai lần tick, nên 30, 60 hay 120 Hz cho cùng kết quả.
    const speed = to && a && left > 0 ? Math.hypot(to[0] - a[0], to[1] - a[1], to[2] - a[2]) / left : 0
    this.from = to ? [...to] : null
    while (left > 1e-9) { this.sub(h, speed); left -= h }
  }
  private sub(h: number, speed: number) {
    const E = (tau: number) => 1 - Math.exp(-h / tau)
    this.time += h; this.phase += h
    // ── Cảm nhận tay
    this.v += (speed - this.v) * E(0.07)
    const on = !!this.touch, good = on ? smooth(FEEL.slow, FEEL.calm, this.v) * (1 - smooth(FEEL.brisk, FEEL.fast, this.v)) : 0
    this.hurry = clamp(this.hurry + (on && this.v > FEEL.fast ? h / 0.25 : -h / 0.7), 0, 1)
    this.stroke = clamp(this.stroke + (good > 0.2 ? (good * h) / FEEL.build : -h / FEEL.fade), 0, 1)
    if (this.hurry > 0.6) this.stroke = Math.max(0, this.stroke - h * 3)
    this.purr += ((this.stroke > 0.55 ? 1 : 0) - this.purr) * E(0.25)
    this.given = Math.max(0, this.given - h / FEEL.digest)
    if (on && good > 0.3 && this.stroke > 0.6) {
      this.joy += good * h
      if (this.given < FEEL.full - 0.5 && this.joy > FEEL.heart + FEEL.more * this.given) { this.joy = 0; this.given++; this.events.push('tim') }
    } else if (!on) this.joy = Math.max(0, this.joy - h * 0.5)
    if (this.touch?.brush && this.touch.zone === 'lung' && good > 0.2) { const at = this.touch.s * (PATCHES - 1); for (let i = 0; i < PATCHES; i++) this.tidy[i] = Math.min(1, this.tidy[i] + (Math.max(0, 1 - Math.abs(i - at) / 1.85) * good * h) / 0.48) }
    if (this.touch?.wipe && this.touch.zone !== 'lung' && this.touch.zone !== 'duoi' && good > 0.2) this.clean = Math.min(1, this.clean + good * h / 1.6)
    this.flick = Math.max(0, this.flick - h / 0.35); this.turned = Math.max(0, this.turned - h); this.gazeFor = Math.max(0, this.gazeFor - h)
    this.talk = Math.max(0, this.talk - h); this.wavePaw = Math.max(0, this.wavePaw - h)
    if (this.spin > 0) { const step = Math.min(this.spin, h); this.yaw += (Math.PI * 2 * step) / 0.6; this.spin = Math.max(0, this.spin - h) }

    this.roll(h)
    this.act(h, E)
    this.shape(E)
  }
  /** Quả bóng lăn chậm dần, dội vào biên phòng và chân đồ đạc. */
  private roll(h: number) {
    const b = this.ball, w = this.world.bounds
    if (b.held) return
    b.x += b.vx * h; b.z += b.vz * h
    const f = Math.exp(-h * 0.95); b.vx *= f; b.vz *= f; b.spin += Math.hypot(b.vx, b.vz) * h * 3.8
    if (Math.hypot(b.vx, b.vz) < 0.05) b.vx = b.vz = 0
    if (b.x < w.x0 || b.x > w.x1) { b.vx *= -0.62; b.x = clamp(b.x, w.x0, w.x1) }
    if (b.z < w.z0 || b.z > w.z1) { b.vz *= -0.62; b.z = clamp(b.z, w.z0, w.z1) }
    for (const p of this.world.posts) {
      const dx = b.x - p.x, dz = b.z - p.z, d = Math.hypot(dx, dz) || 1e-6, r = p.r * 0.8
      if (d < r) { const nx = dx / d, nz = dz / d, k = b.vx * nx + b.vz * nz; b.x = p.x + nx * r; b.z = p.z + nz * r; if (k < 0) { b.vx -= 1.6 * k * nx; b.vz -= 1.6 * k * nz } }
    }
  }
  private prey(): V3 | null {
    if (this.still) return null
    if (this.feather) return this.feather
    if (this.grooming) return null
    const b = this.ball
    if (b.held) this.bored = 0
    return b.held || (!this.bored && (Math.hypot(b.vx, b.vz) > 0.25 || this.wait > 0)) ? [b.x, b.y, b.z] : null
  }
  private face(x: number, z: number, k: number) { this.yaw += (nearest(this.yaw, Math.atan2(x - this.x, z - this.z)) - this.yaw) * k }
  private act(h: number, E: (t: number) => number) {
    const prey = this.prey(), far = prey ? Math.hypot(prey[0] - this.x, prey[2] - this.z) : Infinity
    this.speed *= Math.exp(-h / 0.12); this.wait = Math.max(0, this.wait - h); this.bored = Math.max(0, this.bored - h)
    if (this.treat && !this.still && !this.busy) {
      const t = this.treat, d = Math.hypot(t[0] - this.x, t[2] - this.z)
      if (d < 3.2 && this.mode !== 'vuon') { this.path = []; this.set('vuon') }
      if (d >= 3.6 && this.mode === 'vuon') this.set('ngoi')
    } else if (this.mode === 'vuon' && !this.treat) this.set('ngoi')
    switch (this.mode) {
      case 'nam': case 'ngoi':
        this.y += (this.floor - this.y) * E(0.1)
        if (prey && far < 6 && !this.touch) { this.floor = 0; this.set('rinh'); this.kicks = 0; break }
        if (this.touch || this.gazeFor || this.still || this.grooming) { this.rest = Math.max(this.rest, 5); break }
        this.rest -= h
        if (this.rest < 0) {
          this.rest = 14 + this.rand() * 14
          const all = Object.entries(this.world.spots).filter(([k]) => !this.haunts || this.haunts.includes(k)).map(([, s]) => s).filter((s) => Math.hypot(s.x - this.x, s.z - this.z) > 0.6)
          if (all.length) this.goTo(all[Math.floor(this.rand() * all.length)])
        }
        break
      case 'di': {
        const t = this.path[0]
        if (!t) { const s = this.goal; this.floor = s?.y ?? 0; this.set(s?.lie ? 'nam' : 'ngoi'); break }
        if (prey && far < 5) { this.path = []; this.floor = 0; this.set('rinh'); this.kicks = 0; break }
        const d = Math.hypot(t.x - this.x, t.z - this.z), v = 1.55 * smooth(0, 0.35, this.time) * (this.path.length === 1 ? Math.max(0.35, smooth(0, 0.7, d)) : 1)
        this.face(t.x, t.z, E(0.16)); this.speed = v
        const go = Math.min(d, v * h); if (d > 1e-6) { this.x += ((t.x - this.x) / d) * go; this.z += ((t.z - this.z) / d) * go }
        // Bước lên ghế hoặc ổ ở đoạn cuối, chân luôn sát mặt đỡ.
        const lift = this.path.length === 1 ? smooth(1.15, 0.5, d) * t.y : 0, down = this.floor * smooth(1.1, 0.5, Math.hypot(this.x - this.leap.x, this.z - this.leap.z))
        if (this.time < h * 1.5) { this.leap.x = this.x; this.leap.z = this.z }
        this.y += (Math.max(lift, down) - this.y) * E(0.07)
        if (d < 0.06) { this.path.shift(); if (!this.path.length) this.floor = t.y }
        break
      }
      case 'rinh': {
        this.y += (0 - this.y) * E(0.09); this.floor = 0
        if (!prey || far > 7.5) { this.set('ngoi'); this.rest = 5; break }
        this.face(prey[0], prey[2], E(0.13))
        const fast = far > 1.7
        if (fast) { this.speed = clamp((far - 1.5) * 1.5, 0.5, 2.3); this.x += Math.sin(this.yaw) * this.speed * h; this.z += Math.cos(this.yaw) * this.speed * h; this.keep() }
        this.charge = far < 2.1 ? this.charge + h : Math.max(0, this.charge - h)
        // Bóng gần đứng yên thì khều nhẹ thay vì vồ.
        if (far < 0.85 && !this.feather && !this.ball.held) { this.set('an'); this.mode = 'vo'; this.time = 0; this.leap = { x: this.x, z: this.z, x1: this.x, z1: this.z }; break }
        if (this.charge > 0.55) { const r = Math.max(0, far - 0.55); this.leap = { x: this.x, z: this.z, x1: this.x + Math.sin(this.yaw) * r, z1: this.z + Math.cos(this.yaw) * r }; this.events.push('vo'); this.set('vo') }
        break
      }
      case 'vo': {
        const hop = Math.hypot(this.leap.x1 - this.leap.x, this.leap.z1 - this.leap.z) > 0.2, T = hop ? 0.42 : 0.18, k = clamp(this.time / T, 0, 1)
        this.x = this.leap.x + (this.leap.x1 - this.leap.x) * k; this.z = this.leap.z + (this.leap.z1 - this.leap.z) * k; this.keep()
        this.y = hop ? Math.sin(Math.PI * k) * 0.55 : 0
        if (this.time > T + 0.22) {
          const b = this.ball
          if (!this.feather && !b.held && Math.hypot(b.x - this.x, b.z - this.z) < 1.5) {
            const a = this.yaw + (this.rand() - 0.5) * 1.3, v = 2.2 + this.rand() * 1.4
            b.vx = Math.sin(a) * v; b.vz = Math.cos(a) * v; this.kicks++; this.events.push('day'); this.wait = this.kicks < 4 ? 1.6 : 0
            for (let i = 0; i < PATCHES; i++) this.tidy[i] = Math.max(0.1, this.tidy[i] - 0.05)
          }
          // Đẩy vài lần rồi nghỉ, tới khi có người lăn bóng lại.
          const more = this.kicks < 4 || !!this.feather || b.held
          this.set(more ? 'rinh' : 'ngoi'); this.charge = -0.25
          if (!more) { this.rest = 7; this.bored = 12; b.vx *= 0.4; b.vz *= 0.4 }
        }
        break
      }
      case 'vuon': {
        const t = this.treat!, d = Math.hypot(t[0] - this.x, t[2] - this.z)
        // Keep the seat height when eating on a chair. Only step down to walk.
        if (d > 0.95) this.floor = 0
        this.y += (this.floor - this.y) * E(0.1)
        this.face(t[0], t[2], E(0.14))
        if (d > 0.95) { this.speed = clamp((d - 0.8) * 1.4, 0.35, 1.5); this.x += Math.sin(this.yaw) * this.speed * h; this.z += Math.cos(this.yaw) * this.speed * h; this.keep() }
        // Chỉ ăn khi miếng bánh ở ngay trước miệng đủ lâu để ngửi.
        const m = this.mouth(), near = Math.hypot(t[0] - m[0], t[1] - m[1], t[2] - m[2]) < 0.62
        this.charge = near ? this.charge + h : Math.max(0, this.charge - h * 2)
        if (this.charge > 0.45) { this.treat = null; this.set('an') }
        break
      }
      case 'an':
        if (this.time > 1.5) { this.events.push('an'); this.set('ngoi'); this.rest = 8 }
        break
      case 'mung':
        this.y = this.floor + Math.sin(Math.PI * clamp(this.time / 0.5, 0, 1)) * 0.35
        if (this.time > 0.6) { this.y = this.floor; this.set(this.goal?.lie && !this.still ? 'nam' : 'ngoi') }
    }
  }
  /** Không xuyên đồ đạc hay ra khỏi phòng. */
  private keep() {
    const w = this.world.bounds
    this.x = clamp(this.x, w.x0, w.x1); this.z = clamp(this.z, w.z0, w.z1)
    for (const p of this.world.posts) { const dx = this.x - p.x, dz = this.z - p.z, d = Math.hypot(dx, dz) || 1e-6; if (d < p.r) { this.x = p.x + (dx / d) * p.r; this.z = p.z + (dz / d) * p.r } }
  }
  /** Vị trí miệng trong phòng. */
  mouth(): V3 { const f = this.mode === 'vuon' ? 0.82 : 0.6; return [this.x + Math.sin(this.yaw) * f, this.y + 0.82, this.z + Math.cos(this.yaw) * f] }

  private shape(E: (t: number) => number) {
    const p = this.pose, s = Math.max(this.touch ? 0.32 : 0, smooth(0, 1, this.stroke)), t = this.touch, z = t?.zone ?? this.last?.zone, m = this.mode, f = this.phase
    const move = (k: keyof Pose, v: number, tau = 0.16) => { p[k] += (v - p[k]) * E(tau) }
    const resting = m === 'nam' || m === 'ngoi'
    const lie = resting && (this.grooming ? this.brushing : m === 'nam'), sit = resting && !lie || m === 'an' || m === 'mung', low = m === 'rinh'
    move('lie', lie ? 1 : 0, 0.28); move('sit', sit ? 1 : m === 'vuon' && this.speed < 0.2 ? 0.6 : 0, 0.2); move('crouch', low ? 1 : m === 'vo' && this.time > 0.42 ? 0.5 : 0, 0.14)
    // Đầu tìm tay hoặc tìm thứ đang để ý.
    let yaw = 0, pitch = lie ? 0.12 : 0, roll = 0
    const look = this.prey() ?? this.treat ?? (this.gazeFor ? this.gaze : null)
    if (look) { const d = Math.hypot(look[0] - this.x, look[2] - this.z); yaw = clamp(nearest(0, Math.atan2(look[0] - this.x, look[2] - this.z) - this.yaw), -1, 1); pitch = clamp(-Math.atan2(look[1] - this.y - 1, Math.max(0.6, d)) * 0.8, -0.6, 0.45) }
    else if (!t && s < 0.05) { yaw = Math.sin(f * 0.37) * 0.22; pitch += Math.sin(f * 0.29) * 0.05 }
    const hurry = this.hurry
    if (z && (t || s > 0)) {
      const side = z === 'ma-trai' ? 1 : z === 'ma-phai' ? -1 : 0, on = t ? 1 : 0, dir = t && t.zone !== 'lung' ? clamp(t.p[0] * 1.2, -0.5, 0.5) : 0
      yaw += dir * 0.4 * on * (1 - s)
      if (side) { roll += side * -0.42 * s; yaw += side * 0.34 * s + Math.sin(f * 7.5) * 0.07 * s }
      if (z === 'tran') { pitch += -0.24 * s + Math.sin(f * 5) * 0.05 * s; roll += dir * -0.3 * s }
      if (z === 'cam') pitch -= 0.55 * s
      if (z === 'lung') { pitch -= 0.12 * s; yaw += 0.25 * s }
      if (hurry > 0.05) yaw += (t && t.p[0] > 0 ? -1 : 1) * 0.75 * hurry
    }
    if (this.grooming && resting && !look) {
      yaw += this.brushing ? 0.62 : 0.08
      pitch -= this.brushing ? 0.31 : 0.12
    }
    if (m === 'an') { pitch = 0.32 + Math.sin(f * 15) * 0.06; yaw = 0 }
    if (look && resting && !t && !lie) roll += clamp(yaw * -0.32, -0.19, 0.19)
    if (this.turned) { pitch -= 0.2; roll += 0.16 }
    move('yaw', yaw, 0.11); move('pitch', pitch, 0.13); move('roll', roll, 0.15)
    // Khép mắt theo mức hưởng ứng; mở chậm hơn khép.
    const blink = (f + 1.3 + 0.26*Math.sin(f*0.74)) % 3.7 < 0.14 ? 1 : 0, lid = Math.max(blink, lie && !this.grooming && !t && !look ? 0.93 : 0, z === 'cam' ? s * 0.8 : z === 'lung' ? s * 0.6 : s * 0.95) * (1 - hurry)
    move('lid', lid, blink ? 0.03 : lid > p.lid ? 0.14 : 0.32)
    const twitch = this.flick * Math.sin(this.flick * 26) * 0.5, fold = z === 'tran' ? 0.5 * s : 0.2 * s
    move('earL', (z === 'ma-trai' ? 0.55 * s : fold) + (t?.p[0] ?? 1) * 0 + ((t?.p[0] ?? 1) >= 0 ? twitch : twitch * 0.4) + (low ? -0.2 : 0) + hurry * 0.7, 0.05)
    move('earR', (z === 'ma-phai' ? 0.55 * s : fold) + ((t?.p[0] ?? -1) < 0 ? twitch : twitch * 0.4) + (low ? -0.2 : 0) + hurry * 0.7, 0.05)
    const back = z === 'lung' && t ? 0.35 + 0.65 * s : z === 'lung' ? s * 0.6 : 0
    move('arch', back, 0.14); if (t?.zone === 'lung') move('archAt', t.s, 0.09)
    move('wag', low ? 0.95 : z === 'lung' && s > 0.1 ? 0.8 : hurry > 0.3 ? 1 : lie ? 0.12 : 0.34, 0.3); move('curl', z === 'lung' ? 0.4 + 0.6 * s : lie ? 0.9 : low ? 0.05 : 0.45, 0.3)
    move('paw', m === 'vo' || this.wavePaw > 0 ? 1 : m === 'rinh' && this.charge > 0.2 && this.feather && this.feather[1] > 0.9 ? 0.4 : 0, 0.07)
    move('chew', m === 'an' || this.talk > 0 ? 1 : 0, 0.08)
    move('lean', z === 'ma-trai' ? s : z === 'ma-phai' ? -s : 0, 0.2)
  }
  /** Còn gì đang chuyển động không, để vòng vẽ biết lúc nào được nghỉ. */
  get quiet() { return !this.grooming && !this.turned && !this.touch && this.stroke < 0.01 && this.talk <= 0 && this.wavePaw <= 0 && this.spin <= 0 && (this.mode === 'nam' || this.mode === 'ngoi') && !this.prey() && !this.treat }
}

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
