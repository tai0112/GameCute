import { useEffect, useState, type ReactNode } from 'react'
import * as T from 'three'
import { FASHIONS, type Slot } from '../data/fashion'
import { decorItems, decorPlan } from '../engine/decor'
import type { Outfit } from '../engine/outfit'
import { Frame, type Plan } from '../engine/plan'
import type { Backdrop, Layout } from '../engine/save'
import { DOLL_CAPS, makeDoll, REST, type Move } from './doll'
import { gl, shoot, type Gl } from './gl'
import { chestOf, drawFrame, drawLining, SKY } from './hall'
import { shapeOf, UNIT } from './models'
import { FashionIcon, PrincessPicture } from './Princess'
import { bake, mat, type Put } from './rig'
import { ShelfPicture } from './Shelf'
import { Pile, Soft } from './three'
import type { Item } from './world'

/** Bàn chụp dùng lại cho mọi ảnh nhỏ: một cảnh riêng, không đụng tới căn phòng đang hiển thị. */
let bench: { owner: Gl; scene: T.Scene; pile: Pile; shade: Soft; doll: ReturnType<typeof makeDoll> } | null = null
function table() {
  const g = gl()
  if (bench?.owner !== g) { const scene = new T.Scene(); bench = { owner: g, scene, pile: new Pile(g.kit, scene, DOLL_CAPS), shade: new Soft(scene, 4, 1), doll: makeDoll() } }
  return bench!
}
function lens(x: number, y: number, z: number, wide: number, high: number, yaw: number, pitch: number) {
  const c = new T.OrthographicCamera(-wide / 2, wide / 2, high / 2, -high / 2, 0.1, 120), o = Math.cos(pitch) * 60
  c.position.set(x + Math.sin(yaw) * o, y + Math.sin(pitch) * 60, z + Math.cos(yaw) * o); c.lookAt(x, y, z); c.updateMatrixWorld()
  return c
}
/** Chụp tủ với các món đã cho. `outline` chỉ vẽ bóng một màu, dành cho màn đoán hình. */
export function shootShelf(plan: Plan, items: Item[], outline: boolean, w: number, h: number): string {
  const { scene } = table(), g = gl(), f = new Frame(plan), chest = chestOf(f), group = new T.Group(); scene.add(group)
  const body = bake(g.kit, group, (put) => drawFrame(put, f, chest)), lining = drawLining(group, f)
  const goods = bake(g.kit, group, (put: Put) => { for (const x of items) {
    const c = f.slots[x.cell], s = x.at ?? { x: c.x, y: c.y, z: 0, s: Math.min(1, (c.w * 0.98) / Math.max(shapeOf(x.model).w, 0.6)), r: 0 }, cos = Math.cos(s.r), sin = Math.sin(s.r)
    for (const p of shapeOf(x.model).parts) put(p.geo, outline ? '#7a5470' : p.color, s.x + (p.at[0] * cos + p.at[2] * sin) * s.s, s.y + p.at[1] * s.s, s.z + (-p.at[0] * sin + p.at[2] * cos) * s.s, p.size[0] * s.s, p.size[1] * s.s, p.size[2] * s.s, outline ? 'matte' : p.finish, p.rx, s.r, p.rz)
  } })
  const top = f.top + (plan.look ? 1.9 : 1.1), low = -1.9, high = top - low, wide = f.width + 0.7, k = Math.max(wide / w, high / h)
  const pic = shoot(scene, lens(0, (top + low) / 2, 0, k * w, k * h, 0, 0.12), w, h, null).toDataURL('image/png')
  for (const p of [body, goods]) p.dispose(); lining.dispose(); scene.remove(group)
  return pic
}
const VIEW: Record<Slot, [y: number, high: number]> = { hair: [232, 220], dress: [102, 176], top: [152, 84], bottom: [98, 130], shoes: [22, 62], head: [262, 212], bag: [84, 84], jewel: [168, 66] }
export function shootDoll(outfit: Outfit, slot: Slot | null, w: number, h: number, sky: string | null, yaw = 0.4, pitch = slot === 'shoes' ? 0.45 : 0.12, move?: Partial<Move>): string {
  const { scene, doll, pile, shade } = table(), ear = slot === 'jewel' && FASHIONS.get(outfit.jewel ?? '')?.cut.startsWith('tai'), [y, high] = slot ? (ear ? [236, 150] : VIEW[slot]) : [178, 392], k = Math.max(high * UNIT / h, ((slot === 'dress' ? 170 : slot === 'bag' ? 76 : slot === 'head' ? 214 : slot === 'hair' ? 226 : slot ? high * 0.9 : 286) * UNIT) / w)
  doll.dress(outfit, slot); pile.begin(); shade.begin()
  // Vài nhịp để tay về đúng chỗ trước khi chụp.
  for (let i = 0; i < 2; i++) { pile.begin(); shade.begin(); doll.draw(pile, shade, 0, 0, true, move && { ...REST, ...move }) }
  pile.end(); shade.end()
  const pic = shoot(scene, lens(0, y * UNIT, 0, k * w, k * h, yaw, pitch), w, h, sky).toDataURL('image/png')
  pile.begin(); pile.end(); shade.begin(); shade.end()
  return pic
}
export { mat }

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
const Shot = ({ src, alt, ratio, spare }: { src: string | null; alt: string; ratio: string; spare: ReactNode }) => (src === '' ? <>{spare}</> : <img className="shot3" src={src ?? 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw=='} alt={alt} draggable={false} style={{ aspectRatio: ratio }} />)

export function ShelfShot({ layout, big }: { layout: Layout; big?: boolean }) {
  const k = big ? 3 : 1.4, w = Math.round(200 * k), h = Math.round(190 * k), items = JSON.stringify([layout.items.map((i) => [i.model, i.tier, i.u, i.r]), layout.stickers.map((s) => [s.kind, s.x, s.y, s.back])])
  return <Shot src={useShot(`ke:${layout.shelf}:${layout.rows}:${w}:${items}`, () => shootShelf(decorPlan(layout, 'dau'), decorItems(layout), false, w, h))} alt={layout.name} ratio="200/190" spare={<ShelfPicture layout={layout} />} />
}
export function PlanShot({ plan, items, outline, alt, spare }: { plan: Plan; items: Item[]; outline?: boolean; alt: string; spare: ReactNode }) {
  return <Shot src={useShot(`mau:${plan.key}:${outline}:${items.map((i) => i.cell + i.model).join()}`, () => shootShelf(plan, items, !!outline, 640, 600))} alt={alt} ratio="640/600" spare={spare} />
}
export function DollShot({ outfit, backdrop }: { outfit: Outfit; backdrop: Backdrop }) {
  return <Shot src={useShot(`may:${JSON.stringify(outfit)}:${backdrop}`, () => shootDoll(outfit, null, 300, 380, SKY[backdrop].sky))} alt="Công chúa Mây" ratio="300/380" spare={<PrincessPicture outfit={outfit} backdrop={backdrop} />} />
}
export function WearShot({ id }: { id: string }) {
  const f = FASHIONS.get(id)!
  return <Shot src={useShot(`do:${id}`, () => shootDoll({ [f.slot]: id }, f.slot, 168, 168, null))} alt="" ratio="1/1" spare={<FashionIcon id={id} />} />
}
