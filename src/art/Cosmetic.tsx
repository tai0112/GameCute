import { memo, type ReactNode } from 'react'
import { bodySize, COSMETIC, TONES, TOPPER_SIZE, type Theme, type Topper } from '../data/cosmetics'
import { INK, line, thin } from './base'

const SHADOW = '#D9B4C6'
const heart = (s: number) => `M0 ${s * 0.42} C${-s * 0.75} ${-s * 0.05} ${-s * 0.42} ${-s * 0.58} 0 ${-s * 0.2} C${s * 0.42} ${-s * 0.58} ${s * 0.75} ${-s * 0.05} 0 ${s * 0.42}Z`
export const star = (r: number) => Array.from({ length: 10 }, (_, i) => {
  const a = (Math.PI / 5) * i - Math.PI / 2, d = i % 2 ? r * 0.52 : r
  return `${i ? 'L' : 'M'}${(Math.cos(a) * d).toFixed(1)} ${(Math.sin(a) * d).toFixed(1)}`
}).join('') + 'Z'
export const heartPath = heart

/** Nắp trang trí, đáy nằm tại y = 0, rộng khoảng s. */
function Cap({ kind, s, c }: { kind: Topper; s: number; c: (hex: string) => string }) {
  const k = s / 24
  const art: Record<Topper, ReactNode> = {
    tho: <><ellipse cx={-6} cy={-12} rx={4} ry={8.5} fill={c('#FFF')} transform="rotate(-10 -6 -12)" {...line} /><ellipse cx={6} cy={-12} rx={4} ry={8.5} fill={c('#FFF')} transform="rotate(10 6 -12)" {...line} /><ellipse cx={-6} cy={-12} rx={1.5} ry={5} fill={c('#FFABC4')} transform="rotate(-10 -6 -12)" /><ellipse cx={6} cy={-12} rx={1.5} ry={5} fill={c('#FFABC4')} transform="rotate(10 6 -12)" /><path d="M-10 1 Q-10 -7 0 -7 Q10 -7 10 1Z" fill={c('#FFF')} {...line} /></>,
    no: <><path d="M0 -8 L-11 -16 Q-14 -8 -11 0Z M0 -8 L11 -16 Q14 -8 11 0Z" fill={c('#FF86A9')} {...line} /><circle cy={-8} r={4} fill={c('#FFC2D3')} {...line} /></>,
    tim: <path d={heart(19)} transform="translate(0 -8)" fill={c('#FF7598')} {...line} />,
    tron: <><circle cy={-9} r={9} fill={c('#FFF3D6')} {...line} /><path d="M-5 -12 Q-3 -16 1 -16" fill="none" stroke={c('#FFF')} strokeWidth={2.4} strokeLinecap="round" /></>,
    la: <><path d="M-9 -9 Q-10 -1 0 1 Q10 -1 9 -9 Q0 -14 -9 -9Z" fill={c('#F25F78')} {...line} /><path d="M0 -10 L-9 -13 L-3 -15 L0 -20 L3 -15 L9 -13Z" fill={c('#8BD29B')} {...line} /></>,
    banh: <><path d="M-11 1 Q-13 -6 -6 -7 Q-8 -13 -1 -13 Q1 -19 4 -13 Q9 -12 6 -7 Q13 -6 11 1Z" fill={c('#FFF1DB')} {...line} /><circle cx={1} cy={-16} r={3} fill={c('#F25F78')} {...thin} /></>,
    sao: <path d={star(11)} transform="translate(0 -9)" fill={c('#FFD978')} {...line} />,
    mu: <path d="M-11 1 L-12 -13 L-5 -7 L0 -17 L5 -7 L12 -13 L11 1Z" fill={c('#FFD978')} {...line} />,
  }
  return <g transform={`scale(${k})`}>{art[kind]}</g>
}

