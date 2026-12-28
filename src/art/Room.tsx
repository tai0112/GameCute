import { ROOMS, WALLS, type RoomTheme, type Wall } from '../data/shelves'
import { INK, line, thin } from './base'
import { heartPath } from './Cosmetic'

const FUR = '#FFF9F0', PATCH = '#F5C9A6'

/** Mochi: `sleep` cuộn tròn trên ghế, `clap` vỗ tay khi hoàn thành. */
export function Mochi({ pose }: { pose: 'sleep' | 'clap' | 'sit' }) {
  if (pose === 'sleep') return (
    <g className="mochi-sleep">
      <path d="M14 52 Q10 22 50 20 Q98 18 100 48 Q100 66 60 66 Q16 66 14 52Z" fill={FUR} {...line} /><path d="M66 21 Q92 20 98 40 Q84 44 70 36Z" fill={PATCH} />
      <path d="M100 50 Q102 72 60 70 Q40 70 40 62" fill="none" stroke={INK} strokeWidth={11} strokeLinecap="round" /><path d="M100 50 Q102 72 60 70 Q40 70 40 62" fill="none" stroke={PATCH} strokeWidth={7} strokeLinecap="round" />
      <path d="M8 32 L10 14 L24 22 Q32 20 40 22 L52 14 L55 34 Q58 56 32 57 Q6 56 8 32Z" fill={FUR} {...line} /><path d="M40 22 L52 14 L54 30Z" fill={PATCH} {...thin} />
      <path d="M17 38 q4 4 8 0 M37 38 q4 4 8 0 M28 45 q3 3 6 0" fill="none" {...line} /><circle cx={15} cy={45} r={3.4} fill="#FFABB8" /><circle cx={47} cy={45} r={3.4} fill="#FFABB8" />
    </g>
  )
  const clap = pose === 'clap'
  return (
    <g>
      <path d="M74 84 Q98 82 92 58" fill="none" stroke={INK} strokeWidth={12} strokeLinecap="round" /><path d="M74 84 Q98 82 92 58" fill="none" stroke={PATCH} strokeWidth={8} strokeLinecap="round" />
      <path d="M26 92 Q22 56 50 54 Q78 56 74 92Z" fill={FUR} {...line} />
      <path d="M18 38 L18 8 L36 18 Q50 14 64 18 L82 8 L82 38 Q84 64 50 65 Q16 64 18 38Z" fill={FUR} {...line} /><path d="M64 18 L82 8 L81 34 Q70 32 64 18Z" fill={PATCH} {...thin} />
      {clap ? <path d="M30 40 q5 -6 10 0 M60 40 q5 -6 10 0" fill="none" {...line} strokeWidth={2.8} /> : <><ellipse cx={35} cy={39} rx={4} ry={5} fill={INK} /><ellipse cx={65} cy={39} rx={4} ry={5} fill={INK} /><circle cx={36.5} cy={37} r={1.5} fill="#FFF" /><circle cx={66.5} cy={37} r={1.5} fill="#FFF" /></>}
      <path d="M44 48 Q47 53 50 48 Q53 53 56 48" fill="none" {...line} /><circle cx={27} cy={48} r={5} fill="#FFABB8" /><circle cx={73} cy={48} r={5} fill="#FFABB8" />
      {clap ? <><g className="paw-l"><ellipse cx={42} cy={74} rx={8} ry={10} fill={FUR} transform="rotate(24 42 74)" {...line} /></g><g className="paw-r"><ellipse cx={58} cy={74} rx={8} ry={10} fill={FUR} transform="rotate(-24 58 74)" {...line} /></g></> : <><ellipse cx={42} cy={88} rx={8} ry={6} fill={FUR} {...line} /><ellipse cx={58} cy={88} rx={8} ry={6} fill={FUR} {...line} /></>}
    </g>
  )
}
export const MochiIcon = ({ pose = 'sit' }: { pose?: 'clap' | 'sit' }) => <svg viewBox="10 2 92 94" className="mochi" aria-hidden="true"><Mochi pose={pose} /></svg>

