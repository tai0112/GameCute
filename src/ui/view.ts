import { useSyncExternalStore } from 'react'
import { drop, hasDeep, loadDeep, onDeep, settle } from '../art/lazy'

/**
 * Lựa chọn hình ảnh của thiết bị này. Ba điều tách riêng:
 * `want` là chế độ người chơi muốn (được ghi nhớ), `fault` là 3D đang tạm lỗi (không ghi nhớ),
 * `grid` là lưới trợ năng. `pic` là thứ nên hiện lúc này.
 */
export type Look = '2d' | '3d'
export interface View { want: Look; grid: boolean; fault: boolean; /** 3D chạy được và đang được chọn. */ solid: boolean; pic: Look | 'luoi' }
const KEY = 'bbisummer-hinh'
let able: boolean | null = null
/** Máy này có WebGL 2 không. Khung thử được trả lại ngay. */
export function canSolid() {
  if (able !== null) return able
  try { const g = document.createElement('canvas').getContext('webgl2'); able = !!g; g?.getExtension('WEBGL_lose_context')?.loseContext() } catch { able = false }
  return able
}
let want: Look = '3d', grid = false, fault = false, now: View = { want, grid, fault, solid: false, pic: '2d' }
const subs = new Set<() => void>()
function tell() {
  const solid = want === '3d' && !fault && hasDeep(), next: View = { want, grid, fault, solid, pic: grid ? 'luoi' : solid ? '3d' : '2d' }
  if ((Object.keys(next) as (keyof View)[]).every((k) => next[k] === now[k])) return
  now = next
  settle(next.pic !== '3d')
  subs.forEach((f) => f())
}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify({ want, grid })) } catch { /* Chỉ mất lựa chọn khi tải lại. */ } }
onDeep(tell)
const bring = () => { if (want === '3d' && !fault && !hasDeep()) loadDeep().catch(failed) }
/** Đọc lựa chọn cũ. Chọn 3D thì tải sẵn gói 3D trước khi vẽ màn hình đầu tiên; chọn 2D thì không tải. */
export async function openView() {
  try { const v = JSON.parse(localStorage.getItem(KEY) ?? 'null'); if (v?.want === '2d') want = '2d'; grid = v?.grid === true } catch { /* Dùng mặc định. */ }
  if (want === '3d') { if (!canSolid()) fault = true; else await loadDeep().catch(() => { fault = true }) }
  tell()
}
export const getView = () => now
export const useView = () => useSyncExternalStore((f) => { subs.add(f); return () => { subs.delete(f) } }, getView)
export function pick(v: Look) {
  // Bấm lại 3D sau khi lỗi cũng là thử lại.
  want = v; grid = false; if (v === '3d' && fault) { drop(); able = null; fault = !canSolid() } else if (v === '3d') fault = !canSolid()
  save(); bring(); tell()
}
export function setGrid(v: boolean) { grid = v; save(); tell() }
/** 3D vừa hỏng: tạm về 2D, không đổi lựa chọn đã nhớ và không tự nhảy lại 3D. */
export function failed() { if (fault || want !== '3d') return; fault = true; tell() }
