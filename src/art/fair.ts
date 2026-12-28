import { fairOf, NODES, ZONES, type Fair, type Place, type ZoneId } from '../../shared/market'
import type { V3 } from '../engine/orbit'
import { blend } from './frame'
import { GOODS } from './goods'
import type { Finish, Geo, Shape } from './models'
import type { Put } from './rig'

/** Bản vẽ khu chợ, dùng chung cho cảnh 3D và bản đồ 2D nên hai chế độ có đúng cùng quầy, cùng lối đi. */
/** Góc mặc định giữ nguyên như bản cũ. */
export const TILT = 0.92, STAND_W = 2.5, SIZE = 0.37
/** Tâm quầy hàng, nằm sát chỗ đứng của khu. */
export const stand = (z: Place) => { const [x, y] = NODES[z]; return { x: Math.sign(x) * (Math.abs(x) + 1.65), z: y - 0.25 } }
export const turnTo = (z: Place) => (z === 'quay' ? 0 : z === 'cua' ? 1.1 : Math.sign(NODES[z][0]) * 1.02)

/** Đội hình khi cùng đi một lối, và chỗ đứng khi nhiều bạn ở cùng một nơi. Chỉ là hình vẽ, không đổi quyền lấy hàng. */
export const LANE = [[-0.3, 0.34], [0.34, 0.3], [-0.34, -0.36], [0.3, -0.4]] as const
export function spread(z: Place, i: number, n: number): [number, number] {
  if (z === 'cua') return [[-0.35, -0.75], [0.65, -0.62], [-0.3, 0.42], [0.72, 0.5]][i] as [number, number]
  if (z === 'quay') return [(i - (n - 1) / 2) * 0.86, -0.1]
  return n < 2 ? [0, 0] : [i % 2 ? -Math.sign(NODES[z][0]) * 0.86 : Math.sign(NODES[z][0]) * 0.05, (i - (n - 1) / 2) * 0.68]
}

