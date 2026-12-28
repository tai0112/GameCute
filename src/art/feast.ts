import type { Put } from './rig'

const PINK = ['#ff9dbb', '#fff3e0', '#c9b9ff', '#ffcf7a', '#a8e5d3'], GOLD = '#f3c069'
/** Khung phòng: mép tủ hai bên, bốn bức tường và độ cao tường. */
export interface Room { L: number; R: number; x0: number; x1: number; z0: number; z1: number; high: number }

/** Bày đúng những món đã có, mỗi món một chỗ cố định nên phòng đầy dần mà không xáo trộn.
 *  `back` và `left` theo hệ của hai bức tường, `floor` theo hệ của phòng. Trả về chỗ Mochi phải đi vòng. */
export function drawFeast(has: number[], { L, R, x0, x1, z0, z1, high }: Room, back: Put, left: Put, floor: Put) {
  const mx = (x0 + x1) / 2, mz = (z0 + z1) / 2, posts: { x: number; z: number; r: number }[] = [], any = (c: number) => has.some((n) => n > 100 + c * 10 && n <= 110 + c * 10)
  const flag = (put: Put, x: number, y: number, s: number, c: string) => { put('heart', c, x, y - s * 0.55, 0.06, s, s * 1.05, 0.07); put('bead', GOLD, x, y, 0.08, s * 0.24, s * 0.24, s * 0.24, 'metal') }
  // Bàn tiệc dựng cùng món đầu tiên cần tới nó.
  const table = { x: -2, z: 7.05 }, top = 1.12
  if (any(2) || any(9)) {
    floor('tube', '#fff8ef', table.x, 1.02, table.z, 2.5, 0.16, 2.1); floor('torus', '#ffc6d6', table.x, 0.98, table.z, 2.54, 0.26, 2.14); floor('tube', '#ffe3ea', table.x, 0.5, table.z, 1.5, 0.95, 1.3, 'matte'); posts.push({ ...table, r: 1.3 })
  }
  if (any(9)) { floor('tube', '#fffaf4', table.x, top + 0.2, table.z, 1.3, 0.4, 1.1); floor('torus', '#ff9dbb', table.x, top + 0.4, table.z, 1.3, 0.14, 1.1); floor('tube', '#ffd6e2', table.x, top + 0.58, table.z, 0.8, 0.36, 0.68); floor('torus', '#fffaf4', table.x, top + 0.76, table.z, 0.8, 0.12, 0.68); floor('heart', '#f0405f', table.x, top + 1, table.z, 0.4, 0.4, 0.16) }
  if (any(10)) posts.push({ x: 1.5, z: 7.1, r: 1.25 })
  for (const n of has) {
    if (n > 300) { const i = n - 301, w = z1 - z0 - 0.6, k = i % 15, row = Math.floor(i / 15); flag(left, (0.5 - k / 14) * w, high - 0.45 - row * 0.95 - Math.sin((k / 14) * Math.PI) * 0.4, 0.42, PINK[(i + row) % 5]); continue }
    if (n <= 20) {
      // Hai chùm bóng: một bên cửa sổ, một bên ghế bành.
      const i = (n - 1) % 10, near = n <= 10, put = near ? back : left, cx = near ? R + 1.5 - mx : mz - 6.9, cy = near ? 7.75 : 6.6, a = i * 2.4, r = 0.36 * Math.sqrt(i), x = cx + Math.cos(a) * r * 1.05, y = cy + Math.sin(a) * r, z = 0.4 + ((i * 5) % 3) * 0.24
      put('ball', PINK[i % 5], x, y, z, 0.62, 0.74, 0.62); put('bead', '#ffffff', x - 0.13, y + 0.19, z + 0.24, 0.13, 0.17, 0.08); put('tip', PINK[i % 5], x, y - 0.38, z, 0.13, 0.12, 0.13); put('tube', '#ffffff', (x + cx) / 2, y / 2 + cy / 2 - 0.95, z, 0.025, 1.25, 0.025, 'matte', 0, 0, Math.atan2(x - cx, 1.6) * -1)
      continue
    }
    const c = Math.floor((n - 101) / 10), k = (n - 101) % 10, t = k / 9
    if (c === 0) flag(back, -(x1 - x0) / 2 + 0.7 + t * (x1 - x0 - 1.4), high - 0.45 - Math.sin(t * Math.PI) * 0.35, 0.72, PINK[k % 5])
    else if (c === 1) { const x = x1 - 0.3, z = 2 + t * 5.9; floor('tube', '#fffaf4', x, 0.4, z, 0.07, 0.8, 0.07); for (const [dx, dy, s] of [[-0.12, 0, 0.42], [0.12, 0.02, 0.42], [0, 0.2, 0.44]]) floor('ball', k % 2 ? '#ffc6d6' : '#cfe2ff', x + dx, 0.88 + dy, z, s, s, s, 'matte') }
    else if (c === 2) { const a = (k / 10) * Math.PI * 2 + 0.3, x = table.x + Math.cos(a) * 1.02, z = table.z + Math.sin(a) * 0.84; floor('tube', '#c98f62', x, top + 0.15, z, 0.24, 0.3, 0.24); floor('tube', '#fff3e0', x, top + 0.3, z, 0.26, 0.09, 0.26); floor('tube', PINK[k % 5], x + 0.03, top + 0.45, z, 0.05, 0.34, 0.05, 'gloss', 0, 0, -0.2) }
    else if (c === 3) { const a = Math.PI * (0.02 + 0.96 * t), x = mz - 3.1 - Math.cos(a) * 1.75, y = 4.3 + Math.sin(a) * 2.35; for (let i = 0; i < 5; i++) left('ball', k % 2 ? '#c9b9ff' : '#ff9dbb', x + Math.sin(i * 1.257) * 0.17, y + Math.cos(i * 1.257) * 0.17, 0.12, 0.25, 0.25, 0.14); left('ball', '#ffcf7a', x, y, 0.2, 0.18, 0.18, 0.14); left('ball', '#a5dcae', x + 0.24, y - 0.2, 0.08, 0.26, 0.15, 0.08, 'gloss', 0, 0, -0.6) }
    else if (c === 4) { const a = (k / 10) * Math.PI * 2, x = 0.2 + Math.cos(a) * 2.75, z = 4.4 + Math.sin(a) * 2; floor('ball', '#ffd6e2', x, 0.05, z, 0.5, 0.14, 0.42); floor('ball', '#fffdf8', x, 0.17, z, 0.24, 0.24, 0.24, 'glass') }
    else if (c === 5) { const low = k > 4, x = R + 1.35 - mx + ((k % 5) - 2) * 0.52, y = low ? 3.05 : 6.86; back('ball', '#a5dcae', x + 0.18, y - 0.14, 0.26, 0.32, 0.18, 0.1); back('ball', k % 2 ? '#ff7f9f' : '#ffb3c8', x, y, 0.36, 0.42, 0.4, 0.32); back('torus', k % 2 ? '#ffb3c8' : '#ff7f9f', x, y, 0.5, 0.26, 0.12, 0.26, 'gloss', Math.PI / 2) }
    // Đàn thiên nga bơi trên gờ nền phía trước, nơi tường hạ thấp không che mất.
    else if (c === 6) { const x = x0 + 0.9 + t * (x1 - x0 - 1.8), z = z1 + 0.52, S = (g: 'ball' | 'tip' | 'pill', col: string, dx: number, y: number, w: number, h: number, d: number, r = 0) => floor(g, col, x + dx * 1.35, y * 1.35 - 0.24, z, w * 1.35, h * 1.35, d * 1.35, 'gloss', 0, 0, r); S('ball', '#ffffff', 0, 0.16, 0.5, 0.32, 0.34); S('tip', '#ffffff', -0.24, 0.28, 0.18, 0.24, 0.16, 0.7); S('pill', '#ffffff', 0.19, 0.38, 0.12, 0.42, 0.12); S('ball', '#ffffff', 0.23, 0.59, 0.19, 0.17, 0.17); S('tip', '#ffb45e', 0.35, 0.57, 0.07, 0.12, 0.07, -1.57) }
    else if (c === 7) { const x = x0 + 0.5 + t * (L - x0 - 0.7) - mx, y = high - 1.35 - [0, 0.75, 0.25, 1, 0.4, 0.9, 0.1, 0.65, 0.3, 0.8][k]; back('tube', '#fffaf4', x, (y + high) / 2, 0.16, 0.025, high - y, 0.025, 'matte'); back('star', k % 3 ? '#ffcf7a' : '#fff0b8', x, y, 0.18, 0.5, 0.5, 0.14) }
    else if (c === 8) { const x = (0.5 - t) * (z1 - z0 - 1.2), h = k % 2 ? 0.62 : 0.95; left('tip', ['#bfe6ff', '#d9ccff', '#ffd0e2'][k % 3], x, high + 0.12 + h / 2, -0.12, 0.36, h, 0.32, 'glass'); left('tip', '#ffffff', x + 0.2, high + 0.28, -0.08, 0.18, 0.34, 0.18, 'glass') }
    else if (c === 9) { const a = (k / 10) * Math.PI * 2, x = table.x + Math.cos(a) * 0.52, z = table.z + Math.sin(a) * 0.44; floor('tube', PINK[k % 5], x, top + 0.58, z, 0.07, 0.34, 0.07); floor('tip', '#ffc24a', x, top + 0.83, z, 0.09, 0.17, 0.09) }
    else { const row = k < 4 ? 0 : k < 7 ? 1 : k < 9 ? 2 : 3, i = k - [0, 4, 7, 9][row], x = 1.5 + (i - (3 - row) / 2) * 0.62, y = 0.29 + row * 0.56; floor('box', PINK[(k * 2) % 5], x, y, 7.1, 0.56, 0.54, 0.56); floor('box', PINK[(k * 2 + 1) % 5], x, y, 7.1, 0.13, 0.56, 0.58); if (row === 3 || i === 0 || i === 3 - row) for (const q of [-1, 1]) floor('heart', PINK[(k * 2 + 1) % 5], x + q * 0.12, y + 0.34, 7.1, 0.22, 0.2, 0.1, 'gloss', 0, 0, q * 1.4) }
  }
  return posts
}
