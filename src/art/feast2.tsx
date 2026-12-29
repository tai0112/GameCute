import { blend } from './frame'
import { INK } from './base'
import { draft } from './draft'
import { trophy } from './feast'

/** Món tiệc trong tranh phòng 2D. Mỗi mã một món, một chỗ cố định theo khổ phòng, nên cùng danh sách thì hai chế độ có đúng cùng số món. */
const PINK = ['#ff9dbb', '#fff3e0', '#c9b9ff', '#ffcf7a', '#a8e5d3'], line = { stroke: INK, strokeWidth: 1.5, strokeLinejoin: 'round', strokeLinecap: 'round' } as const
const HEART = 'M0 14C-20 1 -16 -13 -8 -13 -3 -13 0 -8 0 -8S3 -13 8 -13C16 -13 20 1 0 14Z'
type XY = [number, number]
export interface Spots { w: number; floor: number; h: number; /** Tâm mặt bàn tiệc, chồng quà, thảm và gương. */ table: XY; gifts: XY; /** Cỡ chồng quà. */ pack: number; rug: [number, number, number, number]; mirror: [number, number, number, number]; /** Hai chùm bóng. */ balls: [XY, XY]; /** Dải hoa hồng. */ roses: XY; stars: [number, number, number]; /** Giữa kệ kỷ vật, và số điểm ảnh của một đơn vị cảnh. */ prizes: [number, number, number] }
const P = ({ x, y, s = 1, r = 0, children }: { x: number; y: number; s?: number; r?: number; children: React.ReactNode }) => <g transform={`translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${r}) scale(${s})`}>{children}</g>
const any = (has: number[], c: number) => has.some((n) => n > 100 + c * 10 && n <= 110 + c * 10)

