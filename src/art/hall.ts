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
export interface Spot3 { x: number; z: number; yaw: number; y?: number }
export interface Hall {
  walls: { joint: T.Group; nx: number; nz: number; k: number }[]; props: Prop[]; ground: Ground
  box: { x0: number; x1: number; z0: number; z1: number }; doll: { x: number; z: number; yaw: number }; tags: Record<string, V3>
  /** Căn phòng độc lập đang dựng ('khach' | 'ngu' | 'tam'). */
  space: 'khach' | 'ngu' | 'tam'
  /** Các vị trí sinh hoạt có sẵn trong căn phòng này. */
  spots: Partial<Record<'dung' | 'ghe' | 'giuong' | 'ban' | 'tham' | 'tam' | 'rua' | 'vesinh', Spot3>>
  /** Ghi lại khối sau khi tường hoặc đồ đạc đổi độ cao. */
  draw: () => void; hide: (v: boolean) => void; dispose: () => void
}
/**
 * Dựng 1 căn phòng búp bê độc lập không mái:
 * - 'khach': Phòng khách (tủ mỹ phẩm, tủ đồ, gương, ghế bành, ổ Mochi, bàn album, tiệc).
 * - 'ngu': Phòng ngủ riêng (giường công chúa, đèn ngủ, bàn trà & sách, kệ sách, ghế thư giãn).
 * - 'tam': Phòng tắm & nhà vệ sinh riêng (bồn tắm bong bóng, lavabo gương tròn, bồn cầu, giá khăn).
 */
