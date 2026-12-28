import type * as Deep from './deep'

/** Cửa vào gói 3D. Bắt đầu thẳng ở 2D thì gói này không được tải. */
let mod: typeof Deep | null = null, wait: Promise<void> | null = null, resting = 0
const subs = new Set<() => void>()
export const hasDeep = () => !!mod
export const onDeep = (f: () => void) => { subs.add(f); return () => { subs.delete(f) } }
export function loadDeep(): Promise<void> {
  return (wait ??= import('./deep').then((m) => { mod = m; subs.forEach((f) => f()) }, (e: unknown) => { wait = null; throw e }))
}
function deep() { if (!mod) throw new Error('Chưa tải phần 3D'); return mod }
export const world = () => deep().world()
export const dropWorld = () => { mod?.dropWorld() }
export const mount: typeof Deep.mount = (...a) => { stay(); const m = deep().mount(...a), stop = m.stop; return { ...m, stop() { stop(); if (flat) rest() } } }
export const createMarket: typeof Deep.createMarket = (...a) => { stay(); return deep().createMarket(...a) }
export const createParty: typeof Deep.createParty = (...a) => { stay(); return deep().createParty(...a) }
export const shootShelf: typeof Deep.shootShelf = (...a) => deep().shootShelf(...a)
export const shootDoll: typeof Deep.shootDoll = (...a) => deep().shootDoll(...a)
export const snapShape: typeof Deep.snapShape = (s) => deep().snapShape(s)
let flat = false
/** Đang ở 2D: cảnh 3D mở riêng lẻ (xem lại ảnh cũ) đóng lại là trả bộ nhớ sau một lúc. */
export const settle = (v: boolean) => { flat = v; if (v) rest(); else stay() }
/** Bỏ hẳn bộ vẽ 3D hỏng để lần thử sau dựng lại từ đầu. */
export const drop = () => { clearTimeout(resting); mod?.dropWorld(); mod?.dropGl() }
/** Ở lại 2D một lúc thì trả hết bộ nhớ đồ họa. Góc nhìn đã được nhớ riêng nên quay lại vẫn như cũ. */
export function rest(ms = 15_000) { clearTimeout(resting); if (mod) resting = window.setTimeout(drop, ms) }
export const stay = () => clearTimeout(resting)
