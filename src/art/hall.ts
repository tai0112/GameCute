import * as T from 'three'
import { ROOMS, SHELVES, WALLS } from '../data/shelves'
import type { World as Ground } from '../engine/cat'
import type { V3 } from '../engine/orbit'
import { BAY, CHEST, CREST, SHELF, TIER, type Frame } from '../engine/plan'
import type { Geo } from './models'
import { bake, mat, type Put } from './rig'
import { Soft, type Kit, type Pile } from './three'

export const ACCENT = ['#ffe3e4', '#eee4ff', '#ffecd6', '#ffdbe7', '#d9f3ee', '#ffd9e4', '#dfecfb', '#ffeccb', '#e6e0ff', '#eadcf6', '#ffe6ee']
const CREAM = '#fff0de', GOLD = '#f2b957', ROSE = '#ff8cae', LINING = '#fff6ec', WOOD = '#e2b48c'
const light = (hex: string, k: number) => '#' + new T.Color(hex).lerp(new T.Color('#ffffff'), k).getHexString()

/** Vỏ tủ đủ sáu mặt: lưng có ván và khung, hông có ô gỗ, đáy có chân. */
export function drawFrame(put: Put, f: Frame, chest: number) {
  const { bays, rows, width, top, plan } = f, s = plan.style ? SHELVES[plan.style] : null, body = s ? light(s.frame, 0.35) : CREAM, back = s?.back ?? LINING, trim = s ? s.frame : '#ffdfe5', soft = s ? light(s.lip, 0.45) : '#ffeff0', mid = (top - SHELF) / 2
  put('slab', body, 0, mid, -0.64, width, top + SHELF, 0.2); put('slab', back, 0, mid, -0.51, width - 0.3, top, 0.08, 'matte')
  for (let b = 0; b <= bays; b++) {
    const x = (b - bays / 2) * BAY, edge = b === 0 || b === bays, w = edge ? 0.3 : 0.18
    put('slab', body, x, mid, -0.04, w, top + 0.1, 1.2); put('tube', body, x, mid, 0.52, edge ? 0.34 : 0.22, top + 0.3, 0.3); put('box', GOLD, x, mid, 0.67, 0.05, top - 0.1, 0.03, 'metal')
    if (edge) { const q = b ? 1 : -1; for (let r = 0; r < rows; r++) { put('box', soft, x + q * 0.15, r * TIER + TIER / 2 - 0.1, -0.04, 0.05, TIER - 0.36, 0.86); put('heart', trim, x + q * 0.19, r * TIER + TIER / 2 - 0.1, -0.04, 0.36, 0.36, 0.06, 'gloss', 0, Math.PI / 2) } }
  }
  for (let b = 0; b < bays; b++) {
    const x = f.bayX(b), open = plan.lines[b].length
    // Lưng tủ: hai tấm ván mỗi tầng, nẹp vàng, một trái tim ở giữa.
    for (let r = 0; r < rows; r++) { for (const q of [-1, 1]) put('box', soft, x + q * 1.52, r * TIER + TIER / 2 - 0.08, -0.75, 2.8, TIER - 0.26, 0.06); put('heart', trim, x, r * TIER + TIER / 2 - 0.08, -0.79, 0.42, 0.42, 0.08) }
    put('box', GOLD, x, top - 0.02, -0.76, BAY - 0.3, 0.05, 0.05, 'metal')
    for (let t = 0; t < rows; t++) {
      const y = f.floor(t)
      put('slab', body, x, y - SHELF / 2, 0.04, BAY - 0.12, SHELF, 1.3); put('box', GOLD, x, y - SHELF / 2, 0.7, BAY - 0.2, 0.045, 0.03, 'metal')
      // Tầng không dùng thành ngăn kín có tay nắm, không để ô trống gây nhầm.
      if (t >= open) for (const q of [-1, 1]) { put('box', '#fff0ea', x + q * 1.5, y + 0.78, 0.42, 2.86, 1.42, 0.12); put('box', '#ffe0e6', x + q * 1.5, y + 0.78, 0.49, 2.4, 1, 0.04); put('heart', GOLD, x + q * 0.28, y + 0.78, 0.56, 0.2, 0.2, 0.12, 'metal') }
    }
    for (const l of b === 0 ? (plan.labels ?? []) : []) if (l.from > 0) put('slab', body, x + (l.from / l.of - 0.5) * 6, f.floor(l.tier) + (TIER - SHELF) / 2, 0.02, 0.09, TIER - SHELF, 1.2)
    for (let k = 0; k < chest; k++) {
      const y = -SHELF - CHEST * (k + 0.5), n = k % 2 ? 2 : 3, w = (BAY - 0.24) / n
      put('slab', k % 2 && !s ? '#ffe9d4' : body, x, y, -0.02, BAY - 0.04, CHEST + 0.02, 1.36)
      for (let i = 0; i < n; i++) { const at = x + (i - (n - 1) / 2) * w; put('box', trim, at, y + 0.02, 0.68, w - 0.14, CHEST - 0.34, 0.08); put('box', soft, at, y + 0.02, 0.72, w - 0.42, CHEST - 0.62, 0.05); put(k % 2 ? 'heart' : 'ball', GOLD, at, y + 0.02, 0.8, 0.22, 0.22, 0.16, 'metal') }
      put('box', soft, x, y, -0.71, BAY - 0.5, CHEST - 0.3, 0.05); put('box', GOLD, x, y + CHEST / 2 - 0.06, 0.68, BAY - 0.1, 0.05, 0.05, 'metal')
    }
    const base = -SHELF - CHEST * chest
    for (const q of [-1, 1]) for (const z of [-0.5, 0.46]) put('ball', GOLD, x + q * (BAY / 2 - 0.3), base - 0.1, z, 0.34, 0.24, 0.34, 'metal')
    put('box', body, x, top + 0.2, -0.05, BAY + 0.02, 0.24, 1.3); put('box', GOLD, x, top + 0.3, 0.6, BAY - 0.04, 0.05, 0.05, 'metal')
    // Mái và vật trang trí trên nóc theo kiểu kệ, làm cả hai mặt.
    for (let i = 0; i < 9; i++) for (const z of [0.4, -0.5]) put('ball', i % 2 ? (s ? s.frame : '#ffe3ea') : body, x + (i - 4) * 0.7, top + 0.02, z, 0.78, z > 0 ? 0.5 : 0.42, z > 0 ? 0.72 : 0.5)
    const style = plan.style ?? 'keo'
    if (style === 'may') { for (const [dx, r] of [[-1.5, 0.8], [-0.7, 1.2], [0.2, 1.45], [1.1, 1.05], [1.7, 0.7]]) put('ball', '#e8e0ff', x + dx, top + 0.34 + r * 0.22, 0, r, r * 0.8, 0.8); put('star', '#ffcb4d', x, top + 0.75, 0.5, 0.5, 0.5, 0.16, 'metal'); put('star', '#ffcb4d', x, top + 0.75, -0.5, 0.5, 0.5, 0.16, 'metal') }
    else if (style === 'laudai') { for (const q of [-1, 1]) { put('tube', body, x + q * 2.5, top + 0.75, 0, 0.8, 1, 0.8); put('cone', s!.frame, x + q * 2.5, top + 1.5, 0, 1.1, 0.8, 1.1); put('ball', GOLD, x + q * 2.5, top + 1.95, 0, 0.2, 0.2, 0.2, 'metal') } for (let i = -2; i <= 2; i++) put('box', body, x + i * 0.7, top + 0.5, 0, 0.42, 0.5, 0.7); put('heart', ROSE, x, top + 0.75, 0.42, 0.5, 0.5, 0.16) }
    else if (style === 'banh') { for (let i = 0; i < 8; i++) put('pill', i % 2 ? '#fff8ec' : '#ffabc4', x + (i - 3.5) * 0.74, top + 0.42, 0.25, 0.74, 0.62, 1.1, 'gloss', 0.5); put('ball', '#fff0d6', x, top + 0.95, 0, 1.2, 0.8, 0.9); put('ball', '#f0405f', x, top + 1.42, 0, 0.36, 0.36, 0.36) }
    else for (const z of [0.55, -0.55]) { for (const q of [-1, 1]) { put('heart', ROSE, x + q * 0.44, top + 0.62, z, 0.8, 0.78, 0.34, 'gloss', 0, 0, q * 1.45); put('heart', '#ff7ba2', x + q * 0.24, top + 0.24, z - Math.sign(z) * 0.05, 0.3, 0.62, 0.2, 'gloss', 0, 0, q * 0.5) } put('ball', '#ffc1d2', x, top + 0.6, z + Math.sign(z) * 0.17, 0.36, 0.36, 0.32) }
  }
}
/** Đèn hắt và miếng lót ren: mọi vị trí như nhau, không gợi ý gì. */
export function drawLining(scene: T.Object3D, f: Frame) {
  const d = new Soft(scene, f.bays * f.rows + f.slots.length + 2, 0)
  d.begin()
  f.plan.lines.forEach((l, b) => l.forEach((_, t) => d.add('light', mat(f.bayX(b), f.floor(t) + TIER - SHELF - 0.62, -0.46, BAY - 0.3, 1.24, 1), '#ffe2a8', 0.75)))
  for (const s of f.slots) d.add('ring', mat(s.x, s.y + 0.012, 0.02, Math.min(1, s.w) * 0.86, 0.72, 1, -Math.PI / 2), '#e3a9b8', 0.32)
  d.end()
  return d
}

