import { useMemo, useSyncExternalStore } from 'react'
import { ownedFrom } from '../data/rewards'
import { newSave, parseSave, type Save } from '../engine/save'

const DB = 'bbisummer-princes', STORE = 'save', KEY = 'main'
let state = newSave()
let db: IDBDatabase | null = null
const listeners = new Set<() => void>()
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
    saveProblem = 'Trình duyệt đang chặn lưu dữ liệu. Bạn vẫn chơi được, nhưng tiến độ sẽ mất khi đóng trang.'
    return
  }
  // Có bản tạm nghĩa là trang đã đóng trước khi IndexedDB ghi xong, nên bản tạm mới hơn.
  const pending = readPending()
  if (pending) raw = pending
  if (!raw) return
  try { state = parseSave(raw) } catch {
    // Không ghi đè bản lưu chưa đọc được: có thể nó đến từ phiên bản mới hơn.
    db = null
    saveProblem = 'Chưa đọc được bản lưu trên máy này, nên game tạm chơi mà không lưu. Bạn thử tải lại trang nhé.'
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
    tx.onerror = tx.onabort = () => { saveProblem = 'Máy đã hết chỗ lưu. Bạn xóa bớt ảnh trong album hoặc xuất bản lưu nhé.'; listeners.forEach((l) => l()) }
    tx.oncomplete = () => { saveProblem = ''; if (mine === turn) try { localStorage.removeItem(PENDING) } catch { /* bỏ qua */ } }
  } catch { saveProblem = 'Chưa lưu được thay đổi vừa rồi.' }
}
export const getSave = () => state
export function update(change: Partial<Save> | ((s: Save) => Partial<Save>)) {
  state = { ...state, ...(typeof change === 'function' ? change(state) : change) }
  persist()
  listeners.forEach((l) => l())
}
export const useSave = () => useSyncExternalStore((l) => { listeners.add(l); return () => listeners.delete(l) }, getSave)
export function useOwned() {
  const { done, invites } = useSave()
  return useMemo(() => ownedFrom(done, invites), [done, invites])
}
export const go = (path: string) => { location.hash = `#/${path}` }
export const useRoute = () => useSyncExternalStore((l) => { addEventListener('hashchange', l); return () => removeEventListener('hashchange', l) }, () => location.hash.replace(/^#\/?/, ''))
