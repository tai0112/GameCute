import type { ReactNode } from 'react'
import { FASHIONS, type Fashion, type Motif, type Slot } from '../data/fashion'
import type { Outfit } from '../engine/outfit'
import type { Backdrop } from '../engine/save'
import { INK, line, thin } from './base'
import { Emblem, heartPath, star } from './Cosmetic'

/** Khung vẽ chung 240 × 390. Mọi lớp quần áo dùng cùng mốc cơ thể này. */
export const PW = 240
export const PH = 390
const SKIN = '#FFE2D2'

function Mark({ m, x, y, s = 1, c }: { m: Motif; x: number; y: number; s?: number; c: string }) {
  if (m === 'dau') return <Emblem theme="dau" x={x} y={y} s={s} />
  if (m === 'tho') return <Emblem theme="banh" x={x} y={y} s={s * 1.15} />
  let art: ReactNode
  if (m === 'anhdao') art = <><path d="M-4 3 Q-2 -6 3 -8 Q3 -2 4 4" fill="none" stroke="#7CB98A" strokeWidth={1.6} /><circle cx={-4} cy={5} r={3.6} fill="#EF5A74" stroke={INK} /><circle cx={4} cy={6} r={3.6} fill="#EF5A74" stroke={INK} /></>
  else if (m === 'hoa') art = <>{[0, 72, 144, 216, 288].map((a) => <circle key={a} cy={-4} r={3} fill="#FF9DBB" transform={`rotate(${a})`} />)}<circle r={2.4} fill="#FFE08A" /></>
  else if (m === 'sao') art = <path d={star(5.5)} fill="#FFE9A8" />
  else if (m === 'mua') art = <path d="M0 -7 Q6 1 0 5 Q-6 1 0 -7Z" fill="#6FB2EA" stroke="#FFF" />
  else if (m === 'tim') art = <path d={heartPath(10)} fill={c} />
  else if (m === 'cham') art = <circle r={2.6} fill="#FFF" />
  else return null
  return <g transform={`translate(${x} ${y}) scale(${s})`}>{art}</g>
}
const Marks = ({ f, at, s }: { f: Fashion; at: [number, number][]; s?: number }) => <>{at.map(([x, y]) => <Mark key={`${x},${y}`} m={f.motif} x={x} y={y} s={s} c={f.trim === '#FFFFFF' ? '#FFABC4' : f.trim} />)}</>

/** Vải ca-rô đỏ trắng, tự mang theo mẫu lặp nên ảnh xuất ra vẫn đủ. */
const Caro = ({ c }: { c: string }) => <defs><pattern id={'caro' + c.slice(1)} width="14" height="14" patternUnits="userSpaceOnUse"><rect width="14" height="14" fill="#FFF6EE" /><rect width="7" height="14" fill={c} opacity=".45" /><rect width="14" height="7" fill={c} opacity=".45" /></pattern></defs>
const caro = (c: string) => `url(#caro${c.slice(1)})`
const Bow = ({ x, y, s = 1, c, r = 0 }: { x: number; y: number; s?: number; c: string; r?: number }) => <g transform={`translate(${x} ${y}) rotate(${r}) scale(${s})`}><path d="M-3 3 L-9 16 L-2 13Z M3 3 L9 16 L2 13Z M0 0 L-15 -9 Q-19 0 -15 9Z M0 0 L15 -9 Q19 0 15 9Z" fill={c} {...thin} /><circle r={3.6} fill={c} {...thin} /></g>
const Daisy = ({ x, y, s = 1 }: { x: number; y: number; s?: number }) => <g transform={`translate(${x} ${y}) scale(${s})`}>{[0, 60, 120, 180, 240, 300].map((a) => <ellipse key={a} cy={-6} rx={3.4} ry={5} fill="#FFF" stroke={INK} strokeWidth={0.9} transform={`rotate(${a})`} />)}<circle r={3.6} fill="#F5C443" stroke={INK} strokeWidth={0.9} /></g>
/** Mép vải lượn sóng dọc theo một đường cong đều. */
const frill = (x0: number, x1: number, y: number, dip: number, n: number, h: number) => { const w = (x1 - x0) / n, at = (i: number) => y + dip * (1 - ((i / n) * 2 - 1) ** 2); let d = `M${x0} ${at(0) - h} `; for (let i = 0; i <= n; i++) d += `L${(x0 + i * w).toFixed(1)} ${(at(i) - h).toFixed(1)} `; d += `L${x1} ${at(n)} `; for (let i = n; i > 0; i--) d += `Q${(x0 + (i - 0.5) * w).toFixed(1)} ${(at(i - 0.5) + h * 0.7).toFixed(1)} ${(x0 + (i - 1) * w).toFixed(1)} ${at(i - 1).toFixed(1)} `; return d + 'Z' }