/** Họa tiết nhận diện của bộ: quả dâu hoặc mặt thỏ. */
export function Emblem({ theme, x, y, s = 1 }: { theme: Theme; x: number; y: number; s?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      {theme === 'dau'
        ? <><path d="M-6 -3 Q-6 5 0 8 Q6 5 6 -3 Q0 -6 -6 -3Z" fill="#F25F78" stroke={INK} strokeWidth={1.3} /><path d="M0 -3 L-5 -5 L0 -8 L5 -5Z" fill="#7CC58F" stroke={INK} strokeWidth={1} /><path d="M-2.5 0v1M2.5 0v1M0 3v1" stroke="#FFE9B8" strokeWidth={1.5} strokeLinecap="round" /></>
        : <><ellipse cx={-3} cy={-6} rx={2} ry={4.5} fill="#FFF" stroke={INK} strokeWidth={1.3} /><ellipse cx={3} cy={-6} rx={2} ry={4.5} fill="#FFF" stroke={INK} strokeWidth={1.3} /><ellipse cy={2} rx={7} ry={5.5} fill="#FFF" stroke={INK} strokeWidth={1.3} /><circle cx={-2.6} cy={1.5} r={0.9} fill={INK} /><circle cx={2.6} cy={1.5} r={0.9} fill={INK} /><path d="M-1 3.6 Q0 4.6 1 3.6" fill="none" stroke={INK} strokeWidth={1} /></>}
    </g>
  )
}