export interface Stall { sku: string; zone: ZoneId; lo: V3; hi: V3 }
/** Vệt bóng và ô thảm nằm trên mặt đất. */
type Ground = (kind: 'blob' | 'panel', x: number, y: number, z: number, w: number, h: number, c: string, k: number) => void
export function drawFair(f: Fair, draw: Put, soft: Ground) {
    const zones = f.zones, goods: Stall[] = []
    const rows = zones.length / 2, back = Math.min(...zones.map((z) => NODES[z][1])) - 2.2
    const depth = 6.6 - back, mid = (6.6 + back) / 2
    const put = (g: Geo, c: string, x: number, y: number, z: number, w: number, h: number, d: number, fin: Finish = 'gloss', rx = 0, rz = 0, ry = 0) => draw(g, c, x, y, z, w, h, d, fin, rx, ry, rz)
    /** Một mô hình hàng đặt ở (x, y, z), phóng k lần. */
    const model = (g: Shape, x: number, y: number, z: number, k: number) => { for (const p of g.parts) draw(p.geo, p.color, x + p.at[0] * k, y + p.at[1] * k, z + p.at[2] * k, p.size[0] * k, p.size[1] * k, p.size[2] * k, p.finish, p.rx, 0, p.rz) }
    // Mỗi cỡ chợ một mặt bằng: cỏ của chợ nhỏ, gạch phố lên đèn, sàn sáng của siêu thị. Mỗi màn một màu cờ và đồ trang trí.
    const look = fairOf(f.level), size = f.level <= 10 ? 0 : f.level <= 20 ? 1 : 2, step = f.level - 1, tint = (c: string, k: number) => blend(c, look.flag[0], k), field = tint(['#dff0d8', '#e3daf2', '#dcebf5'][size], 0.3), lane = tint(['#ffe0cf', '#ead2de', '#d8e8f3'][size], 0.35)
    const sky = tint(['#e4f5e6', '#ece4f8', '#e6f1f9'][size], 0.3)
    put('slab', field, 0, -0.35, mid, 90, 0.2, 90, 'matte')
    put('box', ['#fff3e4', '#f6e6da', '#fafcff'][size], 0, -0.2, mid + 0.1, 9.6, 0.36, depth + 0.6, 'matte')
    // Lối đi giữa thông thoáng và các nhánh vào khu.
    // Lối giữa đổi kiểu lát theo màn: dải liền, đá tròn, ô bàn cờ, vạch ngang.
    const long = 7.2 - back, way = step % 4
    if (way === 0) put('slab', lane, 0, -0.01, (back + 7.4) / 2, 1.5, 0.05, long, 'matte')
    else for (let i = 0, n = Math.round(long / 0.8); i < n; i++) {
      const z = back + 0.5 + (i * long) / n
      if (way === 1) put('tube', lane, (i % 2 ? 1 : -1) * 0.24, -0.01, z, 1.05, 0.05, 0.72, 'matte')
      else if (way === 2) for (const q of [-1, 1]) put('box', (i + q) % 4 === 1 || (i + q) % 4 === -1 ? lane : '#fffaf4', q * 0.38, -0.005, z, 0.74, 0.05, 0.76, 'matte')
      else put('slab', lane, 0, -0.01, z, 1.6, 0.05, 0.46, 'matte')
    }
    // Tượng món chủ đề: chợ nhỏ đứng ở góc còn trống, chợ lớn đứng cuối lối đi, nên không che quầy nào.
    const cast = look.hero.split(' ').map((h) => GOODS.get(h.replace(':', '-'))!), spot = size ? { x: 0, z: back + 0.75 } : { x: 3.1, z: -2.3 }, room3 = (size ? 3.5 : 2.7) / cast.length
    soft('blob', spot.x, 0.02, spot.z, 4, 2.4, '#8a5a4e', 0.3)
    put('tube', '#fffaf4', spot.x, 0.12, spot.z, size ? 3.6 : 2.9, 0.26, 1.7); put('torus', look.flag[0], spot.x, 0.2, spot.z, size ? 3.6 : 2.9, 0.2, 1.7)
    cast.forEach((g, i) => {
      const k = Math.min((room3 * 0.94) / g.w, 2.1 / g.h, 2.9); model(g, spot.x + (i - (cast.length - 1) / 2) * room3, 0.25, spot.z + (cast.length > 2 && i === 1 ? 0.22 : 0), k)
    })
    for (const z of zones) { const [x, y] = NODES[z]; put('slab', '#ffe9dc', x / 2 + Math.sign(x) * 0.3, -0.01, y, 1.6, 0.045, 1.2, 'matte') }
    put('slab', '#ffe9dc', -1.6, -0.01, 4.5, 3.2, 0.045, 1.2, 'matte')
    for (const zone of f.zones) {
      const { x, z } = stand(zone), color = ZONES[zone].color, list = f.shelves[zone]!, cols = list.length > 4 ? 3 : 2
      soft('blob', x, 0.02, z + 0.1, STAND_W * 1.35, 2.7, '#8a5a4e', 0.35)
      put('box', '#ffeedd', x, 0.36, z, STAND_W, 0.72, 1.5); put('box', color, x, 0.36, z + 0.76, STAND_W - 0.2, 0.5, 0.08); put('heart', '#fffaf4', x, 0.36, z + 0.82, 0.3, 0.3, 0.06)
      // Hông và lưng quầy cũng được trang trí để xoay ra sau vẫn đẹp.
      for (const q of [-1, 1]) put('box', color, x + q * (STAND_W / 2 + 0.01), 0.36, z, 0.06, 0.5, 1.3)
      put('box', color, x, 0.62, z - 0.78, STAND_W - 0.2, 0.98, 0.08); put('heart', '#fffaf4', x, 0.66, z - 0.84, 0.42, 0.42, 0.08, 'gloss', 0, 0, Math.PI); for (const q of [-0.75, 0.75]) put('bead', '#fffaf4', x + q, 0.66, z - 0.83, 0.16, 0.16, 0.06)
      put('box', '#fff8ef', x, 0.74, z + 0.3, STAND_W + 0.06, 0.08, 0.95); put('box', '#ffeedd', x, 0.95, z - 0.45, STAND_W, 0.6, 0.62); put('box', '#fff8ef', x, 1.27, z - 0.45, STAND_W + 0.06, 0.08, 0.7)
      // Mái sọc thấp phía sau, không che hàng.
      for (let i = 0; i < 6; i++) { const c = i % 2 ? '#fffaf4' : color, ax = x + (i - 2.5) * 0.42, cut = step % 3; if (cut === 0) put('ball', c, ax, 1.52, z - 0.95, 0.46, 0.34, 0.6); else if (cut === 1) put('slab', c, ax, 1.54, z - 0.95, 0.42, 0.12, 0.72, 'gloss', 0.35); else put('cone', c, ax, 1.62, z - 0.95, 0.46, 0.5, 0.56) }
      for (const q of [-1, 1]) put('tube', '#f3c069', x + q * 1.16, 0.8, z - 0.95, 0.08, 1.6, 0.08, 'metal')
      list.forEach((sku, i) => {
        const g = GOODS.get(sku)!, row = Math.floor(i / cols), k = 0.68 / Math.max(0.8, g.w), at: V3 = [x + (i % cols - (cols - 1) / 2) * (STAND_W / cols), row ? 0.79 : 1.31, row ? z + 0.36 : z - 0.42], w = Math.max(0.3, (g.w * k) / 2), d = Math.max(0.26, (g.d * k) / 2)
        goods.push({ sku, zone, lo: [at[0] - w, at[1] - 0.04, at[2] - d], hi: [at[0] + w, at[1] + Math.max(0.5, g.h * k), at[2] + d] })
        model(g, ...at, k)
      })
    }
    // Quầy thu ngân ở dưới giữa, cửa vào bên trái.
    soft('blob', 0, 0.02, 6, 4, 1.9, '#8a5a4e', 0.35)
    put('box', '#ffd3de', 0, 0.42, 6, 3, 0.84, 0.95); put('box', '#fff8ef', 0, 0.88, 6, 3.16, 0.12, 1.1); for (const s of [-1, 1]) { put('heart', '#ff7fa5', 0, 0.4, 6 + s * 0.5, 0.5, 0.5, 0.1, 'gloss', 0, 0, s < 0 ? Math.PI : 0); put('box', '#ffeef3', s * 0.95, 0.42, 6 + 0.49, 0.6, 0.44, 0.04); put('box', '#ffeef3', s * 0.95, 0.42, 6 - 0.49, 0.6, 0.44, 0.04) }
    put('box', '#c9b3f5', -0.95, 1.14, 5.95, 0.6, 0.44, 0.5); put('box', '#fffaf4', -0.95, 1.42, 5.9, 0.5, 0.3, 0.1); put('tube', '#f3c069', 1.2, 1.0, 6.1, 0.3, 0.14, 0.3, 'metal')
    put('box', '#ffc77a', -4.1, 0.7, 5.4, 0.2, 1.5, 1.7); for (const s of [-1, 1]) put('box', '#fff6e8', -4.1 + s * 0.12, 0.62, 5.4, 0.08, 1.1, 1.2)
    soft('panel', -3.2, 0.03, 5.4, 1.3, 1.3, '#ff9dbb', 0.5)
    for (let i = 0; i <= rows; i++) for (const s of [-1, 1]) { const z = back + 0.6 + i * 2.8, x = s * 4.55; put('tube', '#f3dcb8', x, 0.16, z, 0.42, 0.32, 0.42); put('ball', '#8fd0a0', x, 0.55, z, 0.62, 0.66, 0.62); for (const q of [-1, 1]) put('bead', '#ff9dbb', x + q * 0.1, 0.8, z + q * 0.2, 0.14, 0.14, 0.14) }
    // Dây cờ hai bên lối và đồ trang trí trên cột, đặt ngoài lối đi nên không che hàng.
    for (const s of [-1, 1]) {
      const n = Math.round(depth / 1.15)
      for (let i = 0; i < n; i++) put('cone', look.flag[i % 2], s * 4.86, 1.62 - Math.sin((i % 3) * 1.05) * 0.1, back + 0.7 + i * 1.15, 0.42, 0.4, 0.1, 'matte', Math.PI, 0, Math.PI / 2)
      for (let i = 0; i <= rows; i++) {
        const z = back + 0.6 + i * 2.8, x = s * 4.86; put('tube', '#f3c069', x, 0.95, z, 0.09, 1.9, 0.09, 'metal')
        for (let k = 0; k < (look.deco === 'bong' ? 3 : 1); k++) { const c = look.flag[(i + k) % 2], y = 2.12 + k * 0.16, dx = (k - 1) * 0.3; if (look.deco === 'bong') put('ball', k === 1 ? '#fffaf4' : c, x, y, z + dx, 0.42, 0.5, 0.42); else if (look.deco === 'long') { put('tube', c, x, y, z, 0.46, 0.44, 0.46); put('ball', '#ffe7a0', x, y - 0.02, z, 0.36, 0.52, 0.36, 'metal') } else if (look.deco === 'hoa') { for (let q = 0; q < 5; q++) put('ball', c, x, y + Math.sin(q * 1.257) * 0.19, z + Math.cos(q * 1.257) * 0.19, 0.18, 0.27, 0.27); put('ball', '#ffd86b', x, y, z, 0.24, 0.2, 0.2) } else put(look.deco === 'sao' ? 'star' : 'heart', c, x, y, z, 0.56, 0.56, 0.18, 'gloss', 0, 0, Math.PI / 4) }
      }
    }
    return { goods, depth, mid, back, sky }
}