function HairBack({ f }: { f: Fashion }) {
  const p = { fill: f.color, ...line }
  switch (f.cut) {
    case 'dai': return <path d="M74 84 Q56 150 62 226 Q66 244 84 240 Q96 250 120 246 Q144 250 156 240 Q174 244 178 226 Q184 150 166 84Z" {...p} />
    case 'bim': return <path d="M76 84 Q68 120 82 138 H158 Q172 120 164 84Z" {...p} />
    case 'bui': return <><circle cx={82} cy={50} r={21} {...p} /><circle cx={158} cy={50} r={21} {...p} /><path d="M72 50 q8 -10 18 -4 M150 46 q10 -4 16 6" fill="none" stroke={f.trim} strokeWidth={3} strokeLinecap="round" /><path d="M76 84 Q70 124 86 134 H154 Q170 124 164 84Z" {...p} /></>
    case 'bob': return <path d="M74 80 Q58 134 74 150 Q92 158 104 146 H136 Q148 158 166 150 Q182 134 166 80Z" {...p} />
    case 'duoi': return <><path d="M146 46 Q190 30 204 74 Q216 130 188 188 Q184 160 170 150 Q178 100 150 70Z" {...p} /><path d="M186 70 Q194 110 186 146" fill="none" stroke="#FFF" opacity={0.35} strokeWidth={4} strokeLinecap="round" /><path d="M76 84 Q70 122 86 132 H154 Q170 122 164 84Z" {...p} /></>
    case 'dautay': return <>{[1, -1].map((q) => <g key={q} transform={q < 0 ? 'translate(240 0) scale(-1 1)' : undefined}><path d="M72 104 Q34 96 26 142 Q20 186 44 204 Q40 212 52 210 Q76 204 74 168 Q72 140 78 120Z" {...p} /><path d="M48 116 Q36 146 46 184 M60 118 Q52 150 58 190" fill="none" stroke="#FFF" opacity={0.28} strokeWidth={3.4} strokeLinecap="round" /></g>)}<path d="M76 84 Q70 122 86 132 H154 Q170 122 164 84Z" {...p} /></>
    case 'mat': return <><path d="M74 78 Q60 124 60 142 Q48 146 54 154 Q72 160 88 146 H152 Q168 160 186 154 Q192 146 180 142 Q180 124 166 78Z" {...p} /><path d="M70 106 Q66 132 68 146 M170 106 Q174 132 172 146" fill="none" stroke="#FFF" opacity={0.45} strokeWidth={3.4} strokeLinecap="round" /></>
    case 'sao': return <>{[1, -1].map((q) => <g key={q} transform={q < 0 ? 'translate(240 0) scale(-1 1)' : undefined}><circle cx={78} cy={46} r={24} {...p} /><path d="M62 42 Q74 30 92 38 M62 54 Q76 44 96 52" fill="none" stroke="#FFF" opacity={0.3} strokeWidth={3} strokeLinecap="round" /></g>)}<path d="M76 84 Q70 124 86 134 H154 Q170 124 164 84Z" {...p} /></>
    default: return <>{[[76, 116, 20], [164, 116, 20], [68, 146, 21], [172, 146, 21], [70, 178, 20], [170, 178, 20], [80, 206, 17], [160, 206, 17]].map(([x, y, r]) => <circle key={`${x}${y}`} cx={x} cy={y} r={r} {...p} />)}<rect x={74} y={80} width={92} height={120} rx={20} fill={f.color} />{[[68, 146], [172, 146], [70, 178], [170, 178]].map(([x, y]) => <path key={`${x}${y}`} d={`M${x - 8} ${y} a8 8 0 1 1 8 8`} fill="none" stroke={f.trim} strokeWidth={3} strokeLinecap="round" />)}</>
  }
}
/** Lọn tóc rủ trước vai, nằm trên áo. */
function HairLocks({ f }: { f: Fashion }) {
  const p = { fill: f.color, ...line }
  if (f.cut === 'dai') return <path d="M77 96 Q66 140 74 186 Q84 176 86 150 Q86 122 84 108Z M163 96 Q174 140 166 186 Q156 176 154 150 Q154 122 156 108Z" {...p} />
  if (f.cut === 'dautay') return <>{[70, 170].map((x) => <g key={x}><Bow x={x} y={110} s={0.95} c="#FFF6E6" r={x < 120 ? -14 : 14} /><Emblem theme="dau" x={x} y={110} s={0.85} /></g>)}</>
  if (f.cut === 'sao') return <>{[1, -1].map((q) => <g key={q} transform={q < 0 ? 'translate(240 0) scale(-1 1)' : undefined}><path d="M77 100 Q66 132 72 152 Q78 164 70 168 Q84 170 82 152 Q80 128 84 108Z" {...p} /><Bow x={72} y={74} s={0.85} c={f.trim} r={-16} /></g>)}<path d="M76 34 a11 11 0 1 0 8 18 a9 9 0 0 1 -8 -18Z" fill="#F6D27C" {...thin} /><path d={star(6)} transform="translate(166 48)" fill="#F6D27C" {...thin} /></>
  if (f.cut === 'mat') return <><path d="M77 96 Q68 128 72 148 Q84 142 85 112Z M163 96 Q172 128 168 148 Q156 142 155 112Z" {...p} /><Daisy x={152} y={76} /></>
  if (f.cut === 'bim') return <>{[78, 162].map((x) => <g key={x}>{[128, 146, 164, 181].map((y, i) => <ellipse key={y} cx={x} cy={y} rx={11 - i} ry={11} {...p} />)}<path d={`M${x} 194 l-10 -6 v13Z M${x} 194 l10 -6 v13Z`} fill={f.trim} {...thin} /><path d={`M${x - 5} 200 Q${x} 220 ${x + 5} 200Z`} {...p} /></g>)}</>
  return null
}
const HairFront = ({ f }: { f: Fashion }) => (
  <><path d="M75 100 Q66 42 120 40 Q174 42 165 100 Q162 80 150 70 Q144 78 132 80 Q134 74 132 68 Q116 82 92 82 Q80 86 75 100Z" fill={f.color} {...line} /><path d="M92 58 Q104 49 120 49" fill="none" stroke="#FFF" opacity={0.5} strokeWidth={5} strokeLinecap="round" /></>
)

