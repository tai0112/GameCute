import type { ReactNode } from 'react'
import type { DollAct } from '../art/doll'
import { AlbumTable, Bathtub2D, Bed2D, Bookshelf2D, CatCushion2D, Chair, Mirror, Mochi, Nightstand2D, NightWindow, Postcard, RoomProps2D, RoomShell, Toilet2D, TowelRack2D, VanitySink2D, Wardrobe, Window } from '../art/Room'
import { Princess } from '../art/Princess'
import { ShelfContents } from '../art/Shelf'
import { CaseArt } from '../art/Case'
import { FeastFloor, FeastWall, type Spots } from '../art/feast2'
import { decorItems, decorPlan } from '../engine/decor'
import type { RoomDecor, RoomSpace } from '../engine/plan'
import { MochiLive } from '../ui/Mochi2'
import { line } from '../art/base'
import { ROOMS, type RoomTheme } from '../data/shelves'
import type { Outfit } from '../engine/outfit'
import type { Layout } from '../engine/save'
import { shelfHeight } from '../engine/shelf'
import { onKey } from '../ui/useDrag'

type Spot = [x: number, y: number, scale: number]
interface Plan { w: number; h: number; floor: number; window: Spot | null; mirror: Spot; shelf: Spot; wardrobe: Spot; chair: Spot; table: Spot; princess: Spot; rug: [number, number, number, number] }
/** Hai cách kê phòng cho màn hình dọc và ngang. */
export const PLANS: Record<'tall' | 'wide', Plan> = {
  tall: { w: 400, h: 690, floor: 455, window: null, mirror: [14, 66, 1.04], shelf: [186, 62, 0.56], wardrobe: [270, 344, 0.78], chair: [8, 332, 0.84], table: [6, 566, 0.86], princess: [98, 300, 0.92], rug: [208, 640, 120, 30] },
  wide: { w: 1000, h: 600, floor: 445, window: [262, 60, 1], mirror: [50, 92, 1.2], shelf: [598, 66, 0.62], wardrobe: [842, 196, 1.12], chair: [36, 344, 1.12], table: [212, 420, 1.15], princess: [392, 136, 1.1], rug: [525, 545, 190, 34] },
}
const EMPTY: Layout = { id: '', name: '', shelf: 'keo', rows: 3, wall: 'kem', even: false, items: [], stickers: [], borrowed: [] }
const at = ([x, y, s]: Spot) => `translate(${x} ${y}) scale(${s})`

/** `apart`: nhãn tên được vẽ riêng ở lớp trên cùng để đồ tiệc không che. */
function Spotlight({ label, x, y, onClick, children, apart }: { label: string; x: number; y: number; onClick?: () => void; children: ReactNode; apart?: boolean }) {
  if (!onClick) return <g>{children}</g>
  return (
    <g className="spot" role="button" tabIndex={0} aria-label={label} onClick={onClick} onKeyDown={onKey(onClick)}>
      {children}
      {!apart && <Tag label={label} x={x} y={y} />}
    </g>
  )
}
function Tag({ label, x, y, onClick }: { label: string; x: number; y: number; onClick?: () => void }) {
  const w = label.length * 8.1 + 26
  return <g className="tag" transform={`translate(${x} ${y})`} onClick={onClick} style={onClick && { cursor: 'pointer' }} aria-hidden={onClick ? true : undefined}><rect x={-w / 2} y={-15} width={w} height={30} rx={15} fill="#FFFDF8" {...line} /><text textAnchor="middle" y={5.500} fontSize={15} fontWeight={700} fill="#50334B">{label}</text></g>
}
export interface RoomActions { levels: () => void; decor: () => void; dress: () => void; album: () => void; mochi: () => void }
/** Chỗ bày tiệc của từng cách kê phòng. */
const PARTY: Record<'tall' | 'wide', Omit<Spots, 'w' | 'h' | 'floor' | 'rug'>> = {
  tall: { table: [330, 588], gifts: [262, 672], mirror: [93, 150, 72, 84], balls: [[168, 86], [374, 316]], roses: [150, 270], stars: [150, 392, 26], pack: 0.72, prizes: [66, 288, 25] },
  wide: { table: [742, 486], gifts: [905, 566], mirror: [141, 196, 84, 98], balls: [[556, 120], [958, 96]], roses: [294, 72], stars: [440, 590, 20], pack: 1, prizes: [332, 296, 36] },
}

