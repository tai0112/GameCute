import * as T from 'three'
import { drawFeast } from './feast'
import { ROOMS, WALLS } from '../data/shelves'
import type { World as Ground } from '../engine/cat'
import type { V3 } from '../engine/orbit'
import { BAY, CREST, Frame, SHELF, TIER } from '../engine/plan'
import type { Geo } from './models'
import { ACCENT, SKY } from './frame'
import { STYLES, styleOf } from './looks'
import { bake as bakeOn, mat, Rig, type Caps, type Put } from './rig'
import { Pile, Soft, type Kit } from './three'


const GOLD = '#f2b957', ROSE = '#ff8cae', WOOD = '#e2b48c'
/** Đèn hắt và miếng lót ren: mọi vị trí như nhau, không gợi ý gì. */
export function drawLining(scene: T.Object3D, f: Frame) {
  const d = new Soft(scene, f.bays * f.rows + f.slots.length + 2, 0)
  d.begin()
  f.plan.lines.forEach((l, b) => l.forEach((_, t) => d.add('light', mat(f.bayX(b), f.floor(t) + TIER - SHELF - 0.62, -0.46, BAY - 0.3, 1.24, 1), f.plan.look ? STYLES[f.plan.look].lamp : '#ffe2a8', 0.75)))
  if (!f.plan.loose) for (const s of f.slots) d.add('ring', mat(s.x, s.y + 0.012, 0.02, Math.min(1, s.w) * 0.86, 0.72, 1, -Math.PI / 2), '#e3a9b8', 0.32)
  d.end()
  return d
}

/** Cánh cửa của từng khoang, chỉ hiện trong nửa giây lúc mở màn. */
export function drawDoors(kit: Kit, parent: T.Object3D, f: Frame) {
  const look = styleOf(f.plan)
  if (!look) return null
  const root = new T.Group(), leaves: { g: T.Group; q: number }[] = []; parent.add(root)
  const piles = f.plan.lines.flatMap((l, b) => {
    const h = l.length * TIER, y0 = f.top - h, kind = look.open, w = BAY - 0.3
    return (kind === 'canh' || kind === 'rem' ? [-1, 1] : [0]).map((q) => {
      const g = new T.Group(), half = q ? w / 2 : w; leaves.push({ g, q }); root.add(g)
      // Gốc của cánh là bản lề: mép ngoài, mép trên hoặc mép dưới.
      g.position.set(f.bayX(b) + q * (w / 2), kind === 'keo' ? y0 : f.top, 0.78)
      const cx = -q * half / 2, cy = (kind === 'keo' ? 1 : -1) * h / 2
      return bakeOn(kit, g, (put) => {
        put('slab', look.body, cx, cy, 0, half, h, 0.12)
        if (kind === 'cuon' || kind === 'rem') for (let i = 0; i < 6; i++) { if (kind === 'rem') put('pill', i % 2 ? look.trim : look.soft, cx + (i - 2.5) * (half / 6), cy, 0.08, half / 6, h, 0.2, 'matte'); else put('box', i % 2 ? look.trim : look.soft, cx, cy + (i - 2.5) * (h / 6), 0.08, half - 0.1, h / 6 - 0.05, 0.08) }
        else { put('box', look.soft, cx, cy, 0.08, half - 0.5, h - 0.5, 0.06); put('heart', look.trim, cx, cy, 0.14, 0.9, 0.9, 0.12); put('ball', look.metal, q ? -q * (half - 0.25) : 0, cy + (q ? 0 : h * 0.3), 0.16, 0.26, 0.26, 0.2, 'metal') }
      })
    })
  })
  return {
    /** k từ 0 (đóng) tới 1 (mở hẳn, biến mất). */
    set(k: number) {
      root.visible = k < 1
      for (const { g, q } of leaves) {
        const e = 1 - (1 - k) ** 3, left = Math.max(0.001, 1 - e)
        if (look.open === 'canh') { g.rotation.y = q * e * 1.9; g.scale.setScalar(k > 0.7 ? Math.max(0.001, (1 - k) / 0.3) : 1) }
        else if (look.open === 'rem') g.scale.x = left
        else if (look.open === 'nap') { g.rotation.x = -e * 1.5; g.scale.y = left }
        else g.scale.y = left
      }
    },
    dispose() { for (const p of piles) p.dispose(); parent.remove(root) },
  }
}

