import type { ReactNode } from 'react'
import { FASHIONS as ALL, type Fashion, type Motif, type Slot } from '../data/fashion'
import type { Outfit } from '../engine/outfit'
import type { Backdrop } from '../engine/save'
import { INK, line, thin } from './base'
import { Emblem, heartPath, star } from './Cosmetic'

/** Bản vẽ phẳng dự phòng: món mới dùng nét của kiểu gần nhất, vẫn đúng màu và tên. */
const NEAR: Record<string, string> = { dautay: 'bim', mat: 'bob', sao: 'bui', tapde: 'xoe', bacha: 'suong', tang: 'xoe', quai: 'bup', bot: 'ung', nocaro: 'no', munho: 'hoa', miensao: 'mien', cheo: 'tho' }
const FASHIONS = new Map([...ALL].map(([id, f]) => [id, NEAR[f.cut] ? { ...f, cut: NEAR[f.cut] } : f]))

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

function HairBack({ f }: { f: Fashion }) {
  const p = { fill: f.color, ...line }
  switch (f.cut) {
    case 'dai': return <path d="M74 84 Q56 150 62 226 Q66 244 84 240 Q96 250 120 246 Q144 250 156 240 Q174 244 178 226 Q184 150 166 84Z" {...p} />
    case 'bim': return <path d="M76 84 Q68 120 82 138 H158 Q172 120 164 84Z" {...p} />
    case 'bui': return <><circle cx={82} cy={50} r={21} {...p} /><circle cx={158} cy={50} r={21} {...p} /><path d="M72 50 q8 -10 18 -4 M150 46 q10 -4 16 6" fill="none" stroke={f.trim} strokeWidth={3} strokeLinecap="round" /><path d="M76 84 Q70 124 86 134 H154 Q170 124 164 84Z" {...p} /></>
    case 'bob': return <path d="M74 80 Q58 134 74 150 Q92 158 104 146 H136 Q148 158 166 150 Q182 134 166 80Z" {...p} />
    case 'duoi': return <><path d="M146 46 Q190 30 204 74 Q216 130 188 188 Q184 160 170 150 Q178 100 150 70Z" {...p} /><path d="M186 70 Q194 110 186 146" fill="none" stroke="#FFF" opacity={0.35} strokeWidth={4} strokeLinecap="round" /><path d="M76 84 Q70 122 86 132 H154 Q170 122 164 84Z" {...p} /></>
    default: return <>{[[76, 116, 20], [164, 116, 20], [68, 146, 21], [172, 146, 21], [70, 178, 20], [170, 178, 20], [80, 206, 17], [160, 206, 17]].map(([x, y, r]) => <circle key={`${x}${y}`} cx={x} cy={y} r={r} {...p} />)}<rect x={74} y={80} width={92} height={120} rx={20} fill={f.color} />{[[68, 146], [172, 146], [70, 178], [170, 178]].map(([x, y]) => <path key={`${x}${y}`} d={`M${x - 8} ${y} a8 8 0 1 1 8 8`} fill="none" stroke={f.trim} strokeWidth={3} strokeLinecap="round" />)}</>
  }
}
/** Lọn tóc rủ trước vai, nằm trên áo. */
function HairLocks({ f }: { f: Fashion }) {
  const p = { fill: f.color, ...line }
  if (f.cut === 'dai') return <path d="M77 96 Q66 140 74 186 Q84 176 86 150 Q86 122 84 108Z M163 96 Q174 140 166 186 Q156 176 154 150 Q154 122 156 108Z" {...p} />
  if (f.cut === 'bim') return <>{[78, 162].map((x) => <g key={x}>{[128, 146, 164, 181].map((y, i) => <ellipse key={y} cx={x} cy={y} rx={11 - i} ry={11} {...p} />)}<path d={`M${x} 194 l-10 -6 v13Z M${x} 194 l10 -6 v13Z`} fill={f.trim} {...thin} /><path d={`M${x - 5} 200 Q${x} 220 ${x + 5} 200Z`} {...p} /></g>)}</>
  return null
}
const HairFront = ({ f }: { f: Fashion }) => (
  <><path d="M75 100 Q66 42 120 40 Q174 42 165 100 Q162 80 150 70 Q144 78 132 80 Q134 74 132 68 Q116 82 92 82 Q80 86 75 100Z" fill={f.color} {...line} /><path d="M92 58 Q104 49 120 49" fill="none" stroke="#FFF" opacity={0.5} strokeWidth={5} strokeLinecap="round" /></>
)