function Skirt({ f, top }: { f: Fashion; top: number }) {
  const p = { fill: f.color, ...line }
  const bell = (y: number, w: number, dip = 9) => `M97 ${top} H143 Q${120 + w * 0.72} ${top + (y - top) * 0.42} ${120 + w} ${y} Q120 ${y + dip * 2} ${120 - w} ${y} Q${120 - w * 0.72} ${top + (y - top) * 0.42} 97 ${top}Z`
  if (f.cut === 'tapde') return <><Caro c={f.color} /><path d={frill(56, 184, 286, 10, 14, 10)} fill={f.trim} {...line} /><path d={bell(280, 64)} {...p} fill={caro(f.color)} />{[[68, 270], [172, 270]].map(([x, y]) => <Emblem key={x} theme="dau" x={x} y={y} s={0.95} />)}<path d="M100 208 H140 Q156 240 154 262 Q146 278 120 279 Q94 278 86 262 Q84 240 100 208Z" fill="#FFF8EA" {...line} strokeDasharray="1 0" /><path d="M91 262 Q98 272 120 273 Q142 272 149 262" fill="none" stroke="#F3D9C4" strokeWidth={3} strokeDasharray="4 4" strokeLinecap="round" /><rect x={108} y={236} width={25} height={21} rx={5} fill="#FFF" {...thin} /><path d={heartPath(13)} transform="translate(120.500 247)" fill="#E8405C" /></>
  if (f.cut === 'bacha') return <><path d={frill(60, 180, 288, 10, 14, 10)} fill={f.trim} {...line} /><path d={bell(282, 60)} {...p} /><path d="M104 214 Q94 250 86 284 M136 214 Q146 250 154 284" fill="none" stroke="#FFF" opacity={0.3} strokeWidth={4} strokeLinecap="round" />{[[80, 270], [107, 279], [134, 279], [161, 270]].map(([x, y]) => <g key={x} transform={`translate(${x} ${y})`}>{[0, 72, 144, 216, 288].map((a) => <circle key={a} cy={-4.4} r={3.3} fill="#FF9DBB" stroke={INK} strokeWidth={0.8} transform={`rotate(${a})`} />)}<circle r={2.6} fill="#FFE08A" /></g>)}</>
  if (f.cut === 'tang') return <><path d={frill(52, 188, 290, 10, 15, 9)} fill="#DCCBF7" {...line} /><path d={bell(284, 67)} {...p} fill="#C5ABEE" /><path d={bell(262, 59)} {...p} fill="#B593E8" /><path d="M63 257 Q120 279 177 257" fill="none" stroke={f.trim} strokeWidth={4} strokeLinecap="round" /><path d={bell(238, 47)} {...p} /><path d={frill(74, 166, 240, 8, 11, 5)} fill="#DCCBF7" {...thin} />{[[78, 273], [104, 281], [136, 281], [162, 273]].map(([x, y]) => <path key={x} d={star(5.5)} transform={`translate(${x} ${y})`} fill={f.trim} {...thin} />)}</>
  if (f.cut === 'quan') return <><path d={`M95 ${top} H145 L150 282 Q138 288 124 282 L120 240 L116 282 Q102 288 90 282Z`} {...p} /><path d="M90 274 Q103 280 117 274 M123 274 Q137 280 150 274" fill="none" stroke={f.trim} strokeWidth={5} /><path d={`M95 ${top + 6} H145`} {...thin} /></>
  if (f.cut === 'dai') return <><path d={`M97 ${top} H143 Q168 270 194 346 Q182 358 170 350 Q158 360 145 352 Q132 362 120 353 Q108 362 95 352 Q82 360 70 350 Q58 358 46 346 Q72 270 97 ${top}Z`} {...p} /><path d={`M108 ${top + 10} Q98 280 84 344 M132 ${top + 10} Q142 280 156 344`} fill="none" stroke="#FFF" opacity={0.5} strokeWidth={4} strokeLinecap="round" /><path d="M58 328 Q120 352 182 328" fill="none" stroke={f.trim} strokeWidth={6} strokeLinecap="round" /><Marks f={f} s={1.4} at={[[96, 262], [142, 258], [120, 290], [82, 310], [160, 308], [120, 326]]} /></>
  if (f.cut === 'suong') return <><path d={`M97 ${top} H143 Q154 250 166 290 Q120 306 74 290 Q86 250 97 ${top}Z`} {...p} /><path d="M77 281 Q120 296 163 281" fill="none" stroke={f.trim} strokeWidth={5} strokeLinecap="round" /><Marks f={f} s={1.2} at={[[102, 240], [138, 240], [120, 262], [92, 270], [148, 270]]} /></>
  const tutu = f.cut === 'tutu'
  return (
    <>
      {tutu && <path d={`M97 ${top} H143 Q180 232 190 262 Q184 276 172 268 Q160 282 146 272 Q134 284 120 274 Q106 284 94 272 Q80 282 68 268 Q56 276 50 262 Q60 232 97 ${top}Z`} fill={f.trim} {...line} />}
      <path d={tutu ? `M97 ${top} H143 Q170 226 178 246 Q168 258 156 250 Q144 262 132 252 Q120 262 108 252 Q96 262 84 250 Q72 258 62 246 Q70 226 97 ${top}Z` : `M97 ${top} H143 Q168 240 182 284 Q170 296 158 288 Q146 300 133 291 Q120 301 107 291 Q94 300 82 288 Q70 296 58 284 Q72 240 97 ${top}Z`} {...p} />
      {f.motif === 'caro' && <path d="M104 212 L88 290 M120 212 V294 M136 212 L152 290 M86 236 Q120 246 154 236 M74 262 Q120 276 166 262" fill="none" stroke={f.trim} strokeWidth={4} opacity={0.8} />}
      {!tutu && f.motif !== 'caro' && <path d="M66 274 Q120 296 174 274" fill="none" stroke={f.trim} strokeWidth={5} strokeLinecap="round" />}
      <Marks f={f} s={1.25} at={tutu ? [[90, 234], [120, 238], [150, 234], [105, 222], [135, 222]] : [[102, 234], [138, 234], [120, 252], [86, 260], [154, 260]]} />
    </>
  )
}