export interface Prop { name: string; joint: T.Group; k: number; lo: V3; hi: V3 }
export interface Hall {
  walls: { joint: T.Group; nx: number; nz: number; k: number }[]; props: Prop[]; ground: Ground
  box: { x0: number; x1: number; z0: number; z1: number }; doll: { x: number; z: number; yaw: number }; tags: Record<string, V3>
  /** Các vị trí sinh hoạt cho Mây trong nhà 3 gian. */
  spots: {
    dung: { x: number; z: number; yaw: number; y?: number }
    ghe: { x: number; z: number; yaw: number; y?: number }
    giuong: { x: number; z: number; yaw: number; y?: number }
    ban: { x: number; z: number; yaw: number; y?: number }
    tham: { x: number; z: number; yaw: number; y?: number }
    tam: { x: number; z: number; yaw: number; y?: number }
    rua: { x: number; z: number; yaw: number; y?: number }
    vesinh: { x: number; z: number; yaw: number; y?: number }
  }
  /** Tâm camera cho từng gian để lướt nhanh giữa Phòng tắm, Phòng khách và Phòng ngủ. */
  zones: { tam: { x: number; z: number }; khach: { x: number; z: number }; ngu: { x: number; z: number } }
  /** Ghi lại khối sau khi tường hoặc đồ đạc đổi độ cao. */
  draw: () => void; hide: (v: boolean) => void; dispose: () => void
}
/** Ngôi nhà búp bê 3 gian không mái: Phòng tắm & vệ sinh (trái), Phòng khách (giữa), Phòng ngủ (phải). */
export function buildHall(kit: Kit, scene: T.Object3D, f: Frame, bottom: number): Hall {
  const hw = f.width / 2, x0 = -(hw + 10.6), x1 = hw + 9.6, z0 = -1.2, z1 = 10.6, high = Math.max(9.2, f.top - bottom + CREST + 1.0), mx = (x0 + x1) / 2, mz = (z0 + z1) / 2, y = bottom
  const room = ROOMS[f.plan.room ?? 'dau'], wall = f.plan.accent !== undefined ? { bg: ACCENT[f.plan.accent % ACCENT.length], dot: '#ffffff' } : f.plan.wall ? WALLS[f.plan.wall] : { bg: room.wall, dot: room.dot }, geo: Geo = f.plan.look ? STYLES[f.plan.look].wall : f.plan.wall === 'dau' ? 'heart' : f.plan.wall === 'tim' ? 'star' : 'ball'
  const rig = new Rig(), group = new T.Group(); group.position.y = y; scene.add(group); group.updateMatrixWorld(); group.add(rig.root)
  const on = (j: T.Object3D): Put => (g, c, x, yy, z, w, h, d, fin = 'gloss', rx = 0, ry = 0, rz = 0) => rig.add(j, g, c, x, yy, z, w, h, d, fin, rx, ry, rz)
  const L = -hw, R = hw
  const walls = [[0, -1, x1 - x0, mx, z0], [0, 1, x1 - x0, mx, z1], [-1, 0, z1 - z0, x0, mz], [1, 0, z1 - z0, x1, mz]].map(([nx, nz, len, cx, cz], side) => {
    const g = rig.joint(rig.root, cx, 0, cz), put = on(g); g.rotation.y = nx ? (nx > 0 ? -Math.PI / 2 : Math.PI / 2) : nz > 0 ? Math.PI : 0
    put('slab', wall.bg, 0, high / 2, -0.14, len + 0.28, high, 0.26, 'matte'); put('box', '#fffaf4', 0, 0.28, 0.04, len, 0.56, 0.12); put('box', '#fffaf4', 0, high + 0.06, -0.14, len + 0.4, 0.16, 0.4); put('box', '#fffaf4', 0, 2.1, 0.03, len, 0.1, 0.08)
    const n = Math.floor(len / 1.5)
    if (geo === 'ball' && f.plan.accent !== undefined && f.plan.accent % 2 === 0) for (let i = 0; i <= n; i++) put('box', wall.dot, (i - n / 2) * 1.5, high / 2 + 1, 0.0, 0.42, high - 2.2, 0.03, 'matte')
    else for (let i = 0; i <= n; i++) for (let k = 0; k < 4; k++) put(geo === 'ball' ? 'bead' : geo, wall.dot, (i - n / 2 + (k % 2) * 0.5) * 1.5 - 0.2, 2.9 + k * 1.45, 0, 0.3, 0.3, 0.05, 'matte')
    if (side === 0) {
      // Cửa sổ ngay trên ổ của Mochi.
      const c = R + 2.2 - cx
      put('box', '#fffdf6', c, 4.9, 0.05, 2, 3.1, 0.16); put('box', '#cfeaff', c, 4.9, 0.1, 1.7, 2.8, 0.12, 'glass'); put('box', '#fffdf6', c, 4.9, 0.16, 0.12, 2.8, 0.1); put('box', '#fffdf6', c, 4.9, 0.16, 1.7, 0.12, 0.1); for (const [dx, r] of [[-0.35, 0.5], [0, 0.7], [0.35, 0.45]]) put('ball', '#ffffff', c + 0.1 + dx, 5.5, 0.15, r, r * 0.6, 0.12)
      for (const q of [-1, 1]) for (let i = 0; i < 2; i++) put('pill', i ? '#ffc6d6' : '#ffabc4', c + q * (1 + i * 0.2), 4.75, 0.2, 0.32, 3.6, 0.26); put('tube', GOLD, c, 6.7, 0.24, 0.12, 2.6, 0.12, 'metal', 0, 0, Math.PI / 2)
    } else if (side === 2) { for (const [dx, c] of [[2.9, '#ffcf7a'], [-3, '#ff9dbb']] as const) { put('torus', GOLD, dx, 5.4, 0.1, 1.5, 0.22, 1.5, 'metal', Math.PI / 2); put('star', c, dx, 5.4, 0.12, 0.9, 0.9, 0.14) } }
    else for (const [dx, c] of [[-2.4, '#c9b9ff'], [0, '#ffabc4'], [2.4, '#a8e5d3']] as const) { put('box', GOLD, dx, 5, 0.06, 1.7, 2, 0.12, 'metal'); put('box', '#fffdf8', dx, 5, 0.12, 1.45, 1.75, 0.06); put('heart', c, dx, 4.95, 0.17, 0.8, 0.8, 0.12) }
    return { joint: g, nx, nz, k: 1 }
  })
  const floor = on(rig.root), n = Math.ceil((x1 - x0) / 1.05), w = (x1 - x0) / n
  for (let i = 0; i < n; i++) floor('slab', i % 2 ? '#f7cfae' : '#fcdcbf', x0 + (i + 0.5) * w, -0.12, mz, w, 0.24, z1 - z0 + 0.3, 'matte')
  floor('box', '#fff6ea', mx, -0.5, mz, x1 - x0 + 0.9, 0.56, z1 - z0 + 0.9); floor('box', '#ffc6d6', mx, -0.85, mz, x1 - x0 + 0.5, 0.2, z1 - z0 + 0.5)
  floor('tube', room.rug, 0.2, 0.03, 5.2, 6.8, 0.07, 4.9, 'matte'); floor('torus', '#fff8ef', 0.2, 0.06, 5.2, 6.3, 0.1, 4.4, 'matte'); floor('heart', '#fff8ef', 0.2, 0.07, 5.2, 1.8, 1.7, 0.05, 'matte', -Math.PI / 2)
  const props: Prop[] = [], tags: Record<string, V3> = {}
  /** Món nội thất vẽ quanh gốc của nó trên sàn; hộp bao dùng để chọn và để biết khi nào che tủ. */
  const prop = (name: string, x: number, z: number, yaw: number, bw: number, h: number, bd: number, tag: number, draw: (put: Put) => void) => {
    const joint = rig.joint(rig.root, x, 0, z); joint.rotation.y = yaw; draw(on(joint))
    const c = Math.abs(Math.cos(yaw)), s = Math.abs(Math.sin(yaw)), w = bw * c + bd * s, d = bw * s + bd * c
    props.push({ name, joint, k: 1, lo: [x - w / 2, y, z - d / 2], hi: [x + w / 2, y + h, z + d / 2] }); tags[name] = [x, y + tag, z]
  }
  prop('guong', L - 4.1, 3.8, Math.PI / 2, 2.6, 5.7, 0.9, 5.9, (put) => {
    put('box', GOLD, 0, 0.12, 0, 1.7, 0.2, 0.9, 'metal'); put('tube', GOLD, 0, 2.9, 0, 2.5, 0.24, 4.9, 'metal', Math.PI / 2); put('tube', '#cfe6f5', 0, 2.9, 0.1, 2.2, 0.14, 4.5, 'glass', Math.PI / 2); put('tube', '#fff0de', 0, 2.9, -0.12, 2.2, 0.12, 4.5, 'gloss', Math.PI / 2)
    for (const [x, h] of [[-0.45, 1.6], [-0.15, 0.9]]) put('box', '#ffffff', x, 3.5, 0.175, 0.13, h, 0.02, 'glass', 0, 0, -0.5); for (const q of [-1, 1]) put('heart', ROSE, q * 0.36, 5.45, 0.12, 0.7, 0.66, 0.3, 'gloss', 0, 0, q * 1.45); put('ball', '#ffd0dd', 0, 5.42, 0.22, 0.32, 0.32, 0.32)
  })
  // ── Gian trái: Phòng tắm & Nhà vệ sinh (sàn gạch bạc hà, bồn tắm bong bóng, lavabo, bồn cầu).
  const bathArchX = L - 4.8
  prop('vach-tam', bathArchX, 0.4, 0, 0.7, 7.6, 1.1, 7.8, (put) => {
    put('box', '#fffaf4', 0, 3.6, 0, 0.55, 7.2, 0.9)
    put('box', '#bceee2', 0, 0.35, 0, 0.72, 0.7, 1.05)
    put('box', '#bceee2', 0, 7.1, 0, 0.72, 0.45, 1.05)
    put('star', '#85d6c5', 0, 5.4, 0.48, 0.58, 0.58, 0.12)
  })
  // Nền gạch phòng tắm màu bạc hà dịu mắt.
  floor('box', '#dff6f0', (x0 + bathArchX) / 2, 0.02, mz, bathArchX - x0 - 0.3, 0.05, z1 - z0 - 0.4, 'matte')
  floor('tube', '#fffaf4', (x0 + bathArchX) / 2, 0.05, 5.2, 2.8, 0.05, 2.1, 'matte')
  // Bồn tắm công chúa kèm vòi sen, nước ấm, bọt bong bóng và vịt vàng nhỏ.
  const tub = { x: x0 + 2.35, z: 2.3 }
  prop('bon-tam', tub.x, tub.z, 0, 2.4, 1.7, 4.1, 2.2, (put) => {
    put('box', '#fffdf9', 0, 0.68, 0, 2.25, 1.15, 3.9)
    put('box', '#ffe3ec', 0, 0.68, 0, 2.32, 0.34, 3.96)
    put('box', '#bfe9fb', 0, 1.12, 0, 1.9, 0.22, 3.5, 'glass')
    for (const qx of [-1, 1]) for (const qz of [-1, 1]) put('ball', GOLD, qx * 0.95, 0.12, qz * 1.65, 0.26, 0.26, 0.26, 'metal')
    // Vòi nước vàng & bong bóng xà phòng
    put('tube', GOLD, 0, 1.48, -1.78, 0.16, 0.65, 0.16, 'metal')
    put('tube', GOLD, 0, 1.72, -1.52, 0.14, 0.55, 0.14, 'metal', Math.PI / 2)
    for (const [bx, bz, r] of [[-0.45, -0.8, 0.42], [0.35, -0.4, 0.36], [-0.2, 0.4, 0.48], [0.45, 0.9, 0.38], [-0.35, 1.1, 0.32]]) put('ball', '#ffffff', bx, 1.28, bz, r, r * 0.85, r, 'glass')
    // Vịt cao su vàng trên mép nước
    put('ball', '#ffd954', 0.42, 1.32, -0.95, 0.36, 0.3, 0.42)
    put('ball', '#ffd954', 0.42, 1.54, -0.78, 0.26, 0.25, 0.26)
    put('cone', '#ff8c42', 0.42, 1.5, -0.62, 0.12, 0.16, 0.12, 'gloss', Math.PI / 2)
  })
  // Bồn rửa mặt (lavabo) + gương tròn + cốc bàn chải & chai sữa tắm.
  const sink = { x: x0 + 0.85, z: 6.2 }
  prop('lavabo', sink.x, sink.z, Math.PI / 2, 2.2, 4.3, 1.2, 4.6, (put) => {
    put('box', '#fffaf4', 0, 0.8, 0, 2.0, 1.5, 1.05)
    put('box', '#d6f2ea', 0, 0.8, 0.54, 1.7, 1.15, 0.06)
    put('tube', '#ffffff', 0, 1.62, 0.05, 1.35, 0.28, 0.85)
    put('tube', '#cfeaff', 0, 1.72, 0.05, 1.1, 0.08, 0.65, 'glass')
    put('tube', GOLD, 0, 1.9, -0.32, 0.12, 0.38, 0.12, 'metal')
    // Gương tròn trên tường
    put('tube', GOLD, 0, 3.25, -0.45, 1.7, 0.14, 1.7, 'metal', Math.PI / 2)
    put('tube', '#d8effa', 0, 3.25, -0.38, 1.5, 0.08, 1.5, 'glass', Math.PI / 2)
    // Cốc bàn chải & chai xà phòng hồng
    put('tube', '#ffabc4', -0.68, 1.82, -0.1, 0.26, 0.34, 0.26)
    put('tube', '#a8e5d3', 0.68, 1.86, -0.1, 0.28, 0.42, 0.28)
  })
  // Bồn cầu gốm trắng nắp hồng dễ thương + cuộn giấy.
  const wc = { x: x0 + 2.35, z: 9.1 }
  prop('ve-sinh', wc.x, wc.z, Math.PI, 1.3, 1.8, 1.6, 2.1, (put) => {
    put('tube', '#ffffff', 0, 0.42, 0.12, 0.96, 0.82, 1.1)
    put('torus', '#ffc6d6', 0, 0.86, 0.12, 0.98, 0.14, 1.12)
    put('box', '#ffffff', 0, 1.12, -0.44, 0.96, 1.12, 0.46)
    put('ball', GOLD, 0, 1.72, -0.44, 0.18, 0.12, 0.18, 'metal')
    // Cuộn giấy cạnh bên
    put('tube', '#fffaf4', 0.78, 0.88, -0.3, 0.28, 0.32, 0.28, 'matte', 0, 0, Math.PI / 2)
  })
  prop('tu-ao', L - 2.3, -0.1, 0, 2.8, 6.2, 1.7, 5, (put) => {
    put('box', '#d9ccff', 0, 2.75, 0, 2.7, 5.3, 1.5); put('box', '#efe8ff', 0, 2.75, -0.74, 2.3, 4.8, 0.08); put('box', '#b9a5f2', 0, 5.5, 0, 2.95, 0.24, 1.7); for (const q of [-1, 1]) { put('box', '#efe8ff', q * 0.65, 2.95, 0.75, 1.2, 4.4, 0.1); put('box', '#d9ccff', q * 0.65, 2.95, 0.81, 0.86, 3.9, 0.05); put('ball', GOLD, q * 0.16, 2.8, 0.88, 0.18, 0.3, 0.18, 'metal'); put('heart', '#fff', q * 0.65, 4.1, 0.86, 0.44, 0.44, 0.08); put('ball', GOLD, q * 1.1, 0.06, 0.5, 0.3, 0.3, 0.3, 'metal') }
    for (const [dx, c] of [[-0.8, '#ffabc4'], [0.1, '#fff0d6'], [0.9, '#a8e5d3']] as const) { put('tube', c, dx, 5.95, 0, 0.72, 0.62, 0.72); put('torus', '#fff', dx, 6.2, 0, 0.76, 0.12, 0.76) }
  })
  // Ghế bành quay mặt ra giữa phòng, lưng tựa tường trái.
  const chair = { x: L - 2.5, z: 7.9, yaw: 1.05 }
  prop('ghe', chair.x, chair.z, chair.yaw, 2.7, 2.1, 2.3, 2.6, (put) => {
    put('box', '#ffabc4', 0, 0.32, 0, 2.3, 0.5, 2); put('ball', '#ffc9d9', 0, 0.56, 0.05, 2, 0.36, 1.8); put('box', '#ff9dbb', 0, 1, -0.98, 2.4, 1.7, 0.42); for (let i = -1; i <= 1; i++) put('ball', '#ffabc4', i * 0.72, 1.86, -0.98, 0.86, 0.6, 0.5); for (const q of [-1, 1]) { put('pill', '#ff9dbb', q * 1.16, 0.78, -0.1, 0.42, 1.9, 0.46, 'gloss', Math.PI / 2); for (const z of [-0.9, 0.8]) put('ball', GOLD, q * 0.9, 0.06, z, 0.22, 0.22, 0.22, 'metal') }
    put('heart', '#fff0de', 0, 1.1, -0.74, 0.6, 0.6, 0.16)
  })
  const nest = { x: R + 2.2, z: 1.5 }
  prop('o', nest.x, nest.z, 0, 2.3, 0.6, 2.1, 1, (put) => { put('tube', '#fff3e0', 0, 0.06, 0, 2.1, 0.12, 1.9, 'matte'); put('torus', '#c9b9ff', 0, 0.22, 0, 2.3, 0.44, 2.1); for (const q of [-1, 1]) put('tip', '#c9b9ff', q * 0.55, 0.62, -0.86, 0.5, 0.56, 0.34) })
  prop('album', R + 2.6, 5.4, 0, 2.2, 2.3, 2.2, 2.8, (put) => {
    put('tube', '#fff8ef', 0, 1.45, 0, 2.1, 0.18, 2.1); put('torus', GOLD, 0, 1.44, 0, 2.16, 0.2, 2.16, 'metal'); put('tube', WOOD, 0, 0.75, 0, 0.34, 1.4, 0.34); put('tube', WOOD, 0, 0.08, 0, 1.3, 0.14, 1.3)
    put('box', '#ff8cae', -0.1, 1.62, 0.1, 1.15, 0.16, 0.86, 'gloss', 0, 0.35); put('box', '#fffdf8', -0.08, 1.62, 0.12, 1.1, 0.1, 0.84, 'matte', 0, 0.35); put('heart', '#fff', -0.1, 1.71, 0.1, 0.4, 0.4, 0.05, 'gloss', -Math.PI / 2, 0.35); put('tube', '#a8e5d3', 0.6, 1.8, -0.5, 0.4, 0.5, 0.4); for (let i = 0; i < 5; i++) put('ball', i % 2 ? '#ffc6d6' : '#fff', 0.6 + Math.sin(i * 1.26) * 0.2, 2.16, -0.5 + Math.cos(i * 1.26) * 0.2, 0.28, 0.28, 0.28)
  })
  prop('gio', R + 2.8, 8.9, 0, 1.5, 1.2, 1.5, 1.6, (put) => { put('cone', '#e8c08e', 0, 0.42, 0, 1.4, 0.84, 1.4, 'matte', Math.PI); put('torus', '#c99b66', 0, 0.82, 0, 1.42, 0.16, 1.42, 'matte'); put('ball', '#a8e5d3', -0.25, 0.95, 0, 0.5, 0.5, 0.5); put('ball', '#ffcf7a', 0.25, 0.98, 0.15, 0.44, 0.44, 0.44); put('star', '#ff9dbb', 0, 1.05, -0.28, 0.5, 0.5, 0.2) })
  // ── Gian phòng ngủ bên phải: cột vòm ngăn gian, giường công chúa, đèn ngủ và bàn trà nhỏ.
  const archX = R + 3.6
  prop('vach', archX, 0.4, 0, 0.7, 7.6, 1.1, 7.8, (put) => {
    put('box', '#fffaf4', 0, 3.6, 0, 0.55, 7.2, 0.9)
    put('box', '#ffd0e0', 0, 0.35, 0, 0.72, 0.7, 1.05)
    put('box', '#ffd0e0', 0, 7.1, 0, 0.72, 0.45, 1.05)
    put('heart', ROSE, 0, 5.4, 0.48, 0.55, 0.55, 0.12)
  })
  // Thảm tròn gian phòng ngủ.
  floor('tube', '#efe4ff', R + 6.4, 0.03, 5.0, 4.4, 0.06, 5.2, 'matte')
  floor('torus', '#fffaf4', R + 6.4, 0.06, 5.0, 4.0, 0.08, 4.8, 'matte')
  // Giường công chúa: đầu giường hình tim, gối êm, chăn bông pastel và đèn ngủ cạnh giường.
  const bed = { x: R + 6.5, z: 2.35 }
  prop('giuong', bed.x, bed.z, 0, 3.6, 2.7, 4.4, 2.9, (put) => {
    // Khung giường & chân vàng
    put('box', '#fffaf4', 0, 0.45, 0, 3.3, 0.5, 4.2)
    for (const qx of [-1, 1]) for (const qz of [-1, 1]) put('ball', GOLD, qx * 1.45, 0.14, qz * 1.9, 0.28, 0.28, 0.28, 'metal')
    // Đầu giường bo tròn + trái tim
    put('box', '#ffc6d6', 0, 1.55, -2.02, 3.4, 2.0, 0.26)
    put('ball', '#ffdce7', 0, 2.45, -2.02, 2.5, 0.9, 0.28)
    put('heart', '#ff7ca8', 0, 1.95, -1.85, 0.95, 0.9, 0.18)
    // Đệm kem & chăn bông hồng pastel
    put('box', '#fff7ee', 0, 0.86, 0, 3.05, 0.42, 3.9)
    put('box', '#ffb6cd', 0, 1.06, 0.62, 3.16, 0.34, 2.55, 'cloth')
    put('box', '#ffe3ec', 0, 1.12, -0.52, 3.18, 0.24, 0.55, 'cloth')
    // Hai gối êm
    put('pill', '#ffffff', -0.68, 1.24, -1.32, 1.05, 0.44, 0.72, 'cloth', 0, 0, Math.PI / 2)
    put('pill', '#efe6ff', 0.68, 1.24, -1.32, 1.05, 0.44, 0.72, 'cloth', 0, 0, Math.PI / 2)
  })
  // Tủ đầu giường & đèn ngủ ấm áp
  prop('den', R + 4.45, 0.75, 0, 1.1, 2.3, 1.1, 2.5, (put) => {
    put('box', '#fffaf4', 0, 0.65, 0, 1.0, 1.3, 0.95)
    put('box', '#ffdce7', 0, 0.92, 0.49, 0.76, 0.42, 0.06)
    put('ball', GOLD, 0, 0.92, 0.55, 0.14, 0.14, 0.14, 'metal')
    put('tube', GOLD, 0, 1.55, 0, 0.14, 0.5, 0.14, 'metal')
    put('cone', '#ffe6a8', 0, 2.0, 0, 0.85, 0.65, 0.85, 'gloss')
  })
  // Bàn trà nhỏ & ghế đôn trong gian phòng ngủ
  const tea = { x: R + 6.7, z: 7.45 }
  prop('ban', tea.x, tea.z, 0, 2.2, 1.6, 2.2, 2.0, (put) => {
    put('tube', '#fffaf4', 0, 1.22, 0, 2.0, 0.14, 2.0)
    put('torus', GOLD, 0, 1.22, 0, 2.04, 0.12, 2.04, 'metal')
    put('tube', WOOD, 0, 0.62, 0, 0.28, 1.2, 0.28)
    put('tube', WOOD, 0, 0.08, 0, 1.15, 0.14, 1.15)
    // Ấm trà + tách + bánh ngọt
    put('ball', '#ffabc4', -0.35, 1.5, -0.15, 0.52, 0.44, 0.52)
    put('tube', '#ffffff', 0.36, 1.44, 0.25, 0.34, 0.3, 0.34)
    put('tube', '#ffe295', 0.1, 1.38, -0.42, 0.44, 0.22, 0.44)
  })
  tags.tu = [0, y + 0.9, 0.9]
  const doll = { x: L - 1.65, z: 3.9, yaw: 0.32 }
  const spots: Hall['spots'] = {
    dung: { x: doll.x, z: doll.z, yaw: doll.yaw, y: 0 },
    ghe: { x: chair.x + Math.sin(chair.yaw) * 0.28, z: chair.z + Math.cos(chair.yaw) * 0.28, yaw: chair.yaw, y: 0.46 },
    giuong: { x: bed.x, z: bed.z + 0.45, yaw: 0, y: 1.28 },
    ban: { x: tea.x - 1.35, z: tea.z + 0.15, yaw: Math.PI / 2, y: 0 },
    tham: { x: 0.1, z: 5.2, yaw: 0.15, y: 0.04 },
    tam: { x: tub.x, z: tub.z + 0.15, yaw: 0, y: 0.56 },
    rua: { x: sink.x + 1.15, z: sink.z, yaw: -Math.PI / 2, y: 0 },
    vesinh: { x: wc.x, z: wc.z - 0.12, yaw: Math.PI, y: 0.52 },
  }
  const zones: Hall['zones'] = {
    tam: { x: (x0 + bathArchX) / 2, z: 5.0 },
    khach: { x: 0, z: 4.5 },
    ngu: { x: (archX + x1) / 2, z: 4.8 },
  }
  const party = f.plan.feast?.length ? drawFeast(f.plan.feast, { L, R, x0, x1, z0, z1, high }, on(walls[0].joint), on(walls[2].joint), floor) : []
  const need: Caps = {}; for (const p of rig.pieces) need[p.geo] = (need[p.geo] ?? 0) + 1
  const pile = new Pile(kit, scene, need), glow = new Soft(scene, 24, 0)
  glow.begin()
  // Nắng qua cửa sổ thành một vệt ấm trên sàn, cũng là chỗ Mochi thích nằm.
  glow.add('panel', mat(R + 0.9, y + 0.05, 3.4, 2.8, 2.2, 1, -Math.PI / 2, 0, 0), '#ffe08a', 0.5)
  for (const s of props) glow.add('blob', mat((s.lo[0] + s.hi[0]) / 2, y + 0.02, (s.lo[2] + s.hi[2]) / 2, (s.hi[0] - s.lo[0]) * 1.5, (s.hi[2] - s.lo[2]) * 1.5, 1, -Math.PI / 2), '#8a5a4e', 0.34)
  glow.add('blob', mat(0, y + 0.02, 0.1, f.width * 1.12, 3.2, 1, -Math.PI / 2), '#8a5a4e', 0.34); glow.end()
  // Mèo sống trong hệ tọa độ có sàn ở 0.
  const ground: Ground = {
    spots: { ghe: { x: chair.x + 0.12, z: chair.z + 0.05, y: 0.7, lie: true }, o: { x: nest.x, z: nest.z, y: 0.1, lie: true }, tham: { x: 1, z: 5.1, y: 0.06, lie: false }, nang: { x: R + 0.9, z: 3.4, y: 0.03, lie: true } }, hub: { x: 0.2, z: 5.6 },
    bounds: { x0: x0 + 0.9, x1: x1 - 0.7, z0: 1.7, z1: z1 - 0.8 }, posts: [{ x: doll.x, z: doll.z, r: 1.25 }, { x: R + 2.6, z: 5.4, r: 1.35 }, { x: chair.x, z: chair.z, r: 1.45 }, { x: R + 2.8, z: 8.9, r: 1.1 }, { x: L - 4.1, z: 3.8, r: 1 }, { x: bed.x, z: bed.z, r: 2.3 }, { x: tea.x, z: tea.z, r: 1.35 }, { x: archX, z: 0.4, r: 0.7 }, { x: bathArchX, z: 0.4, r: 0.7 }, { x: tub.x, z: tub.z, r: 1.7 }, { x: sink.x, z: sink.z, r: 1.1 }, { x: wc.x, z: wc.z, r: 1.0 }, ...party],
  }
  const hall: Hall = {
    walls, props, ground, box: { x0, x1, z0, z1 }, doll, tags, spots, zones,
    draw() { for (const q of [...walls, ...props]) { q.joint.userData.coverage = q.k; q.joint.visible = q.k > 0.02 } pile.begin(); rig.draw(pile); pile.end() },
    hide(v) { pile.show(!v); glow.show(!v) },
    dispose() { pile.dispose(); glow.dispose(); scene.remove(group) },
  }
  hall.draw()
  return hall
}