function Skirt({ f, top }: { f: Fashion; top: number }) {
  const p = { fill: f.color, ...line }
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
  return <><Skirt f={f} top={206} /><Bodice f={f} sleeve="puff" /><path d="M96 206 H144" stroke={f.trim} strokeWidth={7} strokeLinecap="round" />{f.cut === 'dai' ? <path d="M120 206 l-12 -8 v16Z M120 206 l12 -8 v16Z" fill={f.trim} {...thin} /> : f.motif === 'tho' ? <><path d="M104 168 H136 V214 L146 276 Q120 286 94 276 L104 214Z" fill="#FFF7EA" {...thin} /><Mark m="tho" x={120} y={250} s={2} c="" /></> : null}</>
}
function Top({ f }: { f: Fashion }) {
  return <><Bodice f={f} sleeve={f.cut === 'dai' ? 'long' : 'short'} />{f.id === 't-no' ? <path d="M120 168 l-15 -9 v18Z M120 168 l15 -9 v18Z" fill={f.trim} {...thin} /> : f.id === 't-mua' ? <path d="M120 160 V210 M112 176 h0 M112 194 h0" {...line} strokeWidth={3} /> : <Mark m={f.motif} x={120} y={184} s={1.7} c={f.trim} />}</>
}

function Shoes({ f }: { f: Fashion }) {
  const p = { fill: f.color, ...line }
  const one = (cx: number, d: 1 | -1) => (
    <g transform={`translate(${cx} 0) scale(${d} 1)`} key={d}>
      {f.cut === 'ung' ? <><path d="M-10 318 H10 V350 Q22 352 20 368 H-10Z" {...p} /><path d="M-10 322 H10" stroke={f.trim} strokeWidth={6} /></>
        : f.cut === 'thao' ? <><path d="M-10 346 H8 Q20 352 21 368 H-10Z" {...p} /><path d="M-10 364 H20" stroke={f.trim} strokeWidth={4} /><path d="M2 350 l5 -2 M5 355 l5 -2" {...thin} /></>
        : f.cut === 'tho' ? <><ellipse cx={-1} cy={350} rx={3.5} ry={9} {...p} /><ellipse cx={8} cy={350} rx={3.5} ry={9} {...p} /><path d="M-11 368 Q-12 353 3 353 Q19 353 20 368Z" {...p} /><circle cx={9} cy={361} r={1.4} fill={INK} /><circle cx={15} cy={361} r={1.4} fill={INK} /></>
        : <><path d="M-10 356 Q-2 364 7 356 Q20 358 20 368 H-10Z" {...p} /><path d="M-9 352 H9" stroke={f.trim} strokeWidth={4} strokeLinecap="round" /><circle cx={10} cy={360} r={2.6} fill={f.trim} {...thin} /></>}
    </g>
  )
  return <>{one(106, -1)}{one(134, 1)}</>
}

