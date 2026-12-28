import { useEffect, useState, type ReactNode } from 'react'
import { FASHIONS } from '../data/fashion'
import { decorItems, decorPlan } from '../engine/decor'
import type { Outfit } from '../engine/outfit'
import type { Plan } from '../engine/plan'
import type { Backdrop, Layout } from '../engine/save'
import { SKY } from './frame'
import { shootDoll, shootShelf } from './lazy'
import { FashionIcon, PrincessPicture } from './Princess'
import { CasePicture } from './Case'
import { useView } from '../ui/view'
import type { Item } from './world'


// ───── Hàng đợi ảnh: mỗi khung hình một ảnh, nhớ lại theo khóa.
const done = new Map<string, string>(), queue: (() => void)[] = []
let running = false
function run() { const f = queue.shift(); if (!f) { running = false; return } f(); requestAnimationFrame(run) }
/** Ảnh 3D theo khóa; trả về null khi chưa có, '' khi máy không có WebGL. */
export function useShot(key: string, make: () => string): string | null {
  const [src, set] = useState<string | null>(() => done.get(key) ?? null)
  useEffect(() => {
    const old = done.get(key)
    if (old !== undefined) { set(old); return }
    let live = true
    set(null)
    queue.push(() => { if (!live) return; let s = done.get(key); if (s === undefined) { try { s = make() } catch { s = '' } done.set(key, s); if (done.size > 160) done.delete(done.keys().next().value!) } set(s) })
    if (!running) { running = true; requestAnimationFrame(run) }
    return () => { live = false }
  }, [key])
  return src
}
const Shot = ({ src, alt, ratio }: { src: string | null; alt: string; ratio: string }) => <img className="shot3" src={src ?? 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw=='} alt={alt} draggable={false} style={{ aspectRatio: ratio }} />

/** Ảnh dựng từ mô hình khi đang ở 3D, tranh vẽ cùng dáng khi ở 2D. */
function Pic({ id, make, alt, ratio, spare }: { id: string; make: () => string; alt: string; ratio: string; spare: () => ReactNode }) {
  const { solid } = useView()
  return solid ? <Solid id={id} make={make} alt={alt} ratio={ratio} spare={spare} /> : <>{spare()}</>
}
const Solid = ({ id, make, alt, ratio, spare }: { id: string; make: () => string; alt: string; ratio: string; spare: () => ReactNode }) => { const src = useShot(id, make); return src === '' ? <>{spare()}</> : <Shot src={src} alt={alt} ratio={ratio} /> }
export function ShelfShot({ layout, big }: { layout: Layout; big?: boolean }) {
  const k = big ? 3 : 1.4, w = Math.round(200 * k), h = Math.round(190 * k), items = JSON.stringify([layout.items.map((i) => [i.model, i.tier, i.u, i.r]), layout.stickers.map((s) => [s.kind, s.x, s.y, s.back])])
  return <Pic id={`ke:${layout.shelf}:${layout.rows}:${w}:${items}`} make={() => shootShelf(decorPlan(layout, 'dau'), decorItems(layout), false, w, h)} alt={layout.name} ratio="200/190" spare={() => <CasePicture plan={decorPlan(layout, 'dau')} items={decorItems(layout)} title={layout.name} plain={!big} />} />
}
export function PlanShot({ plan, items, outline, alt, plain }: { plan: Plan; items: Item[]; outline?: boolean; alt: string; plain?: boolean }) {
  return <Pic id={`mau:${plan.key}:${outline}:${items.map((i) => i.cell + i.model).join()}`} make={() => shootShelf(plan, items, !!outline, 640, 600)} alt={alt} ratio="640/600" spare={() => <CasePicture plan={plan} items={items} outline={outline} title={alt} plain={plain} />} />
}
export function DollShot({ outfit, backdrop }: { outfit: Outfit; backdrop: Backdrop }) {
  return <Pic id={`may:${JSON.stringify(outfit)}:${backdrop}`} make={() => shootDoll(outfit, null, 300, 380, SKY[backdrop].sky)} alt="Công chúa Mây" ratio="300/380" spare={() => <PrincessPicture outfit={outfit} backdrop={backdrop} />} />
}
export function WearShot({ id }: { id: string }) {
  const f = FASHIONS.get(id)!
  return <Pic id={`do:${id}`} make={() => shootDoll({ [f.slot]: id }, f.slot, 168, 168, null)} alt="" ratio="1/1" spare={() => <FashionIcon id={id} />} />
}