function Bodice({ f, sleeve }: { f: Fashion; sleeve: 'puff' | 'long' | 'short' }) {
  const p = { fill: f.color, ...line }
  return (
    <>
      {sleeve === 'long' && <path d="M96 152 Q80 160 72 196 L64 222 L80 228 L94 192Z M144 152 Q160 160 168 196 L176 222 L160 228 L146 192Z" {...p} />}
      <path d="M97 150 Q106 146 108 144 Q120 160 132 144 Q134 146 143 150 Q148 180 144 212 H96 Q92 180 97 150Z" {...p} />
      {sleeve === 'puff' && <><circle cx={93} cy={160} r={12} {...p} /><circle cx={147} cy={160} r={12} {...p} /></>}
      {sleeve === 'short' && <path d="M97 150 Q82 154 78 176 L94 182 L99 164Z M143 150 Q158 154 162 176 L146 182 L141 164Z" {...p} />}
      <path d="M107 146 Q120 162 133 146" fill="none" stroke={f.trim} strokeWidth={4} strokeLinecap="round" />
    </>
  )
}
function Dress({ f }: { f: Fashion }) {
  if (f.cut === 'tapde') return <><Skirt f={f} top={206} /><Caro c={f.color} /><Bodice f={{ ...f, color: caro(f.color) }} sleeve="puff" /><path d="M104 160 Q120 170 136 160 L138 208 H102Z" fill="#FFF8EA" {...line} /><path d="M96 208 H144" stroke={f.trim} strokeWidth={7} strokeLinecap="round" /><Bow x={120} y={160} s={0.85} c="#C22A42" /><circle cx={120} cy={184} r={2.2} fill="#C22A42" /></>
  if (f.cut === 'bacha') return <><Skirt f={f} top={206} /><Bodice f={{ ...f, color: '#FFF6E6' }} sleeve="long" /><path d="M102 170 H138 L142 212 H98Z M100 150 L108 148 L110 172 H102Z M140 150 L132 148 L130 172 H138Z" fill={f.color} {...line} />{[180, 191, 202].map((y) => <circle key={y} cx={120} cy={y} r={2.6} fill="#F5C443" {...thin} />)}<path d="M104 147 Q112 160 120 152 Q128 160 136 147" fill="#FFF" {...thin} /><path d="M96 209 H144" stroke="#6DA088" strokeWidth={6} strokeLinecap="round" /></>
  if (f.cut === 'tang') return <><Skirt f={f} top={206} /><Bodice f={{ ...f, color: '#DCCBF7' }} sleeve="long" /><path d="M99 158 Q120 168 141 158 Q146 184 144 212 H96 Q94 184 99 158Z" fill={f.color} {...line} />{[[108, 178], [132, 184], [120, 170]].map(([x, y]) => <path key={x} d={star(4)} transform={`translate(${x} ${y})`} fill={f.trim} />)}<path d="M96 208 H144" stroke="#C9B0F2" strokeWidth={7} strokeLinecap="round" /><Bow x={120} y={208} s={1.05} c="#C9B0F2" /><path d={star(5)} transform="translate(120 208)" fill={f.trim} {...thin} /></>
  return <><Skirt f={f} top={206} /><Bodice f={f} sleeve="puff" /><path d="M96 206 H144" stroke={f.trim} strokeWidth={7} strokeLinecap="round" />{f.cut === 'dai' ? <path d="M120 206 l-12 -8 v16Z M120 206 l12 -8 v16Z" fill={f.trim} {...thin} /> : f.motif === 'tho' ? <><path d="M104 168 H136 V214 L146 276 Q120 286 94 276 L104 214Z" fill="#FFF7EA" {...thin} /><Mark m="tho" x={120} y={250} s={2} c="" /></> : null}</>
}
function Top({ f }: { f: Fashion }) {
  return <><Bodice f={f} sleeve={f.cut === 'dai' ? 'long' : 'short'} />{f.id === 't-no' ? <path d="M120 168 l-15 -9 v18Z M120 168 l15 -9 v18Z" fill={f.trim} {...thin} /> : f.id === 't-mua' ? <path d="M120 160 V210 M112 176 h0 M112 194 h0" {...line} strokeWidth={3} /> : <Mark m={f.motif} x={120} y={184} s={1.7} c={f.trim} />}</>
}