function Head({ f }: { f: Fashion }) {
  if (f.cut === 'hoa') return <><path d="M76 74 Q120 34 164 74" fill="none" stroke="#7CC58F" strokeWidth={6} strokeLinecap="round" />{[[80, 70], [98, 57], [120, 52], [142, 57], [160, 70]].map(([x, y], i) => <g key={x} transform={`translate(${x} ${y})`}>{[0, 72, 144, 216, 288].map((a) => <circle key={a} cy={-6} r={4.6} fill={['#FFABC4', '#FFF', '#C9B9FF', '#FFF', '#FFABC4'][i]} transform={`rotate(${a})`} stroke={INK} strokeWidth={1} />)}<circle r={4} fill="#FFE08A" stroke={INK} strokeWidth={1} /></g>)}</>
  if (f.cut === 'mien') return <><path d="M92 54 L86 24 L104 38 L120 14 L136 38 L154 24 L148 54 Q120 44 92 54Z" fill={f.color} {...line} />{[[86, 24, '#FFABC4'], [120, 14, f.trim], [154, 24, '#FFABC4'], [120, 40, '#A8E5D3']].map(([x, y, c]) => <circle key={`${x}${y}`} cx={x} cy={y} r={4.4} fill={c as string} {...thin} />)}</>
  return <g transform="translate(150 54) rotate(14)"><path d="M0 0 L-22 -14 Q-27 0 -22 14Z M0 0 L22 -14 Q27 0 22 14Z" fill={f.color} {...line} />{f.motif === 'dau' ? <Emblem theme="dau" x={0} y={0} s={1.3} /> : <circle r={6} fill={f.trim} {...line} />}</g>
}
function Bag({ f }: { f: Fashion }) {
  const strap = <path d="M164 262 Q172 214 188 262" fill="none" {...line} strokeWidth={3} />
  if (f.cut === 'gio') return <><path d="M154 262 Q174 206 196 262" fill="none" stroke={f.color} strokeWidth={6} /><path d="M150 260 H200 L194 292 H156Z" fill={f.color} {...line} /><path d="M153 270 H197 M155 280 H195" {...thin} opacity={0.6} /><path d="M150 260 Q162 250 175 260 Q188 250 200 260 L190 270 L175 262 L160 270Z" fill="#FFABC4" {...thin} /></>
  if (f.cut === 'tho') return <>{strap}<ellipse cx={167} cy={254} rx={5} ry={13} fill={f.color} {...line} /><ellipse cx={185} cy={254} rx={5} ry={13} fill={f.color} {...line} /><ellipse cx={176} cy={276} rx={20} ry={16} fill={f.color} {...line} /><circle cx={169} cy={274} r={2} fill={INK} /><circle cx={183} cy={274} r={2} fill={INK} /><path d="M173 280 q3 3 6 0" fill="none" {...thin} /><circle cx={163} cy={281} r={3} fill="#FFABC4" /><circle cx={189} cy={281} r={3} fill="#FFABC4" /></>
  return <>{strap}<path d="M155 266 Q154 290 176 300 Q198 290 197 266 Q176 252 155 266Z" fill={f.color} {...line} /><path d="M176 262 L160 268 L166 258 L176 250 L186 258 L192 268Z" fill={f.trim} {...line} /><path d="M167 276v2M185 276v2M176 283v2M170 289v1M182 289v1" stroke="#FFE9B8" strokeWidth={2.4} strokeLinecap="round" /></>
}
function Jewel({ f }: { f: Fashion }) {
  if (f.cut === 'chuoi') return <>{[[103, 146], [107, 152], [113, 156], [120, 158], [127, 156], [133, 152], [137, 146]].map(([x, y]) => <circle key={x} cx={x} cy={y} r={3.7} fill={f.color} stroke={INK} strokeWidth={1.2} />)}</>
  if (f.cut === 'day') return <><path d="M104 145 Q120 166 136 145" fill="none" stroke={f.trim} strokeWidth={2.4} /><path d={heartPath(15)} transform="translate(120 163)" fill={f.color} {...thin} /></>
  return <>{[78, 162].map((x) => (f.cut === 'taisao' ? <path key={x} d={star(7)} transform={`translate(${x} 116)`} fill={f.color} {...thin} /> : <g key={x}><circle cx={x} cy={111} r={2.6} fill={f.trim} {...thin} /><path d={`M${x} 113 q6 9 0 12 q-6 -3 0 -12Z`} fill={f.color} {...thin} /></g>))}</>
}