/** Hiệu ứng dễ thương trên nhân vật 2D theo hoạt động đang thực hiện. */
function ActFx2D({ act, x, y }: { act?: DollAct | null; x: number; y: number }) {
  if (!act) return null
  if (act === 'hat') return (
    <g className="actFx2d floatFx" transform={`translate(${x} ${y})`} aria-hidden="true">
      <text x={-42} y={-10} fontSize={22} fill="#e0568b">♪</text>
      <text x={32} y={-24} fontSize={24} fill="#8c63d6">♫</text>
      <text x={54} y={4} fontSize={18} fill="#f29b4b">♪</text>
    </g>
  )
  if (act === 'nhay' || act === 'votay' || act === 'vuon') return (
    <g className="actFx2d floatFx" transform={`translate(${x} ${y})`} aria-hidden="true">
      <text x={-46} y={-14} fontSize={20} fill="#f6b447">✦</text>
      <text x={38} y={-20} fontSize={22} fill="#ff74a4">♥</text>
      <text x={52} y={8} fontSize={18} fill="#9e7ef0">✦</text>
    </g>
  )
  if (act === 'uong') return (
    <g className="actFx2d floatFx" transform={`translate(${x} ${y})`} aria-hidden="true">
      <text x={-36} y={-6} fontSize={22}>🍵</text>
      <text x={30} y={-18} fontSize={18} fill="#e07aa0">♨</text>
    </g>
  )
  if (act === 'meo') return (
    <g className="actFx2d floatFx" transform={`translate(${x} ${y})`} aria-hidden="true">
      <text x={-38} y={-14} fontSize={20} fill="#ff6d9d">♥</text>
      <text x={32} y={-22} fontSize={20} fill="#ff98b8">🐾</text>
    </g>
  )
  if (act === 'rua') return (
    <g className="actFx2d floatFx" transform={`translate(${x} ${y})`} aria-hidden="true">
      <text x={-44} y={-8} fontSize={20}>🫧</text>
      <text x={36} y={-18} fontSize={20} fill="#5dc6d6">✨</text>
    </g>
  )
  return null
}