export interface Solid { name: string; lo: V3; hi: V3 }
export interface Hall {
  walls: { g: T.Group; nx: number; nz: number; k: number }[]; rest: T.Group; solids: Solid[]; ground: Ground
  box: { x0: number; x1: number; z0: number; z1: number }; doll: { x: number; z: number; yaw: number }; tags: Record<string, V3>; dispose: () => void
}
/** Phòng búp bê không mái. Bốn bức tường riêng nhau để bức nào chắn mắt thì hạ xuống. */
export function buildHall(kit: Kit, scene: T.Object3D, f: Frame, bottom: number, home: boolean): Hall {
  const hw = f.width / 2, x0 = -(hw + 3.7), x1 = hw + 2.7, z0 = -0.9, z1 = 8.4, high = Math.max(8.4, f.top - bottom + CREST + 0.7), mx = (x0 + x1) / 2, mz = (z0 + z1) / 2, y = bottom
  const room = ROOMS[f.plan.room ?? 'dau'], wall = f.plan.accent !== undefined ? { bg: ACCENT[f.plan.accent % ACCENT.length], dot: '#ffffff' } : f.plan.wall ? WALLS[f.plan.wall] : { bg: room.wall, dot: room.dot }, geo: Geo = f.plan.wall === 'dau' ? 'heart' : f.plan.wall === 'tim' ? 'star' : 'ball'
  const piles: Pile[] = [], rest = new T.Group(); scene.add(rest)
  const walls = [[0, -1, x1 - x0, mx, z0], [0, 1, x1 - x0, mx, z1], [-1, 0, z1 - z0, x0, mz], [1, 0, z1 - z0, x1, mz]].map(([nx, nz, len, cx, cz], side) => {
    const g = new T.Group(); g.position.set(cx, y, cz); g.rotation.y = nx ? (nx > 0 ? -Math.PI / 2 : Math.PI / 2) : nz > 0 ? Math.PI : 0; scene.add(g)
    piles.push(bake(kit, g, (put) => {
      put('slab', wall.bg, 0, high / 2, -0.14, len + 0.28, high, 0.26, 'matte'); put('box', '#fffaf4', 0, 0.28, 0.04, len, 0.56, 0.12); put('box', '#fffaf4', 0, high + 0.06, -0.14, len + 0.4, 0.16, 0.4); put('box', '#fffaf4', 0, 2.1, 0.03, len, 0.1, 0.08)
      const n = Math.floor(len / 1.5)
      if (geo === 'ball' && f.plan.accent !== undefined) for (let i = 0; i <= n; i++) put('box', wall.dot, (i - n / 2) * 1.5, high / 2 + 1, 0.0, 0.42, high - 2.2, 0.03, 'matte')
      else for (let i = 0; i <= n; i++) for (let k = 0; k < 4; k++) put(geo, wall.dot, (i - n / 2 + (k % 2) * 0.5) * 1.5 - 0.2, 2.9 + k * 1.45, 0, 0.3, 0.3, 0.05, 'matte')
      if (side === 3) {
        // Cửa sổ và nắng.
        put('box', '#fffdf6', 0.6, 4.9, 0.05, 3.3, 3.7, 0.16); put('box', '#cfeaff', 0.6, 4.9, 0.1, 2.9, 3.3, 0.12, 'glass'); put('box', '#fffdf6', 0.6, 4.9, 0.16, 0.14, 3.3, 0.1); put('box', '#fffdf6', 0.6, 4.9, 0.16, 2.9, 0.14, 0.1); for (const [dx, r] of [[-0.5, 0.7], [0, 0.95], [0.5, 0.65]]) put('ball', '#ffffff', 1.1 + dx, 5.6, 0.15, r, r * 0.6, 0.12)
        for (const q of [-1, 1]) for (let i = 0; i < 3; i++) put('pill', i % 2 ? '#ffc6d6' : '#ffabc4', 0.6 + q * (1.75 + i * 0.22), 4.7, 0.2, 0.34, 4.2, 0.26); put('tube', GOLD, 0.6, 6.95, 0.24, 0.12, 5, 0.12, 'metal', 0, 0, Math.PI / 2)
      }
      if (side === 1) for (const [dx, c] of [[-2.4, '#c9b9ff'], [0, '#ffabc4'], [2.4, '#a8e5d3']] as const) { put('box', GOLD, dx, 5, 0.06, 1.7, 2, 0.12, 'metal'); put('box', '#fffdf8', dx, 5, 0.12, 1.45, 1.75, 0.06); put('heart', c, dx, 4.95, 0.17, 0.8, 0.8, 0.12) }
      if (side === 2) for (const [dx, c] of [[-2.8, '#ffcf7a'], [2.9, '#ff9dbb']] as const) { put('torus', GOLD, dx, 5.2, 0.1, 1.5, 0.9, 1.5, 'metal', Math.PI / 2); put('star', c, dx, 5.2, 0.12, 0.9, 0.9, 0.14) }
    }))
    return { g, nx, nz, k: 1 }
  })
  const solids: Solid[] = [], tags: Record<string, V3> = {}, L = -hw, R = hw
  const block = (name: string, x: number, z: number, w: number, h: number, d: number) => solids.push({ name, lo: [x - w / 2, y, z - d / 2], hi: [x + w / 2, y + h, z + d / 2] })
  const doll = { x: L - 1.55, z: 3.3, yaw: -0.95 }
  piles.push(bake(kit, rest, (put) => {
    const n = Math.ceil((x1 - x0) / 1.05), w = (x1 - x0) / n
    for (let i = 0; i < n; i++) put('box', i % 2 ? '#f7cfae' : '#fcdcbf', x0 + (i + 0.5) * w, y - 0.12, mz, w, 0.24, z1 - z0 + 0.3, 'matte')
    put('box', '#fff6ea', mx, y - 0.5, mz, x1 - x0 + 0.9, 0.56, z1 - z0 + 0.9); put('box', '#ffc6d6', mx, y - 0.85, mz, x1 - x0 + 0.5, 0.2, z1 - z0 + 0.5)
    const rx = Math.min(1, hw - 3) * 0.3, rug = room.rug
    put('tube', rug, rx, y + 0.03, 4.3, 5.4, 0.07, 3.9, 'matte'); put('torus', '#fff8ef', rx, y + 0.06, 4.3, 5, 0.3, 3.5, 'matte'); put('heart', '#fff8ef', rx, y + 0.07, 4.3, 1.5, 1.4, 0.05, 'matte', -Math.PI / 2)
    // Gương đứng bên trái, mặt gương nhìn vào phòng.
    const gx = x0 + 0.55, gz = 3.3
    put('box', GOLD, gx, y + 0.12, gz, 0.9, 0.2, 1.7, 'metal'); put('tube', GOLD, gx, y + 2.9, gz, 2.5, 0.24, 4.9, 'metal', 0, 0, Math.PI / 2); put('tube', '#cfe6f5', gx + 0.1, y + 2.9, gz, 2.2, 0.14, 4.5, 'glass', 0, 0, Math.PI / 2); put('tube', '#fff0de', gx - 0.12, y + 2.9, gz, 2.2, 0.12, 4.5, 'gloss', 0, 0, Math.PI / 2)
    put('box', '#ffffff', gx + 0.19, y + 3.4, gz + 0.5, 0.02, 1.5, 0.16, 'glass', 0.5); for (const q of [-1, 1]) put('heart', ROSE, gx + 0.12, y + 5.45, gz + q * 0.36, 0.7, 0.66, 0.3, 'gloss', 0, Math.PI / 2, q * 1.45); put('ball', '#ffd0dd', gx + 0.2, y + 5.42, gz, 0.32, 0.32, 0.32)
    // Tủ quần áo cạnh tủ mỹ phẩm.
    const wx = L - 1.85, wz = 0
    put('box', '#d9ccff', wx, y + 2.75, wz, 2.7, 5.3, 1.5); put('box', '#efe8ff', wx, y + 2.75, wz - 0.74, 2.3, 4.8, 0.08); put('box', '#b9a5f2', wx, y + 5.5, wz, 2.95, 0.24, 1.7); for (const q of [-1, 1]) { put('box', '#efe8ff', wx + q * 0.65, y + 2.95, wz + 0.75, 1.2, 4.4, 0.1); put('box', '#d9ccff', wx + q * 0.65, y + 2.95, wz + 0.81, 0.86, 3.9, 0.05); put('ball', GOLD, wx + q * 0.16, y + 2.8, wz + 0.88, 0.18, 0.3, 0.18, 'metal'); put('heart', '#fff', wx + q * 0.65, y + 4.1, wz + 0.86, 0.44, 0.44, 0.08); put('ball', GOLD, wx + q * 1.1, y + 0.06, wz + 0.5, 0.3, 0.3, 0.3, 'metal') }
    for (const [dx, c] of [[-0.8, '#ffabc4'], [0.1, '#fff0d6'], [0.9, '#a8e5d3']] as const) { put('tube', c, wx + dx, y + 5.95, wz, 0.72, 0.62, 0.72); put('torus', '#fff', wx + dx, y + 6.2, wz, 0.76, 0.6, 0.76) }
    // Ghế bành của Mochi.
    const cx = L - 1.5, cz = 6.7
    put('box', '#ffabc4', cx, y + 0.32, cz, 2.3, 0.5, 2); put('ball', '#ffc9d9', cx, y + 0.56, cz + 0.05, 2, 0.36, 1.8); put('box', '#ff9dbb', cx, y + 1.0, cz + 0.98, 2.4, 1.7, 0.42); for (let i = -1; i <= 1; i++) put('ball', '#ffabc4', cx + i * 0.72, y + 1.86, cz + 0.98, 0.86, 0.6, 0.5); for (const q of [-1, 1]) { put('pill', '#ff9dbb', cx + q * 1.16, y + 0.78, cz + 0.1, 0.42, 1.9, 0.46, 'gloss', Math.PI / 2); put('ball', GOLD, cx + q * 0.9, y + 0.06, cz - 0.8, 0.22, 0.22, 0.22, 'metal'); put('ball', GOLD, cx + q * 0.9, y + 0.06, cz + 0.9, 0.22, 0.22, 0.22, 'metal') }
    // Ổ mèo dưới cửa sổ, bàn album và giỏ đồ chơi.
    const bx = R + 1.35, bz = 1.25
    put('tube', '#fff3e0', bx, y + 0.06, bz, 2.1, 0.12, 1.9, 'matte'); put('torus', '#c9b9ff', bx, y + 0.2, bz, 2.3, 4.4, 2.1); for (const q of [-1, 1]) put('cone', '#c9b9ff', bx + q * 0.55, y + 0.62, bz - 0.86, 0.44, 0.5, 0.3)
    const tx = R + 1.4, tz = 4.7
    put('tube', '#fff8ef', tx, y + 1.45, tz, 2.1, 0.18, 2.1); put('torus', GOLD, tx, y + 1.44, tz, 2.16, 1, 2.16, 'metal'); put('tube', WOOD, tx, y + 0.75, tz, 0.34, 1.4, 0.34); put('tube', WOOD, tx, y + 0.08, tz, 1.3, 0.14, 1.3)
    put('box', '#ff8cae', tx - 0.1, y + 1.62, tz + 0.1, 1.15, 0.16, 0.86, 'gloss', 0, 0.35); put('box', '#fffdf8', tx - 0.08, y + 1.62, tz + 0.12, 1.1, 0.1, 0.84, 'matte', 0, 0.35); put('heart', '#fff', tx - 0.1, y + 1.71, tz + 0.1, 0.4, 0.4, 0.05, 'gloss', -Math.PI / 2, 0.35); put('tube', '#a8e5d3', tx + 0.6, y + 1.8, tz - 0.5, 0.4, 0.5, 0.4); for (let i = 0; i < 5; i++) put('ball', i % 2 ? '#ffc6d6' : '#fff', tx + 0.6 + Math.sin(i * 1.26) * 0.2, y + 2.16, tz - 0.5 + Math.cos(i * 1.26) * 0.2, 0.28, 0.28, 0.28)
    const ox = R + 1.6, oz = 7.2
    put('cone', '#e8c08e', ox, y + 0.42, oz, 1.4, 0.84, 1.4, 'matte', Math.PI); put('torus', '#c99b66', ox, y + 0.82, oz, 1.42, 1.2, 1.42, 'matte'); put('ball', '#a8e5d3', ox - 0.25, y + 0.95, oz, 0.5, 0.5, 0.5); put('ball', '#ffcf7a', ox + 0.25, y + 0.98, oz + 0.15, 0.44, 0.44, 0.44); put('star', '#ff9dbb', ox, y + 1.05, oz - 0.28, 0.5, 0.5, 0.2)
  }))
  block('guong', x0 + 0.55, 3.3, 0.9, 5.7, 2.6); block('tu-ao', L - 1.85, 0, 2.8, 6.2, 1.7); block('ghe', L - 1.5, 6.7, 2.7, 2.1, 2.4); block('album', R + 1.4, 4.7, 2.2, 2.4, 2.2); block('gio', R + 1.6, 7.2, 1.5, 1.2, 1.5)
  Object.assign(tags, { guong: [x0 + 0.9, y + 5.9, 3.3], 'tu-ao': [L - 1.85, y + 4.4, 0.95], album: [R + 1.4, y + 2.6, 4.7], tu: [0, y + 1.1, 0.9], ghe: [L - 1.5, y + 2.4, 6.7] })
  const glow = new Soft(rest, 12, 0); glow.begin()
  // Nắng qua cửa sổ thành một vệt ấm trên sàn, cũng là chỗ Mochi thích nằm.
  glow.add('panel', mat(R + 0.4, y + 0.05, 3.1, 2.6, 2.2, 1, -Math.PI / 2, 0, 0), '#ffe08a', 0.5)
  for (const s of solids) glow.add('blob', mat((s.lo[0] + s.hi[0]) / 2, y + 0.02, (s.lo[2] + s.hi[2]) / 2, (s.hi[0] - s.lo[0]) * 1.5, (s.hi[2] - s.lo[2]) * 1.5, 1, -Math.PI / 2), '#8a5a4e', 0.34)
  glow.add('blob', mat(0, y + 0.02, 0.1, f.width * 1.12, 3.2, 1, -Math.PI / 2), '#8a5a4e', 0.34); glow.end()
  const ground: Ground = {
    spots: { ghe: { x: L - 1.5, z: 6.6, y: y + 0.7, lie: true }, o: { x: R + 1.35, z: 1.3, y: y + 0.1, lie: true }, tham: { x: 0.9, z: 4.6, y: y + 0.06, lie: false }, nang: { x: R + 0.1, z: 3.1, y: y + 0.03, lie: true } }, hub: { x: 0, z: 4.6 },
    bounds: { x0: x0 + 0.9, x1: x1 - 0.7, z0: 1.7, z1: z1 - 0.8 }, posts: [{ x: doll.x, z: doll.z, r: home ? 1.15 : 0.2 }, { x: R + 1.4, z: 4.7, r: 1.35 }, { x: L - 1.5, z: 7, r: 1.25 }, { x: R + 1.6, z: 7.2, r: 1.1 }],
  }
  return { walls, rest, solids, ground, box: { x0, x1, z0, z1 }, doll, tags, dispose() { piles.forEach((p) => p.dispose()); glow.dispose(); for (const w of walls) scene.remove(w.g); scene.remove(rest) } }
}

