import { ROOMS, WALLS, type RoomTheme, type Wall } from '../data/shelves'
import type { RoomDecor, RoomSpace } from '../engine/plan'
import { INK, line, thin } from './base'
import { heartPath, star } from './Cosmetic'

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
export const NightWindow = () => (
  <g>
    <rect width={120} height={130} rx={60} fill="#463E7A" {...line} strokeWidth={6} stroke="#FFFDF8" />
    <path d="M74 30 a19 19 0 1 0 14 31 a15 15 0 0 1 -14 -31Z" fill="#FFE89E" />
    <path d={star(6)} transform="translate(38 42)" fill="#FFF4B8" />
    <path d={star(4.5)} transform="translate(92 78)" fill="#FFF4B8" />
    <path d={star(4)} transform="translate(46 92)" fill="#FFF4B8" />
    <path d="M60 0 V130 M0 70 H120" stroke="#FFFDF8" strokeWidth={5} />
    <rect width={120} height={130} rx={60} fill="none" {...line} />
  </g>
)
export const Bed2D = ({ blanket = true }: { blanket?: boolean }) => (
  <g>
    {/* Chân giường */}
    <path d="M22 146 v18 M198 146 v18" {...line} strokeWidth={9} />
    {/* Đầu giường cong hình vương miện */}
    <path d="M18 82 Q18 32 58 34 Q82 14 110 28 Q138 14 162 34 Q202 32 202 82 V112 H18Z" fill="#FFB8CF" {...line} />
    <path d={heartPath(18)} transform="translate(110 58)" fill="#FFF7EA" {...thin} />
    {/* Gối bông */}
    <rect x={44} y={66} width={132} height={36} rx={18} fill="#FFFDF8" {...line} />
    <path d="M56 84 Q110 92 164 84" fill="none" stroke="#F0D9E3" strokeWidth={3} strokeLinecap="round" />
    {/* Nệm & khung giường */}
    <rect x={12} y={96} width={196} height={54} rx={18} fill="#FFFDF8" {...line} />
    <rect x={18} y={102} width={184} height={40} rx={13} fill="#FFE2EC" {...thin} />
    {/* Chăn bông */}
    {blanket && (
      <g>
        <path d="M16 108 H204 V142 Q204 152 190 152 H30 Q16 152 16 142Z" fill="#FF98BA" {...line} />
        <path d="M16 108 H204 V120 Q176 126 152 119 Q126 126 110 119 Q94 126 68 119 Q44 126 16 120Z" fill="#FFF7EA" {...line} />
        <path d={heartPath(15)} transform="translate(110 136)" fill="#FFFDF8" {...thin} />
      </g>
    )}
  </g>
)
export const Nightstand2D = () => (
  <g>
    <path d="M18 114 v14 M74 114 v14" {...line} strokeWidth={7} />
    <rect x={10} y={64} width={72} height={54} rx={12} fill="#FFF6EA" {...line} />
    <rect x={18} y={74} width={56} height={18} rx={5} fill="#FFE4EC" {...thin} />
    <circle cx={46} cy={83} r={3.5} fill="#F5C443" {...thin} />
    {/* Đèn ngủ tỏa sáng ấm */}
    <circle cx={46} cy={30} r={28} fill="#FFEBA8" opacity={0.42} />
    <path d="M46 44 V64" {...line} strokeWidth={5} />
    <ellipse cx={46} cy={64} rx={14} ry={4} fill="#F7D59C" {...thin} />
    <path d="M24 46 L32 20 H60 L68 46Z" fill="#FFF0AE" {...line} />
  </g>
)
export const Bookshelf2D = () => (
  <g>
    <rect x={6} y={10} width={116} height={164} rx={14} fill="#F5D3B3" {...line} />
    <rect x={16} y={22} width={96} height={42} rx={6} fill="#FFF7EA" {...thin} />
    <rect x={16} y={72} width={96} height={42} rx={6} fill="#FFF7EA" {...thin} />
    <rect x={16} y={122} width={96} height={40} rx={6} fill="#FFF7EA" {...thin} />
    {[[22, '#FF9AB8', 14, 34], [38, '#C9B9FF', 13, 30], [53, '#9BE0CE', 15, 35], [70, '#FFD980', 12, 28], [86, '#FFA88C', 14, 32]].map(([x, c, w, h]) => (
      <rect key={x as number} x={x as number} y={64 - (h as number)} width={w as number} height={h as number} rx={3} fill={c as string} {...thin} />
    ))}
    {[[24, '#B5D9FF', 14, 31], [40, '#FFACC6', 14, 34], [56, '#FFE394', 13, 29], [74, '#C9B9FF', 16, 33]].map(([x, c, w, h]) => (
      <rect key={x as number} x={x as number} y={114 - (h as number)} width={w as number} height={h as number} rx={3} fill={c as string} {...thin} />
    ))}
    <rect x={24} y={136} width={38} height={24} rx={6} fill="#FFD6E4" {...thin} />
    <rect x={68} y={136} width={36} height={24} rx={6} fill="#D8F2EA" {...thin} />
  </g>
)
export const CatCushion2D = () => (
  <g>
    <ellipse cx={58} cy={46} rx={54} ry={22} fill="#C9B9FF" {...line} />
    <ellipse cx={58} cy={42} rx={40} ry={14} fill="#EFE8FF" {...thin} />
  </g>
)
export const Bathtub2D = ({ foam = true }: { foam?: boolean }) => (
  <g>
    {/* Chân bồn tắm */}
    <path d="M36 122 L28 138 M174 122 L182 138" {...line} strokeWidth={8} />
    {/* Vòi sen vàng */}
    <path d="M188 68 V34 Q188 22 174 22 Q164 22 164 32" fill="none" stroke="#F4C768" strokeWidth={7} strokeLinecap="round" />
    <path d="M188 68 V34 Q188 22 174 22 Q164 22 164 32" fill="none" stroke={INK} strokeWidth={2} strokeLinecap="round" />
    {/* Bọt xà phòng */}
    {foam && (
      <g>
        {[[46, 58, 17], [70, 52, 20], [98, 50, 22], [126, 53, 19], [152, 57, 17], [172, 62, 13]].map(([cx, cy, r]) => (
          <circle key={cx} cx={cx} cy={cy} r={r} fill="#FFFFFF" stroke="#CBEBF5" strokeWidth={2.5} />
        ))}
        {/* Vịt cao su vàng */}
        <g transform="translate(136 32)">
          <ellipse cx={12} cy={18} rx={11} ry={8} fill="#FFE066" {...thin} />
          <circle cx={6} cy={10} r={7} fill="#FFE066" {...thin} />
          <path d="M-2 10 L2 8 L2 12Z" fill="#FF8F5A" {...thin} />
          <circle cx={4} cy={9} r={1.3} fill={INK} />
        </g>
      </g>
    )}
    {/* Thân bồn sứ */}
    <path d="M16 66 H194 Q192 126 154 126 H56 Q18 126 16 66Z" fill="#FFFDF8" {...line} />
    <rect x={10} y={58} width={190} height={14} rx={7} fill="#E6F8F5" {...line} />
    <path d={heartPath(14)} transform="translate(105 96)" fill="#A8E5D3" {...thin} />
  </g>
)
export const VanitySink2D = () => (
  <g>
    {/* Gương bầu dục */}
    <ellipse cx={64} cy={46} rx={40} ry={44} fill="#C9F0E4" {...line} />
    <ellipse cx={64} cy={46} rx={32} ry={36} fill="#E5F7FC" {...thin} />
    <path d="M46 58 L72 26 M56 64 L82 32" stroke="#FFF" strokeWidth={6} strokeLinecap="round" opacity={0.8} />
    {/* Tủ lavabo */}
    <rect x={16} y={114} width={96} height={74} rx={12} fill="#FFF7EA" {...line} />
    <path d="M10 108 H118 Q118 120 106 120 H22 Q10 120 10 108Z" fill="#E3F5FC" {...line} />
    <path d="M64 120 V188" {...thin} />
    <circle cx={54} cy={152} r={3.5} fill="#FF98BA" {...thin} />
    <circle cx={74} cy={152} r={3.5} fill="#FF98BA" {...thin} />
    {/* Bình xà phòng & cốc bàn chải */}
    <rect x={24} y={90} width={16} height={18} rx={5} fill="#FFACC6" {...thin} />
    <path d="M32 90 V84 H38" fill="none" {...thin} />
    <rect x={86} y={92} width={16} height={16} rx={4} fill="#C9B9FF" {...thin} />
    <path d="M91 92 L88 80 M97 92 L100 80" stroke="#75C8B8" strokeWidth={3} strokeLinecap="round" />
  </g>
)
export const Toilet2D = () => (
  <g>
    <rect x={20} y={16} width={54} height={48} rx={10} fill="#FFFDF8" {...line} />
    <rect x={16} y={12} width={62} height={10} rx={5} fill="#E6F8F5" {...line} />
    <path d={heartPath(11)} transform="translate(47 36)" fill="#FF98BA" {...thin} />
    <path d="M18 66 H76 Q78 106 58 112 H36 Q16 106 18 66Z" fill="#FFFDF8" {...line} />
    <rect x={24} y={108} width={46} height={16} rx={6} fill="#F3F8F8" {...line} />
    <ellipse cx={47} cy={66} rx={30} ry={7} fill="#FFE4EC" {...line} />
  </g>
)
export const TowelRack2D = () => (
  <g>
    <path d="M8 20 H100" {...line} strokeWidth={6} />
    <circle cx={10} cy={20} r={5} fill="#F4C768" {...thin} />
    <circle cx={98} cy={20} r={5} fill="#F4C768" {...thin} />
    <rect x={20} y={20} width={30} height={62} rx={7} fill="#FFB8CF" {...line} />
    <path d="M22 68 H48" stroke="#FFF" strokeWidth={3} />
    <rect x={58} y={20} width={30} height={54} rx={7} fill="#A8E5D3" {...line} />
    <path d="M60 60 H86" stroke="#FFF" strokeWidth={3} />
  </g>
)
export function RoomShell({ theme, wall, w, h, floor, decor, space }: { theme: RoomTheme; wall?: Wall; w: number; h: number; floor: number; decor?: RoomDecor; space?: RoomSpace }) {
  const r = ROOMS[theme]
  const bg = decor?.wall ?? (space === 'ngu' ? '#efe5ff' : space === 'tam' ? '#e0f7f2' : wall ? WALLS[wall].bg : r.wall)
  const dot = decor?.dot ?? (space === 'ngu' ? '#fff4b8' : space === 'tam' ? '#ffffff' : wall ? WALLS[wall].dot : r.dot)
  const fl = decor?.floorA ?? (space === 'ngu' ? '#f0d8c8' : space === 'tam' ? '#d7f1ec' : r.floor)
  const flLine = decor?.floorB ?? (space === 'tam' ? '#ffffff' : r.line)
  const dots = []
  if (space === 'tam') {
    for (let y = 20 - 440; y < floor - 10; y += 44) dots.push(<path key={`ty${y}`} d={`M-900 ${y} H${w + 900}`} stroke={dot} strokeWidth={2} opacity={0.65} />)
    for (let x = -600; x < w + 600; x += 56) dots.push(<path key={`tx${x}`} d={`M${x} -440 V${floor}`} stroke={dot} strokeWidth={2} opacity={0.55} />)
  } else {
    for (let y = 20 - 440, i = 0; y < floor - 30; y += 46, i++) for (let x = (i % 2 ? 30 : 0) - 600; x < w + 600; x += 60) {
      dots.push(space === 'ngu'
        ? <path key={`${x},${y}`} d={star(5.5)} transform={`translate(${x} ${y})`} fill={dot} opacity={0.85} />
        : <path key={`${x},${y}`} d={heartPath(11)} transform={`translate(${x} ${y})`} fill={dot} />)
    }
  }
  return <g><rect x={-900} y={-900} width={w + 1800} height={900 + floor} fill={bg} />{dots}<rect x={-900} y={floor} width={w + 1800} height={h + 900} fill={fl} />{[34, 84, 148, 226].map((d) => <path key={d} d={`M-900 ${floor + d} H${w + 900}`} stroke={flLine} strokeWidth={2} opacity={0.6} />)}<rect x={-900} y={floor - 12} width={w + 1800} height={14} fill="#FFFDF8" {...line} /></g>
}