/** Phần treo tường, vẽ trước đồ đạc. */
export function FeastWall({ has, at }: { has: number[]; at: Spots }) {
  const { w, floor } = at, [px, py, ps] = at.prizes, out = has.map((n) => {
    if (n > 400) { const i = n - 401; return <g key={n} transform={`translate(${px + ((i % 4) - 1.5) * 0.75 * ps} ${py + Math.floor(i / 4) * 0.85 * ps}) scale(${ps})`} dangerouslySetInnerHTML={{ __html: draft((put) => trophy(i, put, 0, 0, 0)) }} /> }
    if (n > 300) { const i = n - 301, k = i % 15, row = Math.floor(i / 15), t = k / 14; return <P key={n} x={14 + t * (w - 28)} y={(row ? 47 : 28) + Math.sin(t * Math.PI) * 9} s={0.62}><path d="M-11 -10H11L0 16Z" fill={PINK[(i + row) % 5]} {...line} /></P> }
    if (n <= 20) { const i = (n - 1) % 10, [cx, cy] = at.balls[n <= 10 ? 0 : 1], a = i * 2.4, r = 14 * Math.sqrt(i), x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r; return <g key={n}><path d={`M${x} ${y + 15}Q${(x + cx) / 2} ${cy + 50} ${cx} ${cy + 84}`} fill="none" stroke={INK} strokeWidth=".9" opacity=".5" /><P x={x} y={y}><path d="M0 16L-4 21H4Z" fill={PINK[i % 5]} {...line} /><ellipse rx="14" ry="17" fill={PINK[i % 5]} {...line} /><ellipse cx="-5" cy="-7" rx="2.8" ry="4.6" fill="#fff" opacity=".8" transform="rotate(24 -5 -7)" /></P></g> }
    const c = Math.floor((n - 101) / 10), k = (n - 101) % 10, t = k / 9
    if (c === 0) return <P key={n} x={18 + t * (w - 36)} y={12 + Math.sin(t * Math.PI) * 10} s={0.82}><path d={HEART} fill={PINK[k % 5]} {...line} /><circle cy="-10" r="2.6" fill="#f3c069" {...line} strokeWidth="1" /></P>
    if (c === 3) { const [mx, my, rx, ry] = at.mirror, a = Math.PI * (1.04 + 0.92 * t); return <P key={n} x={mx + Math.cos(a) * rx} y={my + Math.sin(a) * ry} s={0.8}><Bloom c={k % 2 ? '#c9b9ff' : '#ff9dbb'} /></P> }
    if (c === 5) return <P key={n} x={at.roses[0] + (k % 5) * 19} y={at.roses[1] + (k > 4 ? 19 : 0)} s={0.86}><Rose c={k % 2 ? '#ff7f9f' : '#ffb3c8'} /></P>
    if (c === 7) { const [x0, x1, top] = at.stars, y = top + [0, 34, 12, 46, 20, 40, 5, 30, 14, 36][k], x = x0 + t * (x1 - x0); return <g key={n}><path d={`M${x} 0V${y}`} stroke="#fffaf4" strokeWidth="1.6" /><P x={x} y={y}><path d="M0 -10L3 -3.4L10 -3L4.6 1.6L6.4 8.6L0 4.8L-6.4 8.6L-4.6 1.6L-10 -3L-3 -3.4Z" fill={k % 3 ? '#ffcf7a' : '#fff0b8'} {...line} /></P></g> }
    if (c === 8) { const x = 20 + t * (w - 40), h = k % 2 ? 20 : 30, col = ['#bfe6ff', '#d9ccff', '#ffd0e2'][k % 3]; return <P key={n} x={x} y={floor - 4}><path d={`M-8 0V${-h * 0.6}L0 ${-h}L8 ${-h * 0.6}V0Z`} fill={col} {...line} /><path d={`M0 ${-h}V0M-8 ${-h * 0.6}L0 ${-h * 0.46}L8 ${-h * 0.6}`} fill="none" stroke="#fff" strokeWidth="1.4" opacity=".9" /></P> }
    return null
  })
  return <g className="feast2">{has.some((n) => n > 400) && [0, 0.85, 1.7].map((d) => <g key={d}><rect x={px - 1.55 * ps} y={py + d * ps} width={3.1 * ps} height={0.14 * ps + 1} rx="2" fill="#fffaf4" {...line} /></g>)}{out}</g>
}
/** Phần đứng trên sàn, vẽ sau đồ đạc. */
export function FeastFloor({ has, at }: { has: number[]; at: Spots }) {
  const { w, h } = at, [tx, ty] = at.table, cake = any(has, 9), rest = has.map((n) => {
    if (n <= 100 || n > 300) return null
    const c = Math.floor((n - 101) / 10), k = (n - 101) % 10, t = k / 9
    if (c === 1) { const left = k < 5, i = k % 5, x = left ? 10 + i * 7 : w - 10 - i * 7, y = at.floor + 24 + i * 15; return <P key={n} x={x} y={y} s={0.72}><path d="M0 0V26" stroke="#fffaf4" strokeWidth="4" /><path d="M0 0V26" stroke={INK} strokeWidth=".8" opacity=".5" /><path d="M-13 2C-20 -6 -12 -15 -6 -13 -4 -22 9 -21 8 -12 18 -12 18 2 9 3 5 9 -8 9 -13 2Z" fill={k % 2 ? '#ffc6d6' : '#cfe2ff'} {...line} /></P> }
    if (c === 2) { const a = (k / 10) * Math.PI * 2 + 0.3; return { z: Math.sin(a), el: <P key={n} x={tx + Math.cos(a) * 49} y={ty + Math.sin(a) * 13} s={0.62}><path d="M4 -25L8 -40" stroke={PINK[k % 5]} strokeWidth="3.4" strokeLinecap="round" /><path d="M-9 -24H9L6 0H-6Z" fill="#d9a477" {...line} /><path d="M-10 -24Q0 -35 10 -24Z" fill="#fff3e0" {...line} /></P> } }
    if (c === 4) { const a = (k / 10) * Math.PI * 2, [rx, ry, rw, rh] = at.rug; return <P key={n} x={rx + Math.cos(a) * rw * 0.84} y={ry + Math.sin(a) * rh * 0.78} s={0.7}><path d="M-12 2Q-10 -8 0 -8T12 2Q0 9 -12 2Z" fill="#ffd6e2" {...line} /><circle cy="-5" r="5" fill="#fffdf8" {...line} strokeWidth="1.1" /><circle cx="-1.6" cy="-6.6" r="1.4" fill="#fff" /></P> }
    if (c === 6) return <P key={n} x={22 + t * (w - 44)} y={h - 12} s={0.78}><path d="M-15 0Q-19 -13 -9 -14Q-1 -13 6 -9Q8 -20 5 -25Q4 -33 12 -32Q17 -30 14 -23Q15 -8 12 -2Q8 4 -8 4Q-14 3 -15 0Z" fill="#fff" {...line} /><path d="M15 -30L22 -27L15 -25Z" fill="#ffb45e" {...line} strokeWidth="1" /><circle cx="11" cy="-28" r="1.3" fill={INK} /><path d="M-10 -8Q-2 -10 3 -4Q-3 1 -9 -2" fill="none" stroke="#cdbfe0" strokeWidth="1.5" /></P>
    if (c === 9) { const a = (k / 10) * Math.PI * 2; return { z: Math.sin(a) + 3, el: <P key={n} x={tx + Math.cos(a) * 17} y={ty - 42 + Math.sin(a) * 4.5}><path d="M0 -12V0" stroke={PINK[k % 5]} strokeWidth="3.4" /><path d="M0 -20Q4 -14 0 -12Q-4 -14 0 -20Z" fill="#ffc24a" stroke={INK} strokeWidth=".8" /></P> } }
    if (c === 10) { const row = k < 4 ? 0 : k < 7 ? 1 : k < 9 ? 2 : 3, i = k - [0, 4, 7, 9][row], x = at.gifts[0] + (i - (3 - row) / 2) * 21 * at.pack, y = at.gifts[1] - row * 19 * at.pack, b = PINK[(k * 2) % 5], r = PINK[(k * 2 + 1) % 5]; return <P key={n} x={x} y={y} s={at.pack}><rect x="-10" y="-18" width="20" height="18" rx="2.5" fill={b} {...line} /><path d="M0 -18V0M-10 -10H10" stroke={blend(r, '#8a3457', 0.15)} strokeWidth="3.2" />{(row === 3 || i === 0 || i === 3 - row) && <path d="M0 -18Q-9 -27 -8 -19Q-6 -16 0 -18Q9 -27 8 -19Q6 -16 0 -18Z" fill={r} {...line} strokeWidth="1.1" />}</P> }
    return null
  })
  type Top = { z: number; el: React.ReactElement }
  const tops = rest.filter((v): v is Top => !!v && 'z' in v), low = rest.filter((v) => !v || !('z' in v)) as React.ReactNode[], tier = (y: number, rw: number, hh: number, c: string) => <><path d={`M${-rw} ${y}V${y - hh}H${rw}V${y}Q0 ${y + rw * 0.42} ${-rw} ${y}Z`} fill={c} {...line} /><ellipse cy={y - hh} rx={rw} ry={rw * 0.27} fill="#fffaf4" {...line} /><path d={`M${-rw} ${y - hh}q${rw / 6} ${rw * 0.36} ${rw / 3} ${rw * 0.12}t${rw / 3} ${rw * 0.1}t${rw / 3} ${-rw * 0.06}t${rw / 3} ${-rw * 0.02}t${rw / 3} ${-rw * 0.14}`} fill="none" stroke="#ff9dbb" strokeWidth="2.6" strokeLinecap="round" /></>
  return (
    <g className="feast2">{low}
      {(cake || any(has, 2)) && <P x={tx} y={ty}><ellipse cy="50" rx="44" ry="9" fill={INK} opacity=".14" /><path d="M-60 0Q-54 34 -46 50Q0 60 46 50Q54 34 60 0Z" fill="#ffe3ea" {...line} /><path d="M-36 14L-32 50M0 17V54M36 14L32 50" stroke="#ff9dbb" strokeWidth="1.4" opacity=".6" /><ellipse rx="62" ry="18" fill="#fff8ef" {...line} /></P>}
      {tops.filter((v) => v.z < 0).map((v) => v.el)}
      {cake && <P x={tx} y={ty}>{tier(2, 33, 17, '#ffd6e2')}{tier(-16, 22, 26, '#fffaf4')}</P>}
      {tops.filter((v) => v.z >= 0).sort((a, b) => a.z - b.z).map((v) => v.el)}
    </g>
  )
}
const Bloom = ({ c }: { c: string }) => <g><ellipse cx="11" cy="9" rx="8" ry="4.400" fill="#a5dcae" {...line} strokeWidth="1" transform="rotate(34 11 9)" />{[0, 72, 144, 216, 288].map((a) => <ellipse key={a} cy="-7" rx="5" ry="6" fill={c} {...line} strokeWidth="1.1" transform={`rotate(${a})`} />)}<circle r="4" fill="#ffcf7a" {...line} strokeWidth="1" /></g>
const Rose = ({ c }: { c: string }) => <g><path d="M4 7Q15 5 15 14Q6 15 4 7Z" fill="#a5dcae" {...line} strokeWidth="1" /><circle r="10" fill={c} {...line} strokeWidth="1.2" /><path d="M-5 2Q-6 -6 1 -6Q7 -4 4 1Q1 4 -1 0M-9 3Q-2 10 7 5" fill="none" stroke={INK} strokeWidth="1.1" opacity=".65" /></g>
