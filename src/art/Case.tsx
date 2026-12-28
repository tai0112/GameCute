import { memo } from 'react'
import { WALLS } from '../data/shelves'
import { Frame, type Plan } from '../engine/plan'
import type { Outfit } from '../engine/outfit'
import { MochiLive } from '../ui/Mochi2'
import { INK } from './base'
import { Princess } from './Princess'
import { draftCase, draftItem, ROOF } from './draft'
import { blend, floorOf } from './frame'
import { shapeOf } from './models'
import { styleOf } from './looks'
import type { Item } from './world'

/** Bóng mẫu: giữ dáng, bỏ hết màu và nét bên trong. */
const shade = (svg: string) => svg.replace(/(fill|stroke)="#[0-9a-fA-F]{3,6}"/g, '$1="#c9a3b8"').replace(/ opacity="[^"]*"/g, '').replace(/ fill-opacity="[^"]*"/g, '')
const spot = (f: Frame, x: Item) => { if (x.at) return x.at; const c = f.slots[x.cell], s = shapeOf(x.model); return { x: c.x, y: c.y, z: 0, s: Math.min(1, (c.w * 0.98) / Math.max(s.w, 0.6)), r: 0 } }
/** Tủ cùng những món đang bày, dạng một nhóm SVG. Gốc ở tâm tủ, y = 0 là mặt khay dưới cùng. */
export const CaseArt = memo(function CaseArt({ plan, items, outline }: { plan: Plan; items: Item[]; outline?: boolean }) {
  const f = new Frame(plan), all = items.map((x) => ({ x, at: spot(f, x) })).filter((v) => v.at && v.at.z > -0.4).sort((a, b) => a.at.z - b.at.z)
  return <g><g dangerouslySetInnerHTML={{ __html: draftCase(plan) }} />{all.map(({ x, at }) => <g key={x.id} transform={`translate(${at.x.toFixed(3)} ${(-at.y).toFixed(3)}) scale(${at.s.toFixed(3)})`}><ellipse ry=".08" rx={shapeOf(x.model).w * 0.54} fill="#8a4a5e" opacity={at.z > 0.5 ? 0 : 0.28} /><g dangerouslySetInnerHTML={{ __html: outline ? shade(draftItem(x.model, at.r)) : draftItem(x.model, at.r) }} /></g>)}</g>
})
/** Ảnh 2D trọn vẹn của một chiếc tủ, tự chứa mọi thứ nên lưu thành PNG được. */
export function CasePicture({ plan, items, outline, title, plain, beside }: { plan: Plan; items: Item[]; outline?: boolean; title?: string; plain?: boolean; /** Mây và Mochi đứng cạnh tủ trong ảnh kỷ niệm. */ beside?: Outfit }) {
  const f = new Frame(plan), low = -floorOf(f) + 0.45, high = f.top + ROOF(plan), tall = Math.min(7, Math.max(4.6, f.top * 0.72)), extra = beside ? tall * 0.72 : 0, w = Math.max(f.width + 1.5 + extra, (high + low) * 0.94), h = Math.max(high + low, w * 0.9), top = -high - (h - high - low) / 2, tint = plan.wall ? WALLS[plan.wall].bg : styleOf(plan)?.trim ?? '#ffd3dc'
  return (
    <svg xmlns="http://www.w3.org/2000/svg" className="shot3" viewBox={`${(-w / 2 - extra / 2).toFixed(2)} ${top.toFixed(2)} ${w.toFixed(2)} ${h.toFixed(2)}`} role="img" aria-label={title ?? ''}>
      {!plain && <><rect x={-w * 2} y={top - 1} width={w * 4} height={h + 2} fill={blend(tint, '#ffffff', 0.62)} /><rect x={-w * 2} y={low - 0.95} width={w * 4} height={h} fill="#f8e6d3" /><rect x={-w * 2} y={low - 1.05} width={w * 4} height=".16" fill="#fffaf2" stroke={INK} strokeWidth=".02" /></>}
      <CaseArt plan={plan} items={items} outline={outline} />
      {beside && <><g transform={`translate(${(-f.width / 2 - 0.4 - tall * 0.36).toFixed(2)} ${(low - 0.2).toFixed(2)}) scale(${(tall / 366).toFixed(4)}) translate(-120 -366)`}><Princess outfit={beside} /></g><g transform={`translate(${(-f.width / 2 - 0.5).toFixed(2)} ${(low - 0.02).toFixed(2)}) scale(${(tall * 0.17).toFixed(2)})`}><MochiLive /></g></>}
    </svg>
  )
}