/** Bệ chụp ảnh tròn, trang trí đủ một vòng để xoay hướng nào cũng có cảnh. */
export function buildSet(kit: Kit, scene: T.Object3D, kind: keyof typeof SKY, at: { x: number; y: number; z: number }) {
  const s = SKY[kind], g = new T.Group(); g.position.set(at.x, at.y, at.z); scene.add(g)
  /** `from` là hướng máy quay: phần trang trí cao nằm giữa máy và Mây thì không vẽ, để không che người. */
  const paint = (from: number) => (put: Put) => {
    put('tube', s.ground, 0, -0.16, 0, 9, 0.3, 9, 'matte'); put('tube', '#fffaf4', 0, -0.02, 0, 3.4, 0.1, 3.4); put('torus', GOLD, 0, 0.02, 0, 3.4, 0.14, 3.4, 'metal')
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2 + 0.2, r = 4, x = Math.sin(a) * r, z = Math.cos(a) * r, h = 1 + ((i * 7) % 5) * 1.05, k = 0.8 + (i % 3) * 0.25, high = Math.cos(a - from) < 0.25
      if (kind === 'dau') { if (high) put('heart', s.deco, x, h + 0.6, z, k * 0.8, k * 0.8, 0.24, 'gloss', 0, a); put('ball', '#8fd0a0', x, 0.2, z, 1.2, 0.9, 1.2, 'matte'); put('bead', '#f0405f', x * 0.94, 0.5, z * 0.94, 0.2, 0.22, 0.2) }
      else if (kind === 'dem') { if (high) put('star', s.deco, x, h + 0.8, z, k * 0.62, k * 0.62, 0.16, 'metal', 0, a); put('ball', '#7a6cb6', x, 0.1, z, 1.7, 0.7, 1.3, 'matte') }
      else { if (high) for (const [d, q] of [[-0.45, 0.7], [0, 1], [0.5, 0.65]]) put('ball', s.deco, x + Math.cos(a) * d * k, h + 0.7, z - Math.sin(a) * d * k, q * k, q * k * 0.72, q * k * 0.7); put('tube', kind === 'tim' ? '#c9b9ff' : '#a8e5d3', x, 0.3, z, 0.24, 0.6, 0.24); put('ball', kind === 'tim' ? '#b9a5f2' : '#ffc9a0', x, 0.75, z, 0.5, 0.5, 0.5) }
    }
  }
  const pile = new Pile(kit, g, { tube: 20, torus: 2, heart: 16, ball: 60, bead: 16, star: 16 }); let seen = NaN
  const face = (yaw: number) => { const q = Math.round(yaw / 0.22); if (q === seen) return; seen = q; pile.begin(); paint(q * 0.22)((g, c, x, y, z, w, h, d, f = 'gloss', rx = 0, ry = 0, rz = 0) => pile.add(g, mat(x, y, z, w, h, d, rx, ry, rz), c, f)); pile.end() }
  face(0)
  return { sky: s.sky, show(v: boolean, yaw: number) { g.visible = v; if (v) face(yaw) }, dispose() { pile.dispose(); scene.remove(g) } }
}