/** Món mỹ phẩm, gốc tọa độ là giữa đáy. `shadow` vẽ bóng phẳng để khớp hình. */
export const CosmeticArt = memo(function CosmeticArt({ model, shadow }: { model: string; shadow?: boolean }) {
  const m = COSMETIC.get(model)
  if (!m) return null
  const c = (hex: string) => (shadow ? SHADOW : hex)
  const main = c(TONES[m.tone].hex), pale = c('#FFF9F2'), gold = c('#FFD98C')
  const [w, h] = bodySize(m.kind, m.shape)
  const x = -w / 2
  const shine = (sx: number, sy: number, len: number) => !shadow && <path d={`M${sx} ${sy}v${len}`} stroke="#FFF" strokeWidth={3} strokeLinecap="round" opacity={0.75} />
  const mark = (ex: number, ey: number, s = 1) => !shadow && <Emblem theme={m.theme} x={ex} y={ey} s={s} />
  let body: ReactNode
  let capY = -h
  switch (m.kind) {
    case 'son':
      body = <><rect x={x + 3} y={-h} width={w - 6} height={24} rx={5} fill={main} {...line} /><rect x={x + 1.5} y={-30} width={w - 3} height={7} fill={gold} {...line} /><rect x={x} y={-24} width={w} height={24} rx={5} fill={pale} {...line} />{shine(x + 8, -45, 9)}{mark(0, -11, 0.9)}</>
      break
    case 'phan':
      body = <><circle cy={-h / 2} r={h / 2} fill={pale} {...line} /><circle cy={-h / 2} r={h / 2 - 6} fill={main} {...line} />{!shadow && <path d="M-11 -31 Q-8 -36 -2 -37" fill="none" stroke="#FFF" strokeWidth={3} strokeLinecap="round" opacity={0.8} />}{mark(0, -21, 1.3)}</>
      break
    case 'mat':
      body = <><rect x={x} y={-h} width={w} height={h} rx={9} fill={main} {...line} /><rect x={x + 5} y={-h + 5} width={w - 10} height={h - 10} rx={5} fill={pale} {...line} strokeWidth={1.6} />{!shadow && [['#FFC2D3', -14, -26], ['#D9CCFF', 14, -26], ['#FFE1A8', -14, -13], ['#B8E8D8', 14, -13]].map(([f, a, b]) => <circle key={a + '' + b} cx={a} cy={b} r={5} fill={f as string} {...thin} />)}{mark(0, -20, 0.95)}</>
      break
    case 'nuochoa': {
      const neck = <rect x={-8} y={-h} width={16} height={14} rx={3} fill={gold} {...line} />
      if (m.shape === 'tim') body = <>{neck}<path d={heart(47)} transform="translate(0 -20)" fill={main} {...line} />{shine(-13, -30, 7)}{mark(0, -18, 1.2)}</>
      else if (m.shape === 'vuong') body = <>{neck}<rect x={x} y={-42} width={w} height={42} rx={9} fill={main} {...line} /><rect x={x + 9} y={-31} width={w - 18} height={22} rx={5} fill={pale} opacity={shadow ? 1 : 0.85} />{shine(x + 6, -33, 14)}{mark(0, -21, 1.1)}</>
      else if (m.shape === 'am') body = <><path d="M17 -32 Q30 -34 26 -20 Q23 -11 15 -13" fill="none" {...line} strokeWidth={5} /><path d="M-15 -16 Q-22 -20 -27 -33 L-20 -34 Q-18 -28 -13 -27Z" fill={main} {...line} /><rect x={-12} y={-h} width={24} height={14} rx={6} fill={gold} {...line} /><path d="M-19 -20 Q-19 -40 0 -40 Q19 -40 19 -20 Q19 0 0 0 Q-19 0 -19 -20Z" fill={main} {...line} />{shine(-11, -28, 8)}{mark(1, -18, 1.1)}</>
      else body = <>{neck}<circle cy={-21} r={21} fill={main} {...line} />{shine(-13, -27, 9)}{mark(1, -19, 1.2)}</>
      break
    }
    case 'mong':
      body = <><path d={`M-8 -24 L-6 ${-h} H6 L8 -24Z`} fill={pale} {...line} /><rect x={x} y={-27} width={w} height={27} rx={8} fill={main} {...line} />{shine(x + 6, -19, 8)}{mark(2, -13, 0.95)}</>
      break
    case 'duong':
      body = m.shape === 'voi'
        ? <><path d="M-4 -46 V-58 H4 V-46" fill={gold} {...line} /><path d="M2 -56 H14 V-50" fill="none" {...line} strokeWidth={4} /><rect x={-10} y={-49} width={20} height={8} rx={3} fill={gold} {...line} /><rect x={x} y={-42} width={w} height={42} rx={9} fill={main} {...line} /><rect x={x + 6} y={-29} width={w - 12} height={20} rx={5} fill={pale} opacity={shadow ? 1 : 0.85} />{shine(x + 5, -33, 12)}{mark(0, -20)}</>
        : <><path d={`M${x} -24 H${-x} L${-x - 4} -5 Q${-x - 5} 0 ${-x - 10} 0 H${x + 10} Q${x + 5} 0 ${x + 4} -5Z`} fill={main} {...line} /><rect x={x - 0} y={-h} width={w} height={13} rx={5} fill={pale} {...line} />{shine(x + 8, -17, 7)}{mark(0, -11, 0.95)}</>
      break
    case 'nen':
      body = <><path d={`M${x} ${-h + 2} Q0 ${-h - 3} ${-x} ${-h + 2} L${-x - 4} -13 H${x + 4}Z`} fill={main} {...line} /><rect x={x + 3} y={-14} width={w - 6} height={14} rx={4} fill={gold} {...line} />{shine(x + 8, -48, 20)}{mark(1, -32, 1.1)}</>
      break
    case 'mascara':
      body = <><rect x={x + 2} y={-h} width={w - 4} height={32} rx={6} fill={pale} {...line} /><rect x={x} y={-36} width={w} height={36} rx={6} fill={main} {...line} /><rect x={x} y={-36} width={w} height={6} fill={gold} {...line} />{shine(x + 5.5, -54, 10)}{mark(0, -15, 0.95)}</>
      break
    case 'ke':
      body = <><rect x={-6} y={-h} width={12} height={h - 10} rx={3} fill={main} {...line} /><rect x={-8} y={-13} width={16} height={13} rx={4} fill={gold} {...line} /><path d="M-6 -20H6" {...line} />{shine(-2, -58, 14)}{mark(0, -33, 0.72)}</>
  }
  if (m.shape === 'tim') capY = -h + 1
  return <g>{shadow ? <g stroke={SHADOW} fill={SHADOW} opacity={0.75}>{body}</g> : body}<g transform={`translate(0 ${capY + 1})`} opacity={shadow ? 0.75 : 1}><Cap kind={m.topper} s={TOPPER_SIZE[m.kind]} c={c} /></g></g>
})

export function CosmeticIcon({ model, shadow, size = 1 }: { model: string; shadow?: boolean; size?: number }) {
  const m = COSMETIC.get(model)
  if (!m) return null
  const w = m.w + 8, h = m.h + 8
  return <svg viewBox={`${-w / 2} ${-h + 4} ${w} ${h}`} width={w * size} height={h * size} aria-hidden="true"><CosmeticArt model={model} shadow={shadow} /></svg>
}
