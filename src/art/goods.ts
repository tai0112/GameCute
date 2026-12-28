import { PRODUCTS, type Product } from '../../shared/market'
import { builder, type Shape } from './models'

const PALE = '#fff8ef', WHITE = '#ffffff', LEAF = '#69bd82', INK = '#4d2f45'
/** Mô hình hàng chợ. Quy cách lớn hơn thì to hơn hoặc nhiều hơn, luôn kèm chữ trên thẻ hàng. */
function make(p: Product): Shape {
  const { add, done } = builder(), c = p.color, k = [0.74, 0.87, 1][p.step], n = p.step
  switch (p.look) {
    case 'carton':
      add('box', c, 0, 0, 0, 32 * k, 48 * k, 26 * k, { main: true }); add('box', PALE, 0, 10 * k, 12 * k, 25 * k, 24 * k, 4, { main: true }); add('cone', c, 0, 46 * k, 0, 33 * k, 13 * k, 26 * k, { main: true }); add('box', WHITE, 0, 58 * k, 0, 24 * k, 6 * k, 5)
      if (p.family === 'suadau') add('heart', '#f0405f', 0, 16 * k, 15 * k, 13 * k, 13 * k, 4); else add('ball', '#ffc93d', 0, 15 * k, 14 * k, 20 * k, 9 * k, 4, { rz: 0.5 })
      add('tube', WHITE, 9 * k, 56 * k, 4, 3, 16 * k, 3, { rz: -0.2 }); break
    case 'cup': for (let i = 0; i <= n; i++) { const x = (i - n / 2) * 19; add('cone', c, x, 0, i % 2 * 5, 20, 24, 20, { rx: Math.PI, main: true }); add('tube', WHITE, x, 23, i % 2 * 5, 22, 5, 22, { main: true }); add('heart', '#ff7fa5', x, 8, 10 + i % 2 * 5, 8, 8, 3) } break
    case 'cheese': for (let i = 0; i <= n; i++) { add('box', i % 2 ? '#ffd86b' : c, 0, i * 13, 0, 46, 12, 30, { main: true }); add('bead', '#e89a1c', -12 + i * 9, 3 + i * 13, 15, 7, 6, 4); add('bead', '#e89a1c', 12 - i * 5, 4 + i * 13, 15, 5, 5, 4) } break
    case 'bun': for (let i = 0; i <= n; i++) {
      const x = n ? (i - n / 2) * 24 : 0, y = 0, z = i % 2 * 6, s = n ? 0.72 : 1
      add('ball', c, x, y, z, 38 * s, 32 * s, 32 * s, { main: true })
      for (const q of [-1, 1]) { if (p.family === 'banhtho') add('ball', c, x + q * 8 * s, y + 24 * s, z, 9 * s, 24 * s, 7 * s, { main: true, rz: -q * 0.15 }); else add('ball', c, x + q * 13 * s, y + 23 * s, z, 13 * s, 13 * s, 9 * s, { main: true }); add('bead', INK, x + q * 6 * s, y + 15 * s, z + 15 * s, 4 * s, 5 * s, 3) }
      add('bead', '#ff9dbb', x, y + 9 * s, z + 15.5 * s, 8 * s, 6 * s, 4)
    } break
    case 'cookie': for (let i = 0; i <= n + 1; i++) { add('tube', i % 2 ? '#e8b06f' : c, (i % 2) * 4 - 2, i * 9, 0, 40, 8.5, 40, { main: true }); if (i === n + 1) for (const [a, b] of [[-9, 4], [6, 8], [2, -8]]) add('bead', '#7a4a32', a, i * 9 + 6, b, 7, 5, 7) } break
    case 'cake': for (let i = 0; i <= n; i++) { const x = (i - n / 2) * 18; add('box', '#fff0d6', x, 0, 0, 17, 14, 30, { main: true }); add('box', c, x, 13, 0, 17, 8, 30, { main: true }); add('box', WHITE, x, 20, 0, 17, 8, 30, { main: true }); add('ball', '#f0405f', x, 27, 4, 10, 10, 10, { main: true }) } break
    case 'fruit': {
      const spots = [[-13, 0, 4], [13, 0, 4], [0, 0, -8], [0, 17, 0], [-13, 15, -8], [13, 15, -8]]
      for (const [x, y, z] of spots.slice(0, 2 + n * 2)) { add('ball', c, x, y, z, 25, 24, 24, { main: true }); add('star', LEAF, x, y + 21, z, 9, 6, 7) }
      break
    }
    case 'berry': add('box', PALE, 0, 0, 0, 44, 14, 32, { main: true }); for (let i = 0; i < 4 + n * 2; i++) { const x = (i % 4 - 1.5) * 11, y = 10 + Math.floor(i / 4) * 11; add('heart', c, x, y, 5 - Math.floor(i / 4) * 5, 14, 15, 11, { main: true }); add('star', LEAF, x, y + 12, 5 - Math.floor(i / 4) * 5, 8, 5, 6) } break
    case 'banana': for (let i = 0; i < 3 + n * 2; i++) add('ball', i % 2 ? c : '#ffe37a', (i - (2 + n * 2) / 2) * 7, 1, i % 2 * 5, 11, 40, 12, { rz: (i - (2 + n * 2) / 2) * -0.13, main: true }); add('tube', '#8a6a35', 0, 36, 0, 9, 8, 9); break
    case 'bottle': add('tube', c, 0, 0, 0, 25 * k, 40 * k, 25 * k, { finish: 'glass', main: true }); add('cone', c, 0, 38 * k, 0, 24 * k, 14 * k, 24 * k, { finish: 'glass', main: true }); add('tube', WHITE, 0, 51 * k, 0, 12 * k, 8 * k, 12 * k, { main: true }); add('tube', PALE, 0, 12 * k, 0, 26 * k, 17 * k, 26 * k, { main: true }); add(p.family === 'nuocsuoi' ? 'star' : 'heart', p.family === 'nuocsuoi' ? '#5aa9e8' : c, 0, 14 * k, 13 * k, 12 * k, 12 * k, 4); break
    case 'can': add('tube', c, 0, 2, 0, 28 * k, 42 * k, 28 * k, { main: true }); add('tube', '#d9dde6', 0, 0, 0, 25 * k, 4, 25 * k, { finish: 'metal' }); add('tube', '#d9dde6', 0, 43 * k, 0, 25 * k, 4, 25 * k, { finish: 'metal', main: true }); add('heart', WHITE, 0, 14 * k, 14 * k, 16 * k, 16 * k, 4); break
    case 'carrot': for (let i = 0; i < 2 + n; i++) { const x = (i - (1 + n) / 2) * 15; add('cone', c, x, 0, i % 2 * 5, 16, 40, 16, { rx: Math.PI, main: true }); add('star', LEAF, x, 37, i % 2 * 5, 17, 17, 9, { main: true }) } break
    case 'potato': for (let i = 0; i < 2 + n; i++) { const [x, y, z, a] = [[-12, 0, 4, 0.2], [12, 0, 4, -0.3], [0, 14, -3, 0.1], [0, 0, -12, 0]][i]; add('ball', i % 2 ? '#cfa35f' : c, x, y, z, 30, 23, 22, { rz: a, main: true }); add('bead', '#a87c40', x + 4, y + 13, z + 10, 4, 3, 3) } break
    case 'tissue': add('box', c, 0, 0, 0, 46 * k, 26 * k, 28 * k, { main: true }); add('box', WHITE, 0, 24 * k, 0, 24 * k, 3, 10 * k); add('cone', WHITE, 0, 25 * k, 0, 22 * k, 20 * k, 8 * k, { rx: Math.PI, main: true }); add('heart', WHITE, 0, 6 * k, 14 * k, 13 * k, 13 * k, 3); break
    case 'soap': for (let i = 0; i <= n; i++) add('box', i % 2 ? '#ffd0e0' : c, 0, i * 15, 0, 42, 14, 28, { main: true }); add('heart', WHITE, 0, n * 15 + 1, 14.5, 11, 11, 3); break
    case 'candle': add('tube', c, 0, 0, 0, 32 * k, 34 * k, 32 * k, { finish: 'glass', main: true }); add('tube', PALE, 0, 32 * k, 0, 28 * k, 5, 28 * k, { main: true }); add('tube', INK, 0, 36 * k, 0, 2.5, 7, 2.5); add('ball', '#ffb23d', 0, 41 * k, 0, 9 * k, 15 * k, 9 * k, { main: true }); add('box', PALE, 0, 8 * k, 15 * k, 20 * k, 16 * k, 4); break
    case 'tote': add('box', c, 0, 0, 0, 38 * k, 40 * k, 13 * k, { main: true }); for (const q of [-1, 1]) add('tube', '#d6ab72', q * 9 * k, 38 * k, 4, 4, 17 * k, 4, { main: true }); add('box', '#d6ab72', 0, 53 * k, 4, 22 * k, 4, 4, { main: true }); add('heart', '#ff7fa5', 0, 12 * k, 7 * k, 16 * k, 16 * k, 3); break
  }
  return done(1.1)
}
export const GOODS = new Map(PRODUCTS.map((p) => [p.id, make(p)]))