export function buildHall(kit: Kit, scene: T.Object3D, f: Frame, bottom: number): Hall {
  const space = f.plan.space ?? 'khach', dc = f.plan.decor
  const hw = f.width / 2
  const x0 = space === 'khach' ? -(hw + 5.2) : -9.5
  const x1 = space === 'khach' ? hw + 4.8 : 9.5
  const z0 = space === 'khach' ? -1.1 : -1.5
  const z1 = space === 'khach' ? 10.2 : 12.5
  const high = Math.max(space === 'khach' ? 9.0 : 9.5, f.top - bottom + CREST + 0.9)
  const mx = (x0 + x1) / 2, mz = (z0 + z1) / 2, y = bottom
  const room = ROOMS[f.plan.room ?? 'dau']
  const defaultWall = space === 'ngu' ? { bg: '#f1e8ff', dot: '#fff8ff' } : space === 'tam' ? { bg: '#dff7f2', dot: '#ffffff' } : f.plan.accent !== undefined ? { bg: ACCENT[f.plan.accent % ACCENT.length], dot: '#ffffff' } : f.plan.wall ? WALLS[f.plan.wall] : { bg: room.wall, dot: room.dot }
  const wall = dc ? { bg: dc.wall, dot: dc.dot } : defaultWall
  const floorA = dc?.floorA ?? (space === 'tam' ? '#e5f8f3' : space === 'ngu' ? '#f5d9c6' : '#f7cfae')
  const floorB = dc?.floorB ?? (space === 'tam' ? '#f6fffd' : space === 'ngu' ? '#fae6d8' : '#fcdcbf')
  const rugCol = dc?.rug ?? (space === 'tam' ? '#fff8f2' : space === 'ngu' ? '#e6d8ff' : room.rug)
  const accentCol = dc?.accent ?? (space === 'tam' ? '#ffc6d6' : space === 'ngu' ? '#ffb6cd' : '#ffabc4')
  const activeProps = new Set(dc?.props ?? (space === 'ngu' ? ['ngu-gau'] : space === 'tam' ? ['tam-nen'] : ['khach-khung']))
  const hasProp = (id: string) => activeProps.has(id)
  const geo: Geo = space === 'ngu' ? 'star' : space === 'tam' ? 'ball' : f.plan.look ? STYLES[f.plan.look].wall : f.plan.wall === 'dau' ? 'heart' : f.plan.wall === 'tim' ? 'star' : 'ball'

  const rig = new Rig(), group = new T.Group(); group.position.y = y; scene.add(group); group.updateMatrixWorld(); group.add(rig.root)
  const on = (j: T.Object3D): Put => (g, c, x, yy, z, w, h, d, fin = 'gloss', rx = 0, ry = 0, rz = 0) => rig.add(j, g, c, x, yy, z, w, h, d, fin, rx, ry, rz)
  const L = -hw, R = hw

  const walls = [[0, -1, x1 - x0, mx, z0], [0, 1, x1 - x0, mx, z1], [-1, 0, z1 - z0, x0, mz], [1, 0, z1 - z0, x1, mz]].map(([nx, nz, len, cx, cz], side) => {
    const g = rig.joint(rig.root, cx, 0, cz), put = on(g); g.rotation.y = nx ? (nx > 0 ? -Math.PI / 2 : Math.PI / 2) : nz > 0 ? Math.PI : 0
    put('slab', wall.bg, 0, high / 2, -0.14, len + 0.28, high, 0.26, 'matte'); put('box', '#fffaf4', 0, 0.28, 0.04, len, 0.56, 0.12); put('box', '#fffaf4', 0, high + 0.06, -0.14, len + 0.4, 0.16, 0.4); put('box', '#fffaf4', 0, 2.1, 0.03, len, 0.1, 0.08)
    const n = Math.floor(len / 1.5)
    if (geo === 'ball' && f.plan.accent !== undefined && f.plan.accent % 2 === 0 && space === 'khach') for (let i = 0; i <= n; i++) put('box', wall.dot, (i - n / 2) * 1.5, high / 2 + 1, 0.0, 0.42, high - 2.2, 0.03, 'matte')
    else for (let i = 0; i <= n; i++) for (let k = 0; k < 4; k++) put(geo === 'ball' ? 'bead' : geo, wall.dot, (i - n / 2 + (k % 2) * 0.5) * 1.5 - 0.2, 2.9 + k * 1.45, 0, 0.3, 0.3, 0.05, 'matte')
    if (side === 0) {
      const c = space === 'khach' ? R + 1.8 - cx : space === 'ngu' ? 2.4 - cx : -2.6 - cx
      const glass = space === 'ngu' ? '#d9e0ff' : '#cfeaff'
      put('box', '#fffdf6', c, 4.9, 0.05, 2.2, 3.1, 0.16); put('box', glass, c, 4.9, 0.1, 1.9, 2.8, 0.12, 'glass'); put('box', '#fffdf6', c, 4.9, 0.16, 0.12, 2.8, 0.1); put('box', '#fffdf6', c, 4.9, 0.16, 1.9, 0.12, 0.1)
      if (space === 'ngu') { put('ball', '#fff1a8', c + 0.35, 5.55, 0.16, 0.55, 0.55, 0.12); put('star', '#ffe484', c - 0.4, 5.3, 0.16, 0.32, 0.32, 0.1) }
      else for (const [dx, r] of [[-0.35, 0.5], [0, 0.7], [0.35, 0.45]]) put('ball', '#ffffff', c + 0.1 + dx, 5.5, 0.15, r, r * 0.6, 0.12)
      for (const q of [-1, 1]) for (let i = 0; i < 2; i++) put('pill', i ? '#fff2f7' : accentCol, c + q * (1.1 + i * 0.2), 4.75, 0.2, 0.32, 3.6, 0.26); put('tube', GOLD, c, 6.7, 0.24, 0.12, 2.8, 0.12, 'metal', 0, 0, Math.PI / 2)
    } else if (side === 2) { for (const [dx, c] of [[2.6, '#ffcf7a'], [-2.6, accentCol]] as const) { put('torus', GOLD, dx, 5.3, 0.1, 1.4, 0.2, 1.4, 'metal', Math.PI / 2); put('star', c, dx, 5.3, 0.12, 0.85, 0.85, 0.14) } }
    else for (const [dx, c] of [[-2.2, '#c9b9ff'], [0, accentCol], [2.2, '#a8e5d3']] as const) { put('box', GOLD, dx, 5, 0.06, 1.6, 1.9, 0.12, 'metal'); put('box', '#fffdf8', dx, 5, 0.12, 1.38, 1.68, 0.06); put('heart', c, dx, 4.95, 0.17, 0.76, 0.76, 0.12) }
    return { joint: g, nx, nz, k: 1 }
  })

  const floor = on(rig.root), n = Math.ceil((x1 - x0) / 1.05), w = (x1 - x0) / n
  for (let i = 0; i < n; i++) floor('slab', i % 2 ? floorA : floorB, x0 + (i + 0.5) * w, -0.12, mz, w, 0.24, z1 - z0 + 0.3, 'matte')
  floor('box', '#fff6ea', mx, -0.5, mz, x1 - x0 + 0.9, 0.56, z1 - z0 + 0.9); floor('box', accentCol, mx, -0.85, mz, x1 - x0 + 0.5, 0.2, z1 - z0 + 0.5)

  const props: Prop[] = [], tags: Record<string, V3> = {}
  const prop = (name: string, x: number, z: number, yaw: number, bw: number, h: number, bd: number, tag: number, draw: (put: Put) => void) => {
    const joint = rig.joint(rig.root, x, 0, z); joint.rotation.y = yaw; draw(on(joint))
    const c = Math.abs(Math.cos(yaw)), s = Math.abs(Math.sin(yaw)), bw2 = bw * c + bd * s, bd2 = bw * s + bd * c
    props.push({ name, joint, k: 1, lo: [x - bw2 / 2, y, z - bd2 / 2], hi: [x + bw2 / 2, y + h, z + bd2 / 2] }); tags[name] = [x, y + tag, z]
  }

  let doll = { x: 0, z: 4.0, yaw: 0.2 }
  let spots: Hall['spots'] = {}
  let ground: Ground
  let sunPanel: [number, number, number, number] | null = null

  if (space === 'ngu') {
    // ───── PHÒNG NGỦ RIÊNG BIỆT (19 × 14 rộng rãi, mọi món nội thất tách rõ không đè lên nhau)
    floor('tube', rugCol, -0.2, 0.03, 8.2, 6.2, 0.07, 4.8, 'matte')
    floor('torus', '#fffaf4', -0.2, 0.06, 8.2, 5.7, 0.1, 4.3, 'matte')
    floor('star', '#fffaf4', -0.2, 0.07, 8.2, 1.7, 1.7, 0.05, 'matte', -Math.PI / 2)
    const bed = { x: -2.0, z: 1.8 }
    prop('giuong', bed.x, bed.z, 0, 4.4, 2.9, 5.4, 3.1, (put) => {
      put('box', '#fffaf4', 0, 0.45, 0, 4.1, 0.5, 5.2)
      for (const qx of [-1, 1]) for (const qz of [-1, 1]) put('ball', GOLD, qx * 1.85, 0.14, qz * 2.35, 0.28, 0.28, 0.28, 'metal')
      put('box', accentCol, 0, 1.7, -2.52, 4.2, 2.25, 0.28)
      put('ball', '#fff0f6', 0, 2.7, -2.52, 3.0, 0.95, 0.3)
      put('heart', ROSE, 0, 2.1, -2.34, 1.05, 0.98, 0.18)
      // Đệm kem dày êm & gối lớn sát đầu giường (tâm gối ở z = bed.z - 1.7 = 0.10)
      put('box', '#fff7ee', 0, 0.9, 0, 3.85, 0.46, 4.9)
      put('box', accentCol, 0, 1.06, 1.35, 3.94, 0.22, 2.0, 'cloth')
      put('pill', '#ffffff', -0.92, 1.28, -1.72, 1.3, 0.46, 0.85, 'cloth', 0, 0, Math.PI / 2)
      put('pill', '#efe6ff', 0.92, 1.28, -1.72, 1.3, 0.46, 0.85, 'cloth', 0, 0, Math.PI / 2)
    })
    prop('den', -6.0, -0.25, 0, 1.4, 2.5, 1.3, 2.7, (put) => {
      put('box', '#fffaf4', 0, 0.68, 0, 1.25, 1.35, 1.1)
      put('box', accentCol, 0, 0.95, 0.57, 0.9, 0.44, 0.06)
      put('ball', GOLD, 0, 0.95, 0.63, 0.15, 0.15, 0.15, 'metal')
      put('tube', GOLD, 0, 1.62, 0, 0.15, 0.52, 0.15, 'metal')
      put('cone', '#ffe6a8', 0, 2.1, 0, 0.98, 0.72, 0.98, 'gloss')
    })
    // Kệ sách áp sát tường sau quay mặt về phía trước (không chắn tầm nhìn).
    prop('kesach', 4.2, -0.65, 0, 3.2, 4.6, 1.2, 4.9, (put) => {
      put('box', '#fffaf4', 0, 2.2, 0, 3.0, 4.4, 1.05)
      put('box', accentCol, 0, 4.46, 0, 3.16, 0.18, 1.15)
      for (const sy of [0.9, 2.1, 3.3]) {
        put('box', '#efe4ff', 0, sy, 0.06, 2.65, 0.1, 0.9)
        for (let i = 0; i < 5; i++) put('box', ['#ffabc4', '#ffe295', '#a8e5d3', '#c9b9ff', '#ff9dbb'][(i + Math.round(sy)) % 5], -1.0 + i * 0.5, sy + 0.46, 0.08, 0.34, 0.76, 0.6)
      }
    })
    const nest = { x: 7.4, z: 2.5 }
    prop('o', nest.x, nest.z, 0, 2.4, 0.6, 2.2, 1, (put) => { put('tube', '#fff3e0', 0, 0.06, 0, 2.2, 0.12, 2.0, 'matte'); put('torus', '#c9b9ff', 0, 0.22, 0, 2.4, 0.44, 2.2); for (const q of [-1, 1]) put('tip', '#c9b9ff', q * 0.58, 0.64, -0.9, 0.52, 0.58, 0.36) })
    const chair = { x: -7.0, z: 8.2, yaw: 1.0 }
    prop('ghe', chair.x, chair.z, chair.yaw, 2.8, 2.2, 2.4, 2.7, (put) => {
      put('box', accentCol, 0, 0.32, 0, 2.4, 0.5, 2.1); put('ball', '#fff0f6', 0, 0.56, 0.05, 2.1, 0.36, 1.9); put('box', accentCol, 0, 1, -1.02, 2.5, 1.75, 0.42)
      for (let i = -1; i <= 1; i++) put('ball', accentCol, i * 0.75, 1.9, -1.02, 0.88, 0.62, 0.52)
      for (const q of [-1, 1]) { put('pill', accentCol, q * 1.2, 0.78, -0.1, 0.42, 1.95, 0.46, 'gloss', Math.PI / 2); for (const z of [-0.9, 0.8]) put('ball', GOLD, q * 0.92, 0.06, z, 0.22, 0.22, 0.22, 'metal') }
      put('heart', '#fff0de', 0, 1.1, -0.78, 0.62, 0.62, 0.16)
    })
    const tea = { x: 5.8, z: 8.0 }
    prop('ban', tea.x, tea.z, 0, 2.4, 1.6, 2.4, 2.1, (put) => {
      put('tube', '#fffaf4', 0, 1.26, 0, 2.2, 0.15, 2.2)
      put('torus', GOLD, 0, 1.26, 0, 2.26, 0.12, 2.26, 'metal')
      put('tube', WOOD, 0, 0.63, 0, 0.3, 1.22, 0.3)
      put('tube', WOOD, 0, 0.08, 0, 1.25, 0.14, 1.25)
      put('ball', accentCol, -0.38, 1.54, -0.15, 0.56, 0.48, 0.56)
      put('tube', '#ffffff', 0.4, 1.48, 0.25, 0.36, 0.32, 0.36)
      put('tube', '#ffe295', 0.1, 1.42, -0.44, 0.48, 0.22, 0.48)
    })
    // Đồ bày trí mua trong Chợ (Phòng ngủ)
    if (hasProp('ngu-gau')) {
      prop('decor-ngu-gau', bed.x + 1.15, bed.z - 1.35, -0.25, 1.0, 1.3, 1.0, 1.4, (put) => {
        put('ball', '#d9a074', 0, 1.56, 0, 0.62, 0.66, 0.56, 'matte')
        put('ball', '#d9a074', 0, 2.08, 0, 0.56, 0.54, 0.52, 'matte')
        for (const q of [-1, 1]) {
          put('ball', '#c78c62', q * 0.26, 2.34, 0, 0.22, 0.22, 0.18, 'matte')
          put('ball', '#d9a074', q * 0.34, 1.62, 0.12, 0.22, 0.28, 0.24, 'matte')
        }
        put('heart', accentCol, 0, 1.66, 0.28, 0.28, 0.26, 0.08)
      })
    }
    if (hasProp('ngu-den')) {
      const bw = on(walls[0].joint)
      for (let i = -3; i <= 3; i++) {
        const sx = i * 2.1, sy = 7.45 + Math.abs(i) * 0.16
        bw('star', i % 2 ? '#ffe98a' : '#fff6c8', sx, sy, 0.28, 0.48, 0.48, 0.16, 'metal')
      }
    }
    if (hasProp('ngu-cay')) {
      prop('decor-ngu-cay', 7.3, 0.1, 0, 1.3, 2.2, 1.3, 2.4, (put) => {
        put('cone', '#ffd6e4', 0, 0.48, 0, 1.05, 0.96, 1.05, 'gloss', Math.PI)
        put('torus', '#fffaf4', 0, 0.94, 0, 1.1, 0.14, 1.1)
        for (const [dx, dy, dz, r] of [[0, 1.48, 0, 0.62], [-0.36, 1.32, 0.2, 0.46], [0.36, 1.36, -0.18, 0.48], [0.1, 1.82, 0.1, 0.44]]) {
          put('ball', '#7fd19e', dx, dy, dz, r, r * 0.85, r, 'matte')
        }
      })
    }
    if (hasProp('ngu-tranh')) {
      const lw = on(walls[2].joint)
      lw('box', GOLD, -1.8, 5.4, 0.18, 2.3, 1.8, 0.14, 'metal')
      lw('box', '#5b4b8a', -1.8, 5.4, 0.26, 2.0, 1.5, 0.08)
      lw('ball', '#ffe89c', -2.2, 5.6, 0.34, 0.48, 0.48, 0.12)
      lw('star', '#fff4b8', -1.3, 5.3, 0.34, 0.36, 0.36, 0.1, 'metal')
    }
    if (hasProp('ngu-tinhdau')) {
      prop('decor-ngu-tinhdau', tea.x + 0.55, tea.z - 0.3, 0, 0.8, 2.2, 0.8, 2.2, (put) => {
        put('tube', '#c9b2fa', 0, 1.56, 0, 0.52, 0.56, 0.52, 'gloss')
        put('cone', '#ffffff', 0, 1.98, 0, 0.46, 0.34, 0.46, 'glass')
        put('ball', '#f4ecff', 0, 2.32, 0, 0.24, 0.24, 0.24, 'glass')
      })
    }
    doll = { x: 1.0, z: 6.4, yaw: 0.05 }
    spots = {
      dung: { x: doll.x, z: doll.z, yaw: doll.yaw, y: 0 },
      // Chân (root) ở cuối giường (z = bed.z + 2.05 = 3.85), đầu ở z = 0.20 nằm gọn hoàn toàn trên gối!
      giuong: { x: bed.x, z: bed.z + 2.05, yaw: 0, y: 1.32 },
      ban: { x: tea.x - 1.55, z: tea.z + 0.1, yaw: Math.PI / 2, y: 0 },
      ghe: { x: chair.x + Math.sin(chair.yaw) * 0.28, z: chair.z + Math.cos(chair.yaw) * 0.28, yaw: chair.yaw, y: 0.46 },
      tham: { x: -0.2, z: 8.0, yaw: 0.1, y: 0.04 },
    }
    sunPanel = [3.6, 3.6, 3.0, 2.2]
    ground = {
      spots: { ghe: { x: chair.x + 0.12, z: chair.z + 0.05, y: 0.7, lie: true }, o: { x: nest.x, z: nest.z, y: 0.1, lie: true }, tham: { x: 1.6, z: 8.2, y: 0.06, lie: false }, nang: { x: 3.6, z: 3.6, y: 0.03, lie: true } }, hub: { x: 0.4, z: 7.4 },
      bounds: { x0: x0 + 1.0, x1: x1 - 1.0, z0: 1.4, z1: z1 - 1.0 },
      posts: [{ x: bed.x, z: bed.z, r: 2.8 }, { x: tea.x, z: tea.z, r: 1.5 }, { x: chair.x, z: chair.z, r: 1.6 }, { x: 4.2, z: -0.65, r: 1.5 }],
    }
  } else if (space === 'tam') {
    // ───── PHÒNG TẮM & NHÀ VỆ SINH RIÊNG BIỆT (19 × 14 rộng rãi, không chồng lấn)
    floor('tube', rugCol, -0.4, 0.03, 7.6, 5.2, 0.07, 3.6, 'matte')
    floor('torus', accentCol, -0.4, 0.06, 7.6, 4.7, 0.09, 3.1, 'matte')
    const tub = { x: -4.6, z: 2.0 }
    prop('bon-tam', tub.x, tub.z, 0, 3.3, 1.8, 5.3, 2.5, (put) => {
      put('box', '#fffdf9', 0, 0.7, 0, 3.1, 1.24, 5.1)
      put('box', accentCol, 0, 0.7, 0, 3.18, 0.36, 5.16)
      put('box', '#bfe9fb', 0, 1.18, 0, 2.68, 0.24, 4.65, 'glass')
      for (const qx of [-1, 1]) for (const qz of [-1, 1]) put('ball', GOLD, qx * 1.3, 0.12, qz * 2.2, 0.28, 0.28, 0.28, 'metal')
      put('tube', GOLD, 0, 1.56, -2.35, 0.18, 0.72, 0.18, 'metal')
      put('tube', GOLD, 0, 1.84, -2.02, 0.15, 0.62, 0.15, 'metal', Math.PI / 2)
      for (const [bx, bz, r] of [[-0.65, -1.2, 0.52], [0.55, -0.55, 0.48], [-0.3, 0.6, 0.58], [0.6, 1.2, 0.48], [-0.48, 1.55, 0.42]]) put('ball', '#ffffff', bx, 1.36, bz, r, r * 0.85, r, 'glass')
      put('ball', '#ffd954', 0.65, 1.4, -1.35, 0.42, 0.34, 0.48); put('ball', '#ffd954', 0.65, 1.64, -1.14, 0.3, 0.28, 0.3); put('cone', '#ff8c42', 0.65, 1.6, -0.96, 0.13, 0.18, 0.13, 'gloss', Math.PI / 2)
    })
    const sink = { x: 1.8, z: -0.45 }
    prop('lavabo', sink.x, sink.z, 0, 3.2, 4.6, 1.4, 4.9, (put) => {
      put('box', '#fffaf4', 0, 0.82, 0, 3.0, 1.55, 1.25)
      put('box', '#d6f2ea', 0, 0.82, 0.64, 2.55, 1.18, 0.06)
      put('tube', '#ffffff', 0, 1.66, 0.06, 1.75, 0.3, 0.96)
      put('tube', '#cfeaff', 0, 1.76, 0.06, 1.42, 0.08, 0.74, 'glass')
      put('tube', GOLD, 0, 1.96, -0.38, 0.14, 0.42, 0.14, 'metal')
      put('tube', GOLD, 0, 3.45, -0.48, 2.05, 0.14, 2.05, 'metal', Math.PI / 2)
      put('tube', '#d8effa', 0, 3.45, -0.4, 1.82, 0.08, 1.82, 'glass', Math.PI / 2)
      put('tube', accentCol, -1.02, 1.88, -0.1, 0.3, 0.4, 0.3)
      put('tube', '#a8e5d3', 1.02, 1.92, -0.1, 0.32, 0.48, 0.32)
    })
    // Khu vệ sinh riêng tư ở góc sau phải với vách ngăn gọn gàng
    const wc = { x: 7.0, z: 2.2 }
    prop('ve-sinh', wc.x, wc.z, -Math.PI / 2, 1.8, 3.0, 2.4, 2.8, (put) => {
      put('box', '#fffaf4', -1.1, 1.5, 0.2, 0.16, 3.0, 2.3)
      put('box', accentCol, -1.1, 2.98, 0.2, 0.22, 0.18, 2.36)
      put('tube', '#ffffff', 0, 0.44, 0.12, 1.05, 0.86, 1.2)
      put('torus', accentCol, 0, 0.88, 0.12, 1.08, 0.15, 1.24)
      put('box', '#ffffff', 0, 1.18, -0.48, 1.04, 1.2, 0.5)
      put('ball', GOLD, 0, 1.82, -0.48, 0.19, 0.13, 0.19, 'metal')
      put('tube', '#fffaf4', 0.86, 0.9, -0.32, 0.3, 0.36, 0.3, 'matte', 0, 0, Math.PI / 2)
    })
    prop('khan-tam', -7.6, 8.0, Math.PI / 2, 2.3, 2.5, 1.2, 2.8, (put) => {
      put('box', '#fffaf4', 0, 0.72, 0, 2.0, 1.4, 0.96)
      put('box', accentCol, -0.45, 1.56, 0, 0.8, 0.3, 0.7, 'cloth')
      put('box', '#a8e5d3', 0.46, 1.54, 0, 0.8, 0.26, 0.7, 'cloth')
      put('box', '#fff2f7', -0.45, 1.84, 0, 0.72, 0.24, 0.62, 'cloth')
    })
    const nest = { x: 6.4, z: 8.6 }
    prop('o', nest.x, nest.z, 0, 2.3, 0.55, 2.1, 1, (put) => { put('tube', '#fff3e0', 0, 0.06, 0, 2.1, 0.12, 1.9, 'matte'); put('torus', '#a8e5d3', 0, 0.2, 0, 2.3, 0.42, 2.1) })
    // Đồ bày trí mua trong Chợ (Phòng tắm)
    if (hasProp('tam-nen')) {
      prop('decor-tam-nen', sink.x - 1.95, sink.z + 0.35, 0, 1.1, 1.8, 1.0, 2.0, (put) => {
        put('tube', '#fff6e0', 0, 0.56, 0, 0.72, 1.12, 0.72)
        put('tube', '#ff9cb8', -0.14, 1.32, 0, 0.28, 0.44, 0.28)
        put('tube', '#ffe4a8', 0.18, 1.24, 0.1, 0.24, 0.3, 0.24)
        put('ball', '#ffcf56', -0.14, 1.6, 0, 0.14, 0.2, 0.14, 'metal')
        put('ball', '#ffcf56', 0.18, 1.46, 0.1, 0.12, 0.18, 0.12, 'metal')
      })
    }
    if (hasProp('tam-vit')) {
      prop('decor-tam-vit', tub.x - 0.55, tub.z + 1.35, 0.4, 1.2, 1.8, 1.2, 1.9, (put) => {
        for (const [dx, dz, s] of [[0, 0, 1], [0.55, -0.35, 0.72], [-0.45, -0.45, 0.65]]) {
          put('ball', '#ffe066', dx, 1.34, dz, 0.38 * s, 0.3 * s, 0.44 * s)
          put('ball', '#ffe066', dx, 1.54 + 0.04 * s, dz + 0.14 * s, 0.26 * s, 0.24 * s, 0.26 * s)
          put('cone', '#ff8c42', dx, 1.52 + 0.04 * s, dz + 0.28 * s, 0.1 * s, 0.14 * s, 0.1 * s, 'gloss', Math.PI / 2)
        }
      })
    }
    if (hasProp('tam-cay')) {
      prop('decor-tam-cay', -7.6, 4.8, 0, 1.3, 2.0, 1.3, 2.2, (put) => {
        put('cone', '#f5d2b3', 0, 0.44, 0, 1.0, 0.88, 1.0, 'matte', Math.PI)
        for (const [dx, dy, dz, r] of [[0, 1.2, 0, 0.52], [-0.34, 1.12, 0.2, 0.38], [0.34, 1.15, -0.15, 0.4], [0, 1.48, 0, 0.34]]) {
          put('ball', '#85d6a6', dx, dy, dz, r, r * 0.78, r, 'gloss')
        }
      })
    }
    if (hasProp('tam-khay')) {
      prop('decor-tam-khay', tub.x, tub.z - 0.1, 0, 3.3, 1.8, 1.1, 1.9, (put) => {
        put('box', WOOD, 0, 1.36, 0, 3.24, 0.12, 0.82)
        put('tube', accentCol, -0.65, 1.6, 0, 0.34, 0.36, 0.34)
        put('box', '#fffdf8', 0.48, 1.48, 0, 0.74, 0.14, 0.52)
        put('ball', '#ff9cb8', 0.48, 1.62, 0, 0.22, 0.22, 0.22)
      })
    }
    if (hasProp('tam-den')) {
      const bw = on(walls[0].joint)
      for (const [cx, cy, s] of [[-4.4, 7.2, 1.15], [1.6, 7.45, 0.95]]) {
        bw('ball', '#ffffff', cx, cy, 0.65, 1.2 * s, 0.76 * s, 0.7 * s, 'glass')
        bw('ball', '#ffffff', cx - 0.45 * s, cy - 0.12 * s, 0.65, 0.8 * s, 0.58 * s, 0.62 * s, 'glass')
        bw('ball', '#ffffff', cx + 0.48 * s, cy - 0.1 * s, 0.65, 0.82 * s, 0.6 * s, 0.62 * s, 'glass')
        bw('star', '#fff0a6', cx, cy - 0.62 * s, 0.65, 0.34 * s, 0.34 * s, 0.12, 'metal')
      }
    }
    doll = { x: 0.0, z: 6.4, yaw: 0.1 }
    spots = {
      dung: { x: doll.x, z: doll.z, yaw: doll.yaw, y: 0 },
      tam: { x: tub.x, z: tub.z + 0.45, yaw: 0, y: 0.24 },
      rua: { x: sink.x, z: sink.z + 1.55, yaw: Math.PI, y: 0 },
      vesinh: { x: wc.x - 0.15, z: wc.z, yaw: -Math.PI / 2, y: 0.46 },
      tham: { x: -0.4, z: 7.5, yaw: 0.1, y: 0.04 },
    }
    ground = {
      spots: { ghe: { x: nest.x, z: nest.z, y: 0.1, lie: true }, o: { x: nest.x, z: nest.z, y: 0.1, lie: true }, tham: { x: 1.4, z: 7.8, y: 0.06, lie: false }, nang: { x: -0.4, z: 4.5, y: 0.03, lie: true } }, hub: { x: 0.0, z: 7.2 },
      bounds: { x0: x0 + 1.0, x1: x1 - 1.0, z0: 1.4, z1: z1 - 1.0 },
      posts: [{ x: tub.x, z: tub.z, r: 2.3 }, { x: sink.x, z: sink.z, r: 1.5 }, { x: wc.x, z: wc.z, r: 1.4 }, { x: -7.6, z: 8.0, r: 1.3 }],
    }
  } else {
    // ───── PHÒNG KHÁCH (gian chính, giữ trọn bố cục chuẩn)
    floor('tube', rugCol, 0.2, 0.03, 4.8, 5.8, 0.07, 4.2, 'matte'); floor('torus', '#fff8ef', 0.2, 0.06, 4.8, 5.3, 0.1, 3.8, 'matte'); floor('heart', '#fff8ef', 0.2, 0.07, 4.8, 1.6, 1.5, 0.05, 'matte', -Math.PI / 2)
    prop('guong', x0 + 0.65, 3.5, Math.PI / 2, 2.6, 5.7, 0.9, 5.9, (put) => {
      put('box', GOLD, 0, 0.12, 0, 1.7, 0.2, 0.9, 'metal'); put('tube', GOLD, 0, 2.9, 0, 2.5, 0.24, 4.9, 'metal', Math.PI / 2); put('tube', '#cfe6f5', 0, 2.9, 0.1, 2.2, 0.14, 4.5, 'glass', Math.PI / 2); put('tube', '#fff0de', 0, 2.9, -0.12, 2.2, 0.12, 4.5, 'gloss', Math.PI / 2)
      for (const [x, h] of [[-0.45, 1.6], [-0.15, 0.9]]) put('box', '#ffffff', x, 3.5, 0.175, 0.13, h, 0.02, 'glass', 0, 0, -0.5); for (const q of [-1, 1]) put('heart', ROSE, q * 0.36, 5.45, 0.12, 0.7, 0.66, 0.3, 'gloss', 0, 0, q * 1.45); put('ball', '#ffd0dd', 0, 5.42, 0.22, 0.32, 0.32, 0.32)
    })
    prop('tu-ao', L - 2.1, 0.0, 0, 2.8, 6.2, 1.7, 5, (put) => {
      put('box', '#d9ccff', 0, 2.75, 0, 2.7, 5.3, 1.5); put('box', '#efe8ff', 0, 2.75, -0.74, 2.3, 4.8, 0.08); put('box', '#b9a5f2', 0, 5.5, 0, 2.95, 0.24, 1.7); for (const q of [-1, 1]) { put('box', '#efe8ff', q * 0.65, 2.95, 0.75, 1.2, 4.4, 0.1); put('box', '#d9ccff', q * 0.65, 2.95, 0.81, 0.86, 3.9, 0.05); put('ball', GOLD, q * 0.16, 2.8, 0.88, 0.18, 0.3, 0.18, 'metal'); put('heart', '#fff', q * 0.65, 4.1, 0.86, 0.44, 0.44, 0.08); put('ball', GOLD, q * 1.1, 0.06, 0.5, 0.3, 0.3, 0.3, 'metal') }
      for (const [dx, c] of [[-0.8, '#ffabc4'], [0.1, '#fff0d6'], [0.9, '#a8e5d3']] as const) { put('tube', c, dx, 5.95, 0, 0.72, 0.62, 0.72); put('torus', '#fff', dx, 6.2, 0, 0.76, 0.12, 0.76) }
    })
    const chair = { x: L - 2.3, z: 7.3, yaw: 1.1 }
    prop('ghe', chair.x, chair.z, chair.yaw, 2.7, 2.1, 2.3, 2.6, (put) => {
      put('box', accentCol, 0, 0.32, 0, 2.3, 0.5, 2); put('ball', '#ffc9d9', 0, 0.56, 0.05, 2, 0.36, 1.8); put('box', accentCol, 0, 1, -0.98, 2.4, 1.7, 0.42); for (let i = -1; i <= 1; i++) put('ball', accentCol, i * 0.72, 1.86, -0.98, 0.86, 0.6, 0.5); for (const q of [-1, 1]) { put('pill', accentCol, q * 1.16, 0.78, -0.1, 0.42, 1.9, 0.46, 'gloss', Math.PI / 2); for (const z of [-0.9, 0.8]) put('ball', GOLD, q * 0.9, 0.06, z, 0.22, 0.22, 0.22, 'metal') }
      put('heart', '#fff0de', 0, 1.1, -0.74, 0.6, 0.6, 0.16)
    })
    const nest = { x: R + 1.8, z: 1.4 }
    prop('o', nest.x, nest.z, 0, 2.3, 0.6, 2.1, 1, (put) => { put('tube', '#fff3e0', 0, 0.06, 0, 2.1, 0.12, 1.9, 'matte'); put('torus', '#c9b9ff', 0, 0.22, 0, 2.3, 0.44, 2.1); for (const q of [-1, 1]) put('tip', '#c9b9ff', q * 0.55, 0.62, -0.86, 0.5, 0.56, 0.34) })
    prop('album', R + 2.0, 5.0, 0, 2.2, 2.3, 2.2, 2.8, (put) => {
      put('tube', '#fff8ef', 0, 1.45, 0, 2.1, 0.18, 2.1); put('torus', GOLD, 0, 1.44, 0, 2.16, 0.2, 2.16, 'metal'); put('tube', WOOD, 0, 0.75, 0, 0.34, 1.4, 0.34); put('tube', WOOD, 0, 0.08, 0, 1.3, 0.14, 1.3)
      put('box', '#ff8cae', -0.1, 1.62, 0.1, 1.15, 0.16, 0.86, 'gloss', 0, 0.35); put('box', '#fffdf8', -0.08, 1.62, 0.12, 1.1, 0.1, 0.84, 'matte', 0, 0.35); put('heart', '#fff', -0.1, 1.71, 0.1, 0.4, 0.4, 0.05, 'gloss', -Math.PI / 2, 0.35); put('tube', '#a8e5d3', 0.6, 1.8, -0.5, 0.4, 0.5, 0.4); for (let i = 0; i < 5; i++) put('ball', i % 2 ? '#ffc6d6' : '#fff', 0.6 + Math.sin(i * 1.26) * 0.2, 2.16, -0.5 + Math.cos(i * 1.26) * 0.2, 0.28, 0.28, 0.28)
    })
    prop('gio', R + 2.1, 7.8, 0, 1.5, 1.2, 1.5, 1.6, (put) => { put('cone', '#e8c08e', 0, 0.42, 0, 1.4, 0.84, 1.4, 'matte', Math.PI); put('torus', '#c99b66', 0, 0.82, 0, 1.42, 0.16, 1.42, 'matte'); put('ball', '#a8e5d3', -0.25, 0.95, 0, 0.5, 0.5, 0.5); put('ball', '#ffcf7a', 0.25, 0.98, 0.15, 0.44, 0.44, 0.44); put('star', '#ff9dbb', 0, 1.05, -0.28, 0.5, 0.5, 0.2) })
    // Đồ bày trí mua trong Chợ (Phòng khách)
    if (hasProp('khach-khung')) {
      const lw = on(walls[2].joint)
      lw('box', accentCol, 2.4, 5.2, 0.18, 2.0, 1.55, 0.14)
      lw('box', '#fffdf8', 2.4, 5.2, 0.25, 1.7, 1.25, 0.08)
      lw('heart', '#ff7da8', 2.4, 5.2, 0.32, 0.55, 0.55, 0.08)
    }
    if (hasProp('khach-bong')) {
      prop('decor-khach-bong', R + 3.4, 2.8, 0, 1.4, 4.4, 1.4, 4.5, (put) => {
        for (const [dx, dy, dz, c] of [[0, 3.6, 0, '#ff9ac2'], [-0.45, 3.25, 0.25, '#c5b4ff'], [0.42, 3.35, -0.2, '#a8e5d3']] as const) {
          put('ball', c, dx, dy, dz, 0.72, 0.86, 0.72, 'gloss')
          put('tube', '#fffdf8', dx * 0.5, dy * 0.48, dz * 0.5, 0.04, dy * 0.85, 0.04)
        }
      })
    }
    if (hasProp('khach-tra')) {
      prop('decor-khach-tra', R + 2.0, 5.0, 0, 1.2, 2.4, 1.2, 2.4, (put) => {
        put('tube', '#fff8ef', -0.45, 1.62, -0.45, 0.72, 0.08, 0.72)
        put('tube', '#ffb8d0', -0.58, 1.74, -0.45, 0.26, 0.18, 0.26)
        put('tube', '#a8e5d3', -0.32, 1.74, -0.42, 0.26, 0.18, 0.26)
        put('tube', '#ffe08a', -0.45, 1.9, -0.45, 0.24, 0.16, 0.24)
      })
    }
    if (hasProp('khach-hoa')) {
      prop('decor-khach-hoa', x0 + 1.4, 8.6, 0, 1.6, 3.2, 1.6, 3.3, (put) => {
        put('cone', '#e3b38d', 0, 0.52, 0, 1.1, 1.04, 1.1, 'matte', Math.PI)
        put('tube', '#9c6e54', 0, 1.45, 0, 0.24, 1.35, 0.24, 'matte')
        for (const [dx, dy, dz, r] of [[0, 2.35, 0, 0.86], [-0.52, 2.15, 0.2, 0.64], [0.5, 2.2, -0.18, 0.66], [0.1, 2.75, 0.12, 0.56]]) {
          put('ball', '#ffb3cf', dx, dy, dz, r, r * 0.82, r, 'matte')
        }
      })
    }
    if (hasProp('khach-den')) {
      prop('decor-khach-den', x0 + 1.35, 1.1, 0, 1.4, 4.5, 1.4, 4.6, (put) => {
        put('tube', GOLD, 0, 0.08, 0, 1.05, 0.14, 1.05, 'metal')
        put('tube', GOLD, 0, 1.95, 0, 0.14, 3.7, 0.14, 'metal')
        put('cone', '#ffe79e', 0, 3.85, 0, 1.35, 0.95, 1.35, 'glass')
        put('heart', accentCol, 0, 3.82, 0.56, 0.42, 0.42, 0.14)
      })
    }
    tags.tu = [0, y + 0.9, 0.9]
    doll = { x: L - 1.55, z: 3.7, yaw: 0.32 }
    const party = f.plan.feast?.length ? drawFeast(f.plan.feast, { L, R, x0, x1, z0, z1, high }, on(walls[0].joint), on(walls[2].joint), floor) : []
    spots = {
      dung: { x: doll.x, z: doll.z, yaw: doll.yaw, y: 0 },
      ghe: { x: chair.x + Math.sin(chair.yaw) * 0.28, z: chair.z + Math.cos(chair.yaw) * 0.28, yaw: chair.yaw, y: 0.46 },
      tham: { x: 0.1, z: 4.9, yaw: 0.15, y: 0.04 },
    }
    sunPanel = [R + 0.6, 3.2, 2.5, 2.0]
    ground = {
      spots: { ghe: { x: chair.x + 0.12, z: chair.z + 0.05, y: 0.7, lie: true }, o: { x: nest.x, z: nest.z, y: 0.1, lie: true }, tham: { x: 1.0, z: 4.9, y: 0.06, lie: false }, nang: { x: R + 0.6, z: 3.2, y: 0.03, lie: true } }, hub: { x: 0.2, z: 5.2 },
      bounds: { x0: x0 + 0.9, x1: x1 - 0.7, z0: 1.7, z1: z1 - 0.8 },
      posts: [{ x: doll.x, z: doll.z, r: 1.25 }, { x: R + 2.0, z: 5.0, r: 1.35 }, { x: chair.x, z: chair.z, r: 1.45 }, { x: R + 2.1, z: 7.8, r: 1.1 }, { x: x0 + 0.65, z: 3.5, r: 1 }, ...party],
    }
  }

  const need: Caps = {}; for (const p of rig.pieces) need[p.geo] = (need[p.geo] ?? 0) + 1
  const pile = new Pile(kit, scene, need), glow = new Soft(scene, 18, 0)
  glow.begin()
  if (sunPanel) glow.add('panel', mat(sunPanel[0], y + 0.05, sunPanel[1], sunPanel[2], sunPanel[3], 1, -Math.PI / 2, 0, 0), '#ffe08a', 0.5)
  for (const s of props) glow.add('blob', mat((s.lo[0] + s.hi[0]) / 2, y + 0.02, (s.lo[2] + s.hi[2]) / 2, (s.hi[0] - s.lo[0]) * 1.5, (s.hi[2] - s.lo[2]) * 1.5, 1, -Math.PI / 2), '#8a5a4e', 0.34)
  if (space === 'khach') glow.add('blob', mat(0, y + 0.02, 0.1, f.width * 1.12, 3.2, 1, -Math.PI / 2), '#8a5a4e', 0.34)
  glow.end()

  const hall: Hall = {
    walls, props, ground, box: { x0, x1, z0, z1 }, doll, tags, space, spots,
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
