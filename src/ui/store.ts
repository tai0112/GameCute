import { useMemo, useSyncExternalStore } from 'react'
import { ownedFrom } from '../data/rewards'
import { newSave, parseSave, type Save } from '../engine/save'

const DB = 'bbisummer-princes', STORE = 'save', KEY = 'main'
let state = newSave()
let db: IDBDatabase | null = null
const listeners = new Set<() => void>()
interface CloudHooks { onSaveChanged?: () => void; onPhotoPut?: (id: string, url: string) => void; onPhotoDrop?: (id: string) => void }
let cloudHooks: CloudHooks = {}
export function registerCloudHooks(h: CloudHooks) { cloudHooks = h }
/** Lý do game không lưu được, hiện cho người chơi biết. */
export let saveProblem = ''

const wrap = <T,>(r: IDBRequest<T>) => new Promise<T>((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error) })

export async function loadSave() {
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
  state = newSave(calm)
  let raw: unknown
  try {
    const open = indexedDB.open(DB, 1)
    open.onupgradeneeded = () => open.result.createObjectStore(STORE)
    db = await wrap(open)
    raw = await wrap(db.transaction(STORE).objectStore(STORE).get(KEY))
  } catch {
    db = null
    saveProblem = 'Trình duyệt đang chặn lưu dữ liệu. Bé vẫn chơi được, nhưng tiến độ sẽ mất khi đóng trang.'
    return
  }
  // Có bản tạm nghĩa là trang đã đóng trước khi IndexedDB ghi xong, nên bản tạm mới hơn.
  const pending = readPending()
  if (pending) raw = pending
  if (!raw) return
  try { state = parseSave(raw) } catch {
    // Không ghi đè bản lưu chưa đọc được: có thể nó đến từ phiên bản mới hơn.
    db = null
    saveProblem = 'Chưa đọc được bản lưu trên máy này, nên game tạm chơi mà không lưu. Bé thử tải lại trang nhé.'
  }
}
const PENDING = 'bbisummer-princes-pending'
let turn = 0
function readPending(): unknown {
  try { const t = localStorage.getItem(PENDING); return t ? JSON.parse(t) : null } catch { return null }
}
function persist() {
  if (!db) return
  const mine = ++turn
  // Ghi đồng bộ trước: tải lại trang ngay sau khi thả sẽ hủy lượt ghi IndexedDB còn dở.
  try { localStorage.setItem(PENDING, JSON.stringify(state)) } catch { /* Hết chỗ thì vẫn còn IndexedDB. */ }
  try {
    const tx = db.transaction(STORE, 'readwrite')
    tx.objectStore(STORE).put(state, KEY)
    tx.onerror = tx.onabort = () => { saveProblem = 'Máy đã hết chỗ lưu. Bé xóa bớt ảnh trong album hoặc xuất bản lưu nhé.'; listeners.forEach((l) => l()) }
    tx.oncomplete = () => { saveProblem = ''; if (mine === turn) try { localStorage.removeItem(PENDING) } catch { /* bỏ qua */ } }
  } catch { saveProblem = 'Chưa lưu được thay đổi vừa rồi.' }
}
// ───── Tệp ảnh 3D: mỗi ảnh một khóa riêng, không làm nặng bản lưu chính.
const images = new Map<string, string>()
export const okImage = (v: unknown): v is string => typeof v === 'string' && /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(v) && v.length < 4_000_000
export function putImage(id: string, url: string, fromCloud = false) {
  images.set(id, url)
  try { db?.transaction(STORE, 'readwrite').objectStore(STORE).put(url, `img:${id}`) } catch { /* Ảnh vẫn dựng lại được từ trạng thái. */ }
  if (!fromCloud) cloudHooks.onPhotoPut?.(id, url)
}
export async function getImage(id: string): Promise<string | null> {
  const had = images.get(id)
  if (had || !db) return had ?? null
  try { const v = await wrap(db.transaction(STORE).objectStore(STORE).get(`img:${id}`)); if (okImage(v)) { images.set(id, v); return v } } catch { /* Coi như không có. */ }
  return null
}
export function dropImage(id: string) { images.delete(id); try { db?.transaction(STORE, 'readwrite').objectStore(STORE).delete(`img:${id}`) } catch { /* bỏ qua */ }; cloudHooks.onPhotoDrop?.(id) }
/** Bản xuất gồm cả tệp ảnh, để chuyển sang máy khác không mất ảnh gốc. */
export async function exportSave() {
  const out: Record<string, string> = {}
  for (const p of state.album) if (p.view) { const v = await getImage(p.id); if (v) out[p.id] = v }
  return JSON.stringify({ ...state, images: out })
}
export function importImages(raw: unknown, next: Save) {
  const list = (raw as { images?: Record<string, unknown> })?.images
  if (list && typeof list === 'object') for (const p of next.album) if (Object.hasOwn(list, p.id) && okImage(list[p.id])) putImage(p.id, list[p.id] as string)
}
export const getSave = () => state
let saveTimer = 0
function flushDeferred() {
  if (!saveTimer) return
  clearTimeout(saveTimer); saveTimer = 0
  persist()
}
if (typeof window !== 'undefined' && typeof document !== 'undefined') {
  addEventListener('pagehide', flushDeferred)
  document.addEventListener('visibilitychange', () => { if (document.hidden) flushDeferred() })
}
export function update(change: Partial<Save> | ((s: Save) => Partial<Save>), defer = false) {
  state = { ...state, ...(typeof change === 'function' ? change(state) : change) }
  if (defer) {
    clearTimeout(saveTimer)
    saveTimer = window.setTimeout(flushDeferred, 300)
  } else {
    if (saveTimer) { clearTimeout(saveTimer); saveTimer = 0 }
    persist()
  }
  listeners.forEach((l) => l())
  cloudHooks.onSaveChanged?.()
}
export const useSave = () => useSyncExternalStore((l) => { listeners.add(l); return () => listeners.delete(l) }, getSave)
export function useOwned() {
  const { done, invites } = useSave()
  return useMemo(() => ownedFrom(done, invites), [done, invites])
}
export const go = (path: string) => { location.hash = `#/${path}` }
export const useRoute = () => useSyncExternalStore((l) => { addEventListener('hashchange', l); return () => removeEventListener('hashchange', l) }, () => location.hash.replace(/^#\/?/, ''))