function Shoes({ f }: { f: Fashion }) {
  const p = { fill: f.color, ...line }
  const one = (cx: number, d: 1 | -1) => (
    <g transform={`translate(${cx} 0) scale(${d} 1)`} key={d}>
      {f.cut === 'quai' ? <><path d="M-9 334 H9 V352 H-9Z" fill="#FFF6E6" {...thin} /><path d="M-12 334 q3 6 6 0 q3 6 6 0 q3 6 6 0 q3 6 6 0 v-5 H-12Z" fill="#FFF" {...thin} /><path d="M-11 353 Q-2 361 7 353 Q21 355 21 368 H-11Z" {...p} /><path d="M-10 350 Q0 356 10 350" fill="none" stroke={f.color} strokeWidth={4.5} strokeLinecap="round" /><Bow x={8} y={354} s={0.5} c={f.trim === '#F6D27C' ? f.trim : f.color} /><path d="M12 362 q4 0 5 3" fill="none" stroke="#FFF" opacity={0.6} strokeWidth={2} strokeLinecap="round" /></>
        : f.cut === 'bot' ? <><path d="M-10 324 H10 V349 Q22 351 21 364 H-10Z" {...p} /><path d="M-11 364 H22 V369 H-11Z" fill="#E8D3AE" {...thin} /><rect x={-13} y={318} width={26} height={11} rx={5.5} fill={f.trim} {...line} /><Bow x={3} y={342} s={0.55} c={f.trim} /></>
        : f.cut === 'ung' ? <><path d="M-10 318 H10 V350 Q22 352 20 368 H-10Z" {...p} /><path d="M-10 322 H10" stroke={f.trim} strokeWidth={6} /></>
        : f.cut === 'thao' ? <><path d="M-10 346 H8 Q20 352 21 368 H-10Z" {...p} /><path d="M-10 364 H20" stroke={f.trim} strokeWidth={4} /><path d="M2 350 l5 -2 M5 355 l5 -2" {...thin} /></>
        : f.cut === 'tho' ? <><ellipse cx={-1} cy={350} rx={3.5} ry={9} {...p} /><ellipse cx={8} cy={350} rx={3.5} ry={9} {...p} /><path d="M-11 368 Q-12 353 3 353 Q19 353 20 368Z" {...p} /><circle cx={9} cy={361} r={1.4} fill={INK} /><circle cx={15} cy={361} r={1.4} fill={INK} /></>
        : <><path d="M-10 356 Q-2 364 7 356 Q20 358 20 368 H-10Z" {...p} /><path d="M-9 352 H9" stroke={f.trim} strokeWidth={4} strokeLinecap="round" /><circle cx={10} cy={360} r={2.6} fill={f.trim} {...thin} /></>}
    </g>
  )
  return <>{one(106, -1)}{one(134, 1)}</>
}