export const Chair = () => (
  <g><path d="M22 128 v20 M118 128 v20" {...line} strokeWidth={8} /><path d="M16 78 Q12 18 70 18 Q128 18 124 78Z" fill="#C9B9FF" {...line} /><path d="M52 40h0M88 40h0M70 58h0" stroke="#FFF" strokeWidth={6} strokeLinecap="round" /><rect x={8} y={92} width={124} height={40} rx={16} fill="#DED4FF" {...line} /><path d="M4 74 Q4 62 16 62 Q28 62 28 76 V126 Q4 130 4 108Z M136 74 Q136 62 124 62 Q112 62 112 76 V126 Q136 130 136 108Z" fill="#C9B9FF" {...line} /></g>
)
/** Gương hình mây có cài bưu thiếp. */
export const Mirror = ({ flash }: { flash?: boolean }) => (
  <g><path d="M28 140 Q2 134 10 106 Q-4 84 16 68 Q12 38 42 38 Q54 8 82 20 Q112 6 124 36 Q152 38 148 70 Q166 88 150 108 Q156 136 130 140 Q80 154 28 140Z" fill="#FFC9D9" {...line} /><path d="M36 128 Q16 124 22 102 Q12 86 28 74 Q24 50 48 50 Q58 24 82 34 Q106 22 114 48 Q138 50 134 74 Q150 88 136 104 Q142 126 122 128 Q80 138 36 128Z" fill="#E3F5FC" {...line} /><path d="M46 104 L84 50 M62 112 L104 56" stroke="#FFF" strokeWidth={9} strokeLinecap="round" opacity={flash ? 1 : 0.75} /></g>
)
export const Postcard = () => (
  <g transform="rotate(-6)"><rect x={-38} y={-26} width={76} height={52} rx={5} fill="#FFFDF8" {...line} /><rect x={-31} y={-19} width={34} height={38} rx={3} fill="#FFE4EC" {...thin} /><path d="M-29 4 H1 M-29 17 H1" {...thin} /><rect x={-24} y={-9} width={7} height={13} rx={2} fill="#FF86A9" {...thin} /><circle cx={-8} cy={-2} r={6} fill="#C9B9FF" {...thin} /><path d={heartPath(14)} transform="translate(20 -9)" fill="#FF86A9" {...thin} /><path d="M11 6 H31 M11 13 H27" {...thin} opacity={0.5} /></g>
)
export const Wardrobe = () => (
  <g><path d="M18 226 v14 M122 226 v14" {...line} strokeWidth={9} /><path d="M10 34 Q20 4 70 8 Q120 4 130 34Z" fill="#A8E5D3" {...line} /><rect x={6} y={32} width={128} height={196} rx={12} fill="#A8E5D3" {...line} /><rect x={18} y={44} width={104} height={136} rx={6} fill="#7B5A74" {...line} /><path d="M20 58 H120" {...line} stroke="#FFD978" strokeWidth={4} />
    {[[36, '#FFABC4'], [58, '#FFF7EA'], [80, '#C9B9FF'], [102, '#FFDC8F']].map(([x, c]) => <g key={x}><path d={`M${x} 58 v7`} {...thin} stroke="#FFF" /><path d={`M${(x as number) - 7} 66 H${(x as number) + 7} L${(x as number) + 6} 96 Q${(x as number) + 12} 130 ${(x as number) + 13} 146 H${(x as number) - 13} Q${(x as number) - 12} 130 ${(x as number) - 6} 96Z`} fill={c as string} {...line} /></g>)}
    <path d="M6 44 Q-22 40 -24 56 V196 Q-20 186 6 182Z M134 44 Q162 40 164 56 V196 Q160 186 134 182Z" fill="#C9F0E4" {...line} /><circle cx={-16} cy={122} r={3.4} fill="#FFD978" {...thin} /><circle cx={156} cy={122} r={3.4} fill="#FFD978" {...thin} />
    <rect x={18} y={188} width={104} height={30} rx={6} fill="#C9F0E4" {...line} /><path d={heartPath(15)} transform="translate(70 204)" fill="#FF86A9" {...thin} /></g>
)
export const AlbumTable = () => (
  <g><path d="M34 58 L26 112 M106 58 L114 112" {...line} strokeWidth={8} /><ellipse cx={70} cy={56} rx={66} ry={15} fill="#FFF7EA" {...line} /><path d="M8 58 Q10 74 24 68 Q34 82 48 71 Q60 84 72 72 Q86 84 96 71 Q110 80 118 67 Q130 72 132 58" fill="#FFE4EC" {...line} /><g transform="translate(40 18)"><path d="M0 28 L10 2 H60 L52 28Z" fill="#FF9DBB" {...line} /><path d="M0 28 Q0 36 6 36 H50 L52 28Z" fill="#FFFDF8" {...line} /><path d={heartPath(14)} transform="translate(31 15)" fill="#FFF7EA" {...thin} /></g></g>
)
export const Window = () => (
  <g><rect width={120} height={130} rx={60} fill="#CDEBFB" {...line} strokeWidth={6} stroke="#FFFDF8" /><path d="M14 96 q0 -16 18 -14 q8 -16 24 -6 q16 -2 14 14Z" fill="#FFF" /><circle cx={84} cy={42} r={13} fill="#FFE59A" /><path d="M60 0 V130 M0 70 H120" stroke="#FFFDF8" strokeWidth={5} /><rect width={120} height={130} rx={60} fill="none" {...line} /></g>
)
export function RoomShell({ theme, wall, w, h, floor }: { theme: RoomTheme; wall?: Wall; w: number; h: number; floor: number }) {
  const r = ROOMS[theme], wallpaper = wall ? WALLS[wall] : { bg: r.wall, dot: r.dot }
  const dots = []
  for (let y = 20 - 440, i = 0; y < floor - 30; y += 46, i++) for (let x = (i % 2 ? 30 : 0) - 600; x < w + 600; x += 60) dots.push(<path key={`${x},${y}`} d={heartPath(11)} transform={`translate(${x} ${y})`} fill={wallpaper.dot} />)
  return <g><rect x={-900} y={-900} width={w + 1800} height={900 + floor} fill={wallpaper.bg} />{dots}<rect x={-900} y={floor} width={w + 1800} height={h + 900} fill={r.floor} />{[34, 84, 148, 226].map((d) => <path key={d} d={`M-900 ${floor + d} H${w + 900}`} stroke={r.line} strokeWidth={2} opacity={0.6} />)}<rect x={-900} y={floor - 12} width={w + 1800} height={14} fill="#FFFDF8" {...line} /></g>
}