export function Princess({ outfit }: { outfit: Outfit }) {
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
      <path d="M98 154 Q82 164 74 196 L62 230 Q60 242 70 240 Q76 238 78 230 L94 194Z M142 154 Q158 164 166 196 L178 230 Q180 242 170 240 Q164 238 162 230 L146 194Z" fill={SKIN} {...line} />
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
      {[102, 138].map((x) => <g key={x}><ellipse cx={x} cy={103} rx={6.8} ry={9} fill="#5B3750" /><ellipse cx={x} cy={107} rx={4.4} ry={4} fill="#A9719A" /><circle cx={x + 2.4} cy={99} r={2.8} fill="#FFF" /><circle cx={x - 2.4} cy={106} r={1.4} fill="#FFF" /></g>)}
      <path d="M95 87 Q101 82 108 85 M145 87 Q139 82 132 85" fill="none" {...thin} />
      <path d="M114 119 Q120 126 126 119" fill="none" {...line} />
      <HairFront f={hair} />
      {jewel && <Jewel f={jewel} />}
      {head && <Head f={head} />}
      {bag && <><Bag f={bag} /><circle cx={173} cy={234} r={6.5} fill={SKIN} {...line} /></>}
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
  const art = { hair: <><HairBack f={f} /><path d="M77 92 Q76 138 120 140 Q164 138 163 92Z" fill={SKIN} {...line} /><HairFront f={f} /><HairLocks f={f} /></>, dress: <Dress f={f} />, top: <Top f={f} />, bottom: <Skirt f={f} top={204} />, shoes: <Shoes f={f} />, head: <Head f={f} />, bag: <Bag f={f} />, jewel: <Jewel f={f} /> }[f.slot]
  const box = f.cut === 'no' ? '116 22 68 64' : f.id === 'j-sao' || f.id === 'j-xanh' ? '66 88 108 50' : CROP[f.slot]
  return <svg viewBox={box} aria-hidden="true">{art}</svg>
}

export const BACKDROPS: Record<Backdrop, { name: string; sky: string; deco: string; ground: string }> = {
  dau: { name: 'Vườn dâu', sky: '#FFE4EC', deco: '#FFC6D6', ground: '#BFE8C8' },
  tim: { name: 'Mây tím', sky: '#ECE6FF', deco: '#FFFFFF', ground: '#D5CAFF' },
  baoha: { name: 'Sân bạc hà', sky: '#E0F6EE', deco: '#FFFFFF', ground: '#FFE3C2' },
  dem: { name: 'Đêm sao', sky: '#6E62A8', deco: '#FFE9A8', ground: '#8E80C9' },
}
export function PrincessPicture({ outfit, backdrop }: { outfit: Outfit; backdrop: Backdrop }) {
  const b = BACKDROPS[backdrop]
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 430" role="img" aria-label="Công chúa Mây">
      <rect width={300} height={430} fill={b.sky} />
      {[[40, 60], [250, 90], [30, 210], [268, 220], [66, 130], [236, 30]].map(([x, y], i) => backdrop === 'dem'
        ? <path key={x} d={star(7 + (i % 3) * 3)} transform={`translate(${x} ${y})`} fill={b.deco} />
        : backdrop === 'dau' ? <path key={x} d={heartPath(16 + (i % 3) * 5)} transform={`translate(${x} ${y})`} fill={b.deco} />
        : <path key={x} d={`M${x - 24} ${y + 8} q-4 -14 10 -14 q6 -14 20 -6 q16 -2 16 12 q0 8 -8 8Z`} fill={b.deco} />)}
      <ellipse cx={150} cy={412} rx={210} ry={52} fill={b.ground} />
      <g transform="translate(30 22)"><Princess outfit={outfit} /></g>
    </svg>
  )
}