function Head({ f }: { f: Fashion }) {
  if (f.cut === 'nocaro') return <g transform="translate(120 40)"><Caro c={f.color} /><path d="M-6 4 L-34 26 L-18 27 L-12 34 L2 8Z M6 4 L34 26 L18 27 L12 34 L-2 8Z" fill={caro(f.color)} {...line} /><path d="M0 0 L-42 -26 Q-54 -4 -42 17Z M0 0 L42 -26 Q54 -4 42 17Z" fill={caro(f.color)} {...line} /><path d="M-9 -3 L-28 -11 M9 -3 L28 -11 M-9 3 L-26 6 M9 3 L26 6" {...thin} opacity={0.45} /><Emblem theme="dau" x={0} y={0} s={1.8} /></g>
  if (f.cut === 'munho') return <>{[1, -1].map((q) => <g key={q} transform={q < 0 ? 'translate(240 0) scale(-1 1)' : undefined}><path d="M100 52 Q84 -4 50 4 Q22 14 32 52 Q38 60 44 48 Q56 30 78 62Z" fill={f.color} {...line} /><path d="M86 44 Q76 8 54 13 Q36 20 39 44 Q54 22 78 52Z" fill={f.trim} /></g>)}<path d="M71 102 Q60 34 120 32 Q180 34 169 102 Q164 108 160 100 Q158 74 140 68 Q120 63 100 68 Q82 74 80 100 Q76 108 71 102Z" fill={f.color} {...line} /><path d="M84 74 Q100 59 120 59 Q140 59 156 74" fill="none" stroke="#FFF" strokeWidth={2} strokeDasharray="4 4" strokeLinecap="round" /><Daisy x={84} y={58} s={1.15} /></>
  if (f.cut === 'miensao') return <><path d="M88 54 L84 26 L98 40 L104 18 L114 36 L120 8 L126 36 L136 18 L142 40 L156 26 L152 54 Q120 45 88 54Z" fill={f.color} {...line} /><path d="M90 48 Q120 39 150 48" fill="none" stroke="#FFE9A8" strokeWidth={3} strokeLinecap="round" />{[[84, 26], [104, 18], [136, 18], [156, 26]].map(([x, y]) => <circle key={x} cx={x} cy={y} r={3} fill="#FFE9A8" {...thin} />)}<path d="M120 0 Q127 8 120 15 Q113 8 120 0Z" fill={f.trim} {...thin} />{[104, 120, 136].map((x) => <circle key={x} cx={x} cy={x === 120 ? 41 : 43} r={2.6} fill={f.trim} />)}</>
  if (f.cut === 'hoa') return <><path d="M76 74 Q120 34 164 74" fill="none" stroke="#7CC58F" strokeWidth={6} strokeLinecap="round" />{[[80, 70], [98, 57], [120, 52], [142, 57], [160, 70]].map(([x, y], i) => <g key={x} transform={`translate(${x} ${y})`}>{[0, 72, 144, 216, 288].map((a) => <circle key={a} cy={-6} r={4.6} fill={['#FFABC4', '#FFF', '#C9B9FF', '#FFF', '#FFABC4'][i]} transform={`rotate(${a})`} stroke={INK} strokeWidth={1} />)}<circle r={4} fill="#FFE08A" stroke={INK} strokeWidth={1} /></g>)}</>
  if (f.cut === 'mien') return <><path d="M92 54 L86 24 L104 38 L120 14 L136 38 L154 24 L148 54 Q120 44 92 54Z" fill={f.color} {...line} />{[[86, 24, '#FFABC4'], [120, 14, f.trim], [154, 24, '#FFABC4'], [120, 40, '#A8E5D3']].map(([x, y, c]) => <circle key={`${x}${y}`} cx={x} cy={y} r={4.4} fill={c as string} {...thin} />)}</>
  return <g transform="translate(150 54) rotate(14)"><path d="M0 0 L-22 -14 Q-27 0 -22 14Z M0 0 L22 -14 Q27 0 22 14Z" fill={f.color} {...line} />{f.motif === 'dau' ? <Emblem theme="dau" x={0} y={0} s={1.3} /> : <circle r={6} fill={f.trim} {...line} />}</g>
}
function Bag({ f }: { f: Fashion }) {
  const strap = <path d="M164 262 Q172 214 188 262" fill="none" {...line} strokeWidth={3} />
  if (f.cut === 'cheo') return <><path d="M99 154 Q136 186 160 232" fill="none" {...line} strokeWidth={6.5} /><path d="M99 154 Q136 186 160 232" fill="none" stroke="#E0A92C" strokeWidth={3.4} strokeLinecap="round" /><rect x={142} y={228} width={42} height={32} rx={8} fill={f.color} {...line} /><path d="M142 236 Q142 228 150 228 H176 Q184 228 184 236 V242 Q163 250 142 242Z" fill="#FFD566" {...thin} /><ellipse cx={158.5} cy={234} rx={3} ry={7} fill="#FFF" {...thin} /><ellipse cx={167.500} cy={234} rx={3} ry={7} fill="#FFF" {...thin} /><ellipse cx={163} cy={246} rx={10} ry={8} fill="#FFF" {...thin} /><circle cx={159.5} cy={245} r={1.2} fill={INK} /><circle cx={166.5} cy={245} r={1.2} fill={INK} /><path d="M161.500 248.500 q1.500 1.500 3 0" fill="none" {...thin} strokeWidth={1} /></>
  if (f.cut === 'gio') return <><path d="M154 262 Q174 206 196 262" fill="none" stroke={f.color} strokeWidth={6} /><path d="M150 260 H200 L194 292 H156Z" fill={f.color} {...line} /><path d="M153 270 H197 M155 280 H195" {...thin} opacity={0.6} /><path d="M150 260 Q162 250 175 260 Q188 250 200 260 L190 270 L175 262 L160 270Z" fill="#FFABC4" {...thin} /></>
  if (f.cut === 'tho') return <>{strap}<ellipse cx={167} cy={254} rx={5} ry={13} fill={f.color} {...line} /><ellipse cx={185} cy={254} rx={5} ry={13} fill={f.color} {...line} /><ellipse cx={176} cy={276} rx={20} ry={16} fill={f.color} {...line} /><circle cx={169} cy={274} r={2} fill={INK} /><circle cx={183} cy={274} r={2} fill={INK} /><path d="M173 280 q3 3 6 0" fill="none" {...thin} /><circle cx={163} cy={281} r={3} fill="#FFABC4" /><circle cx={189} cy={281} r={3} fill="#FFABC4" /></>
  return <>{strap}<path d="M155 266 Q154 290 176 300 Q198 290 197 266 Q176 252 155 266Z" fill={f.color} {...line} /><path d="M176 262 L160 268 L166 258 L176 250 L186 258 L192 268Z" fill={f.trim} {...line} /><path d="M167 276v2M185 276v2M176 283v2M170 289v1M182 289v1" stroke="#FFE9B8" strokeWidth={2.4} strokeLinecap="round" /></>
}
function Jewel({ f }: { f: Fashion }) {
  if (f.cut === 'chuoi') return <>{[[103, 146], [107, 152], [113, 156], [120, 158], [127, 156], [133, 152], [137, 146]].map(([x, y]) => <circle key={x} cx={x} cy={y} r={3.7} fill={f.color} stroke={INK} strokeWidth={1.2} />)}</>
  if (f.cut === 'day') return <><path d="M104 145 Q120 166 136 145" fill="none" stroke={f.trim} strokeWidth={2.4} /><path d={heartPath(15)} transform="translate(120 163)" fill={f.color} {...thin} /></>
  return <>{[78, 162].map((x) => (f.cut === 'taisao' ? <path key={x} d={star(7)} transform={`translate(${x} 116)`} fill={f.color} {...thin} /> : <g key={x}><circle cx={x} cy={111} r={2.6} fill={f.trim} {...thin} /><path d={`M${x} 113 q6 9 0 12 q-6 -3 0 -12Z`} fill={f.color} {...thin} /></g>))}</>
}

