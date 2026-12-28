import * as T from 'three'
import { FASHIONS, type Slot } from '../data/fashion'
import type { Outfit } from '../engine/outfit'
import { Frame, type Plan } from '../engine/plan'
import { DOLL_CAPS, makeDoll, REST, type Move } from './doll'
import { chestOf, drawFrame } from './frame'
import { gl, shoot, type Gl } from './gl'
import { drawLining } from './hall'
import { shapeOf, UNIT } from './models'
import { bake, type Put } from './rig'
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