export const SKY = { dau: { sky: '#ffe4ec', deco: '#ffb3c8', ground: '#bfe8c8' }, tim: { sky: '#ece6ff', deco: '#ffffff', ground: '#d5caff' }, baoha: { sky: '#e0f6ee', deco: '#ffffff', ground: '#ffe3c2' }, dem: { sky: '#6e62a8', deco: '#ffe9a8', ground: '#8e80c9' } } as const
/** Bệ chụp ảnh tròn, trang trí đủ một vòng để xoay hướng nào cũng có cảnh. */
export function buildSet(kit: Kit, scene: T.Object3D, kind: keyof typeof SKY, at: { x: number; y: number; z: number }) {
  const s = SKY[kind], g = new T.Group(); g.position.set(at.x, at.y, at.z); scene.add(g)
  const pile = bake(kit, g, (put) => {
    put('tube', s.ground, 0, -0.16, 0, 9, 0.3, 9, 'matte'); put('tube', '#fffaf4', 0, -0.02, 0, 3.4, 0.1, 3.4); put('torus', GOLD, 0, 0.02, 0, 3.4, 0.8, 3.4, 'metal')
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2 + 0.2, r = 4, x = Math.sin(a) * r, z = Math.cos(a) * r, h = 1 + ((i * 7) % 5) * 1.05, k = 0.8 + (i % 3) * 0.25
      if (kind === 'dau') { put('heart', s.deco, x, h + 0.6, z, k * 0.8, k * 0.8, 0.24, 'gloss', 0, a); put('ball', '#8fd0a0', x, 0.2, z, 1.2, 0.9, 1.2, 'matte'); put('bead', '#f0405f', x * 0.94, 0.5, z * 0.94, 0.2, 0.22, 0.2) }
      else if (kind === 'dem') { put('star', s.deco, x, h + 0.8, z, k * 0.62, k * 0.62, 0.16, 'metal', 0, a); put('ball', '#7a6cb6', x, 0.1, z, 1.7, 0.7, 1.3, 'matte') }
      else { for (const [d, q] of [[-0.45, 0.7], [0, 1], [0.5, 0.65]]) put('ball', s.deco, x + Math.cos(a) * d * k, h + 0.7, z - Math.sin(a) * d * k, q * k, q * k * 0.72, q * k * 0.7); put('tube', kind === 'tim' ? '#c9b9ff' : '#a8e5d3', x, 0.3, z, 0.24, 0.6, 0.24); put('ball', kind === 'tim' ? '#b9a5f2' : '#ffc9a0', x, 0.75, z, 0.5, 0.5, 0.5) }
    }
  })
  return { sky: s.sky, dispose() { pile.dispose(); scene.remove(g) } }
}