export function Princess({ outfit, pose = 0 }: { outfit: Outfit; pose?: number }) {
  const g = (s: Slot) => (outfit[s] ? FASHIONS.get(outfit[s]!) : undefined)
  const hair = g('hair') ?? FASHIONS.get('h-dai')!
  const dress = g('dress'), top = g('top'), bottom = g('bottom'), shoes = g('shoes'), head = g('head'), bag = g('bag'), jewel = g('jewel')
  return (
    <g>
      <ellipse cx={120} cy={370} rx={62} ry={9} fill={INK} opacity={0.13} />
      <HairBack f={hair} />
      <path d="M99 220 H118 L117 362 H102Z M122 220 H141 L138 362 H123Z" fill={SKIN} {...line} />
      <path d="M99 366 Q92 360 102 354 H117 V368 Q106 370 99 366Z M141 366 Q148 360 138 354 H123 V368 Q134 370 141 366Z" fill={SKIN} {...line} />
      {shoes && <Shoes f={shoes} />}
      <path style={{ transformOrigin: '92px 166px', transform: `rotate(${pose === 1 ? 65 : pose === 2 ? 113 : 0}deg)`, transition: 'transform 320ms ease-out' }} d="M98 154 Q82 164 74 196 L62 230 Q60 242 70 240 Q76 238 78 230 L94 194Z" fill={SKIN} {...line} />
      <path d="M142 154 Q158 164 166 196 L178 230 Q180 242 170 240 Q164 238 162 230 L146 194Z" fill={SKIN} {...line} />
      <path d="M110 128 H130 V150 H110Z" fill={SKIN} {...line} />
      {!dress && !(top && bottom) && <><path d="M96 200 H144 L148 244 Q134 250 121 244 L120 238 L119 244 Q106 250 92 244Z" fill="#FFFDF8" {...line} /><path d="M99 152 L106 150 Q120 164 134 150 L141 152 Q147 180 144 214 H96 Q93 180 99 152Z" fill="#FFFDF8" {...line} /><path d={heartPath(8)} transform="translate(120 170)" fill="#FFABC4" /></>}
      {bottom && <Skirt f={bottom} top={204} />}
      {top && <Top f={top} />}
      {bottom && <path d="M96 209 H144" stroke={bottom.trim} strokeWidth={6} strokeLinecap="round" />}
      {dress && <Dress f={dress} />}
      <HairLocks f={hair} />
      <ellipse cx={77} cy={104} rx={6} ry={8} fill={SKIN} {...line} /><ellipse cx={163} cy={104} rx={6} ry={8} fill={SKIN} {...line} />
      <path d="M77 92 Q76 138 120 140 Q164 138 163 92 Q162 52 120 52 Q78 52 77 92Z" fill={SKIN} {...line} />
      <ellipse cx={92} cy={118} rx={9} ry={5.5} fill="#FFABB8" opacity={0.75} /><ellipse cx={148} cy={118} rx={9} ry={5.5} fill="#FFABB8" opacity={0.75} />
      {[102, 138].map((x) => pose === 2 && x === 102 ? <path key={x} d="M94 105 Q102 96 110 105" fill="none" {...line} /> : <g key={x}><ellipse cx={x} cy={103} rx={6.8} ry={9} fill="#5B3750" /><ellipse cx={x} cy={107} rx={4.4} ry={4} fill="#A9719A" /><circle cx={x + 2.4} cy={99} r={2.8} fill="#FFF" /><circle cx={x - 2.4} cy={106} r={1.4} fill="#FFF" /></g>)}
      <path d="M95 87 Q101 82 108 85 M145 87 Q139 82 132 85" fill="none" {...thin} />
      <path d="M114 119 Q120 126 126 119" fill="none" {...line} />
      <HairFront f={hair} />
      {jewel && <Jewel f={jewel} />}
      {head && <Head f={head} />}
      {bag && <><Bag f={bag} />{bag.cut !== 'cheo' && <circle cx={173} cy={234} r={6.5} fill={SKIN} {...line} />}</>}
    </g>
  )
}