/** Cảnh phòng. Không truyền `actions` thì ra bản sạch để chụp ảnh. */
export function RoomContents({ princess = 'Mây', plan, room, shelf, outfit, actions, feast, calm, space = 'khach', decor, act, onAct }: { princess?: string; plan: Plan; room: RoomTheme; shelf: Layout | null; outfit: Outfit; actions?: RoomActions; /** Có danh sách tiệc (kể cả rỗng) là tranh mới; ảnh cũ không có thì vẽ như cũ. */ feast?: number[]; calm?: boolean; space?: RoomSpace; decor?: RoomDecor; act?: DollAct | null; onAct?: (a: DollAct) => void }) {
  const wide = plan === PLANS.wide
  const rugColor = decor?.rug ?? (space === 'ngu' ? '#dfd0ff' : space === 'tam' ? '#fff4e8' : ROOMS[room].rug)
  const bareOutfit: Outfit = { hair: outfit.hair, ...(outfit.head ? { head: outfit.head } : {}) }
  const actCls = act === 'nhay' ? 'may2d-dance' : act === 'hat' || act === 'votay' ? 'may2d-sway' : ''

  if (space === 'ngu') {
    const bed: Spot = wide ? [330, 315, 1.38] : [80, 318, 1.15]
    const stand: Spot = wide ? [210, 340, 1.15] : [6, 360, 0.85]
    const book: Spot = wide ? [740, 265, 1.25] : [264, 210, 1.0]
    const chair: Spot = wide ? [52, 378, 1.06] : [14, 512, 0.84]
    const mochiSpot: Spot = wide ? [785, 480, 1.05] : [272, 560, 0.92]
    const maySpot: Spot = act === 'ngoi' || act === 'uong'
      ? (wide ? [30, 260, 0.92] : [6, 405, 0.72])
      : (wide ? [580, 175, 1.08] : [118, 358, 0.88])
    return (
      <>
        <RoomShell theme={room} w={plan.w} h={plan.h} floor={plan.floor} decor={decor} space="ngu" />
        <g transform={wide ? 'translate(430 68) scale(1.12)' : 'translate(142 62) scale(0.95)'}><NightWindow /></g>
        <ellipse cx={plan.rug[0]} cy={plan.rug[1]} rx={plan.rug[2]} ry={plan.rug[3]} fill={rugColor} {...line} />
        <ellipse cx={plan.rug[0]} cy={plan.rug[1]} rx={plan.rug[2] - 14} ry={plan.rug[3] - 8} fill="none" stroke="#FFF" strokeWidth={3} strokeDasharray="8 8" />
        <g transform={at(stand)}><Nightstand2D /></g>
        <Spotlight label="Tủ sách" x={book[0] + 64 * book[2]} y={book[1] + 184 * book[2]} onClick={onAct ? () => onAct('vuon') : undefined}>
          <g transform={at(book)}><Bookshelf2D /></g>
        </Spotlight>
        <Spotlight label={act === 'ngu' ? 'Đang ngủ' : 'Đi ngủ'} x={bed[0] + 110 * bed[2]} y={bed[1] + 174 * bed[2]} onClick={onAct ? () => onAct('ngu') : undefined}>
          <g transform={at(bed)}>
            <Bed2D blanket={act !== 'ngu'} accent={decor?.accent} />
            {act === 'ngu' && (
              <g>
                {/* Mây nằm đắp chăn mặc áo ngủ */}
                <g transform="translate(46 28) scale(0.54)">
                  <Princess outfit={bareOutfit} />
                </g>
                <path d="M16 108 H204 V142 Q204 152 190 152 H30 Q16 152 16 142Z" fill={decor?.accent ?? '#FF98BA'} {...line} />
                <path d="M16 108 H204 V120 Q176 126 152 119 Q126 126 110 119 Q94 126 68 119 Q44 126 16 120Z" fill="#FFF7EA" {...line} />
                <g className="zzz2d" aria-hidden="true">
                  <text x={156} y={56} fontSize={18} fontWeight={900} fill="#8c5cd6">z</text>
                  <text x={172} y={40} fontSize={23} fontWeight={900} fill="#8c5cd6">Z</text>
                  <text x={190} y={22} fontSize={28} fontWeight={900} fill="#8c5cd6">Z</text>
                </g>
              </g>
            )}
          </g>
        </Spotlight>
        <Spotlight label="Ghế nghỉ" x={chair[0] + 70 * chair[2]} y={chair[1] + 156 * chair[2]} onClick={onAct ? () => onAct('ngoi') : undefined}>
          <g transform={at(chair)}><Chair accent={decor?.accent} /></g>
        </Spotlight>
        <RoomProps2D space="ngu" props={decor?.props} wide={wide} accent={decor?.accent} />
        <Spotlight label="Mochi" x={mochiSpot[0] + 58 * mochiSpot[2]} y={mochiSpot[1] + 74 * mochiSpot[2]} onClick={actions?.mochi}>
          <g transform={at(mochiSpot)}>
            <CatCushion2D />
            <g transform="translate(10 -12) scale(0.9)"><Mochi pose="sleep" /></g>
          </g>
        </Spotlight>
        {act !== 'ngu' && (
          <g transform={at(maySpot)} className={`spot ${actCls}`} role={actions ? 'button' : undefined} tabIndex={actions ? 0 : undefined} aria-label={actions && `Mở tủ đồ cho ${princess}`} onClick={actions?.dress} onKeyDown={actions && onKey(actions.dress)}>
            <Princess outfit={outfit} />
            <ActFx2D act={act} x={120} y={42} />
          </g>
        )}
      </>
    )
  }

  if (space === 'tam') {
    const tub: Spot = wide ? [110, 352, 1.32] : [20, 396, 1.06]
    const sink: Spot = wide ? [460, 224, 1.24] : [238, 222, 1.02]
    const toilet: Spot = wide ? [742, 344, 1.22] : [278, 444, 0.98]
    const rack: Spot = wide ? [710, 178, 1.06] : [36, 206, 0.95]
    const mochiSpot: Spot = wide ? [624, 496, 0.95] : [142, 578, 0.85]
    const maySpot: Spot = act === 'rua'
      ? (wide ? [444, 210, 0.98] : [186, 266, 0.82])
      : act === 'vesinh'
        ? (wide ? [700, 286, 0.84] : [238, 412, 0.72])
        : (wide ? [370, 180, 1.06] : [100, 326, 0.88])
    return (
      <>
        <RoomShell theme={room} w={plan.w} h={plan.h} floor={plan.floor} decor={decor} space="tam" />
        <g transform={wide ? 'translate(178 72) scale(1.06)' : 'translate(140 62) scale(0.92)'}><Window /></g>
        <g transform={at(rack)}><TowelRack2D /></g>
        <ellipse cx={plan.rug[0]} cy={plan.rug[1]} rx={plan.rug[2]} ry={plan.rug[3]} fill={rugColor} {...line} />
        <ellipse cx={plan.rug[0]} cy={plan.rug[1]} rx={plan.rug[2] - 14} ry={plan.rug[3] - 8} fill="none" stroke="#FFF" strokeWidth={3} strokeDasharray="8 8" />
        <Spotlight label="Rửa mặt" x={sink[0] + 64 * sink[2]} y={sink[1] + 204 * sink[2]} onClick={onAct ? () => onAct('rua') : undefined}>
          <g transform={at(sink)}><VanitySink2D /></g>
        </Spotlight>
        <Spotlight label="Đi vệ sinh" x={toilet[0] + 47 * toilet[2]} y={toilet[1] + 142 * toilet[2]} onClick={onAct ? () => onAct('vesinh') : undefined}>
          <g transform={at(toilet)}><Toilet2D /></g>
        </Spotlight>
        <Spotlight label={act === 'tam' ? 'Đang tắm bọt' : 'Tắm bọt'} x={tub[0] + 105 * tub[2]} y={tub[1] + 150 * tub[2]} onClick={onAct ? () => onAct('tam') : undefined}>
          <g transform={at(tub)}>
            {act === 'tam' && (
              <g transform="translate(30 -16) scale(0.62)">
                <Princess outfit={bareOutfit} />
              </g>
            )}
            <Bathtub2D foam accent={decor?.accent} />
            {act === 'tam' && (
              <g className="bubbles2d" aria-hidden="true">
                <circle cx={68} cy={22} r={8} fill="#FFFFFFCC" stroke="#9CE0EC" strokeWidth={2} />
                <circle cx={104} cy={8} r={11} fill="#FFFFFFCC" stroke="#9CE0EC" strokeWidth={2} />
                <circle cx={136} cy={24} r={7} fill="#FFFFFFCC" stroke="#9CE0EC" strokeWidth={2} />
              </g>
            )}
          </g>
        </Spotlight>
        <RoomProps2D space="tam" props={decor?.props} wide={wide} accent={decor?.accent} />
        <Spotlight label="Mochi" x={mochiSpot[0] + 52 * mochiSpot[2]} y={mochiSpot[1] + 92 * mochiSpot[2]} onClick={actions?.mochi}>
          <g transform={at(mochiSpot)}><Mochi pose="sit" /></g>
        </Spotlight>
        {act !== 'tam' && (
          <g transform={at(maySpot)} className={`spot ${actCls}`} role={actions ? 'button' : undefined} tabIndex={actions ? 0 : undefined} aria-label={actions && `Mở tủ đồ cho ${princess}`} onClick={actions?.dress} onKeyDown={actions && onKey(actions.dress)}>
            <Princess outfit={act === 'vesinh' ? bareOutfit : outfit} />
            {act === 'vesinh' && (
              <g>
                <rect x={54} y={168} width={132} height={156} rx={18} fill="#FFE9F2" {...line} />
                <text x={120} y={248} textAnchor="middle" fontSize={28}>✨</text>
              </g>
            )}
            <ActFx2D act={act} x={120} y={42} />
          </g>
        )}
      </>
    )
  }

  const l = shelf ?? EMPTY
  const [sx, sy, ss] = plan.shelf
  const drop = (3 - l.rows) * 118 * ss
  const mid = (s: Spot, half: number) => s[0] + half * s[2]
  const fun: Spots = { ...PARTY[wide ? 'wide' : 'tall'], w: plan.w, h: plan.h, floor: plan.floor, rug: plan.rug }, full = wide ? 47 : 28
  const tags: [string, number, number, (() => void) | undefined][] = [['Xếp theo mẫu', mid(plan.mirror, 76), plan.mirror[1] + 160 * plan.mirror[2], actions?.levels], ['Tự trang trí', mid(plan.shelf, 180), sy + shelfHeight(3) * ss + 12, actions?.decor], ['Thay đồ', mid(plan.wardrobe, 70), plan.wardrobe[1] + 252 * plan.wardrobe[2], actions?.dress], ['Mochi', plan.chair[0] + 56 * plan.chair[2], plan.chair[1] + 108 * plan.chair[2], actions?.mochi], ['Album', mid(plan.table, 70), plan.table[1] + 112 * plan.table[2], actions?.album]]
  return (
    <>
      <RoomShell theme={room} wall={feast ? shelf?.wall : undefined} w={plan.w} h={plan.h} floor={plan.floor} decor={decor} space="khach" />
      {plan.window && <g transform={at(plan.window)}><Window /></g>}
      {feast && <FeastWall has={feast} at={fun} />}
      <ellipse cx={plan.rug[0]} cy={plan.rug[1]} rx={plan.rug[2]} ry={plan.rug[3]} fill={rugColor} {...line} />
      <ellipse cx={plan.rug[0]} cy={plan.rug[1]} rx={plan.rug[2] - 14} ry={plan.rug[3] - 8} fill="none" stroke="#FFF" strokeWidth={3} strokeDasharray="8 8" />
      <Spotlight label="Xếp theo mẫu" x={mid(plan.mirror, 76)} y={plan.mirror[1] + 160 * plan.mirror[2]} onClick={actions?.levels} apart={!!feast}>
        <g transform={at(plan.mirror)}><Mirror /><g transform="translate(98 104)"><Postcard /></g></g>
      </Spotlight>
      <Spotlight label="Tự trang trí" x={mid(plan.shelf, 180)} y={sy + shelfHeight(3) * ss + 12} onClick={actions?.decor} apart={!!feast}>
        {feast ? <g transform={`translate(${sx + 180 * ss} ${sy + shelfHeight(3) * ss + 0.95 * -full}) scale(${full})`}><CaseArt plan={decorPlan(l, room)} items={decorItems(l)} /></g> : <g transform={`translate(${sx} ${sy + drop}) scale(${ss})`}><ShelfContents layout={l} /></g>}
      </Spotlight>
      <Spotlight label="Thay đồ" x={mid(plan.wardrobe, 70)} y={plan.wardrobe[1] + 252 * plan.wardrobe[2]} onClick={actions?.dress} apart={!!feast}>
        <g transform={at(plan.wardrobe)}><Wardrobe /></g>
      </Spotlight>
      {feast ? <><g transform={at(plan.chair)}><Chair accent={decor?.accent} /></g><Spotlight label="Mochi" x={plan.chair[0] + 56 * plan.chair[2]} y={plan.chair[1] + 108 * plan.chair[2]} onClick={actions?.mochi} apart><g transform={`translate(${plan.chair[0] + 44 * plan.chair[2]} ${plan.chair[1] + 88 * plan.chair[2]}) scale(${36 * plan.chair[2]})`}><MochiLive live={!!actions} calm={calm} /></g></Spotlight></> : <g transform={at(plan.chair)}><Chair accent={decor?.accent} /><g transform="translate(16 40)"><Mochi pose="sleep" /></g></g>}
      <RoomProps2D space="khach" props={decor?.props} wide={wide} accent={decor?.accent} />
      <g transform={at(plan.princess)} className={`${actions ? 'spot ' : ''}${actCls}`} role={actions ? 'button' : undefined}
        tabIndex={actions ? 0 : undefined} aria-label={actions && `Mở tủ đồ cho ${princess}`}
        onClick={actions?.dress} onKeyDown={actions && onKey(actions.dress)}>
        <Princess outfit={outfit} />
        <ActFx2D act={act} x={120} y={40} />
      </g>
      <Spotlight label="Album" x={mid(plan.table, 70)} y={plan.table[1] + 112 * plan.table[2]} onClick={actions?.album} apart={!!feast}>
        <g transform={at(plan.table)}><AlbumTable /></g>
      </Spotlight>
      {feast && <FeastFloor has={feast} at={fun} />}
      {feast && actions && tags.map(([label, x, y, f]) => <Tag key={label} label={label} x={x} y={y} onClick={f} />)}
    </>
  )
}
/** Ảnh phòng: kệ yêu thích và bộ đồ đang mặc trong một khung hình. */
export function RoomPicture({ room, shelf, outfit, feast }: { room: RoomTheme; shelf: Layout | null; outfit: Outfit; feast?: number[] }) {
  const p = PLANS.tall
  return <svg xmlns="http://www.w3.org/2000/svg" viewBox={`0 ${feast ? 0 : 40} ${p.w} ${p.h - (feast ? 0 : 40)}`} role="img" aria-label="Căn phòng của Mây"><RoomContents plan={p} room={room} shelf={shelf} outfit={outfit} feast={feast} /></svg>
}