/** Hình thu nhỏ: cắt đúng vùng cơ thể mà món đồ xuất hiện. */
const CROP: Record<Slot, string> = {
  hair: '40 20 160 232', dress: '36 134 168 232', top: '56 134 128 100', bottom: '44 196 152 108', shoes: '74 308 92 68', head: '64 4 112 90', bag: '142 212 68 94', jewel: '66 98 108 80',
}
export function FashionIcon({ id }: { id: string }) {
  const f = FASHIONS.get(id)
  if (!f) return null
  const art = { hair: <><HairBack f={f} /><path d="M80 60 V98 Q78 138 120 140 Q162 138 160 98 V60Z" fill={SKIN} {...line} /><HairFront f={f} /><HairLocks f={f} /></>, dress: <Dress f={f} />, top: <Top f={f} />, bottom: <Skirt f={f} top={204} />, shoes: <Shoes f={f} />, head: <Head f={f} />, bag: <Bag f={f} />, jewel: <Jewel f={f} /> }[f.slot]
  const box = f.cut === 'nocaro' ? '62 6 116 76' : f.cut === 'munho' ? '22 -8 196 122' : f.cut === 'miensao' ? '76 -6 88 66' : f.cut === 'cheo' ? '92 146 100 122' : f.cut === 'dautay' ? '16 20 208 200' : f.cut === 'no' ? '116 22 68 64' : f.id === 'j-sao' || f.id === 'j-xanh' ? '66 88 108 50' : CROP[f.slot]
  return <svg viewBox={box} aria-hidden="true">{art}</svg>
}

export const BACKDROPS: Record<Backdrop, { name: string; sky: string; deco: string; ground: string }> = {
  dau: { name: 'Vườn dâu', sky: '#FFE4EC', deco: '#FFC6D6', ground: '#BFE8C8' },
  tim: { name: 'Mây tím', sky: '#ECE6FF', deco: '#FFFFFF', ground: '#D5CAFF' },
  baoha: { name: 'Sân bạc hà', sky: '#E0F6EE', deco: '#FFFFFF', ground: '#FFE3C2' },
  dem: { name: 'Đêm sao', sky: '#6E62A8', deco: '#FFE9A8', ground: '#8E80C9' },
}
export function PrincessPicture({ outfit, backdrop, name = 'Mây', pose, onPose }: { outfit: Outfit; backdrop: Backdrop; name?: string; pose?: number; onPose?: () => void }) {
  const b = BACKDROPS[backdrop]
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 430" role="img" aria-label={`Công chúa ${name}`}>
      <rect x={-900} width={2100} height={430} fill={b.sky} />
      {[[40, 60], [250, 90], [30, 210], [268, 220], [66, 130], [236, 30]].map(([x, y], i) => backdrop === 'dem'
        ? <path key={x} d={star(7 + (i % 3) * 3)} transform={`translate(${x} ${y})`} fill={b.deco} />
        : backdrop === 'dau' ? <path key={x} d={heartPath(16 + (i % 3) * 5)} transform={`translate(${x} ${y})`} fill={b.deco} />
        : <path key={x} d={`M${x - 24} ${y + 8} q-4 -14 10 -14 q6 -14 20 -6 q16 -2 16 12 q0 8 -8 8Z`} fill={b.deco} />)}
      <rect x={-900} y={398} width={2100} height={32} fill={b.ground} /><ellipse cx={150} cy={412} rx={210} ry={52} fill={b.ground} />
      <g transform="translate(30 22)" onClick={onPose} style={{cursor: onPose && 'pointer'}}>
        <Princess outfit={outfit} pose={pose} />
        {!!pose && <path d={heartPath(12)} transform={pose === 1 ? 'translate(42 137)' : 'translate(50 64)'} fill="#fa739b" stroke="white" strokeWidth={2} />}
      </g>
    </svg>
  )
}
