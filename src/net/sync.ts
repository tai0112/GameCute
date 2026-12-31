import { useSyncExternalStore } from 'react'
import { parseSave, type Save } from '../engine/save'
import { getImage, getSave, putImage, registerCloudHooks, update } from '../ui/store'

export interface CloudUser {
  id: string
  handle: string
  houseCode: string
  princess: string
  stars: number
  hearts: number
}

export interface CloudState {
  ready: boolean
  online: boolean
  status: 'idle' | 'syncing' | 'synced' | 'offline' | 'error'
  user: CloudUser | null
  revision: number
  updatedAt: number
  error: string
}

const ROOM_DECOR_KEY = 'bbisummer-room-decor'
const CARE_KEY = 'bbisummer-care'

let cloud: CloudState = { ready: false, online: false, status: 'idle', user: null, revision: 0, updatedAt: 0, error: '' }
const listeners = new Set<() => void>()
let pushTimer = 0
let applyingRemote = false

const emit = () => { listeners.forEach((l) => l()) }
const setCloud = (patch: Partial<CloudState>) => { cloud = { ...cloud, ...patch }; emit() }

export const getCloud = () => cloud
export const useCloud = () => useSyncExternalStore((l) => { listeners.add(l); return () => listeners.delete(l) }, getCloud)

function readLocalExtra() {
  let roomDecors: Record<string, unknown> = {}
  let care: unknown = null
  try { roomDecors = JSON.parse(localStorage.getItem(ROOM_DECOR_KEY) ?? '{}') || {} } catch { /* mặc định */ }
  try { care = JSON.parse(localStorage.getItem(CARE_KEY) ?? 'null') } catch { /* mặc định */ }
  return { roomDecors, care }
}

function applyLocalExtra(roomDecors: unknown, care: unknown) {
  try {
    if (roomDecors && typeof roomDecors === 'object') localStorage.setItem(ROOM_DECOR_KEY, JSON.stringify(roomDecors))
    if (care && typeof care === 'object') localStorage.setItem(CARE_KEY, JSON.stringify(care))
    window.dispatchEvent(new Event('bbisummer-cloud-sync'))
  } catch { /* bỏ qua */ }
}

async function collectLocalImages(save: Save): Promise<Record<string, string>> {
  const out: Record<string, string> = {}
  for (const p of save.album) {
    if (!p.view) continue
    const dataUrl = await getImage(p.id)
    if (dataUrl) out[p.id] = dataUrl
  }
  return out
}

async function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((ok, no) => {
    const r = new FileReader()
    r.onload = () => ok(String(r.result))
    r.onerror = () => no(r.error)
    r.readAsDataURL(blob)
  })
}

async function downloadMissingPhotos(photoIds: string[]) {
  for (const id of photoIds) {
    const has = await getImage(id)
    if (has) continue
    try {
      const res = await fetch(`/api/photos/${encodeURIComponent(id)}`, { credentials: 'same-origin' })
      if (!res.ok) continue
      const url = await blobToDataUrl(await res.blob())
      putImage(id, url, true)
    } catch { /* bỏ qua ảnh lỗi */ }
  }
}

async function apiJson<T>(url: string, init?: RequestInit): Promise<{ status: number; data: T }> {
  const res = await fetch(url, {
    credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json', ...(init?.headers ?? {}) },
    ...init,
  })
  const ct = res.headers.get('content-type') ?? ''
  if (!ct.includes('application/json')) throw new Error('NO_API')
  const data = (await res.json()) as T
  return { status: res.status, data }
}

export function hasLocalProgress(s = getSave()): boolean {
  return s.done.length > 0 || s.fairs.length > 0 || s.layouts.length > 0 || s.album.length > 0 || s.outfits.length > 0 || s.studio.hearts > 0 || Object.keys(s.studio.stars).length > 0
}

export async function initCloud() {
  registerCloudHooks({
    onSaveChanged: () => { if (!applyingRemote && cloud.user) scheduleCloudPush() },
    onPhotoPut: (id, dataUrl) => {
      if (!cloud.user) return
      void fetch(`/api/photos/${encodeURIComponent(id)}`, {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ dataUrl }),
      }).catch(() => {})
    },
    onPhotoDrop: (id) => {
      if (!cloud.user) return
      void fetch(`/api/photos/${encodeURIComponent(id)}`, { method: 'DELETE', credentials: 'same-origin' }).catch(() => {})
    },
  })
  try {
    const { data } = await apiJson<{ ok: boolean; user: CloudUser | null; hasSave?: boolean; revision?: number; updatedAt?: number }>('/api/auth/me')
    setCloud({ ready: true, online: true, user: data.user, revision: data.revision ?? 0, updatedAt: data.updatedAt ?? 0, status: data.user ? 'synced' : 'idle', error: '' })
    if (data.user && data.hasSave) await pullCloudToLocal()
  } catch {
    setCloud({ ready: true, online: false, status: 'offline', error: '' })
  }
}

export function scheduleCloudPush(delay = 1500) {
  if (!cloud.user || !cloud.online) return
  clearTimeout(pushTimer)
  pushTimer = window.setTimeout(() => { void pushLocalToCloud(false) }, delay)
}

export async function pushLocalToCloud(force = false, includeImages = force): Promise<{ ok: boolean; error?: string }> {
  if (!cloud.user) return { ok: false, error: 'Chưa đăng nhập.' }
  clearTimeout(pushTimer)
  setCloud({ status: 'syncing', error: '' })
  try {
    const save = getSave()
    const { roomDecors, care } = readLocalExtra()
    const images = includeImages ? await collectLocalImages(save) : undefined
    const { status, data } = await apiJson<{ ok: boolean; revision?: number; updatedAt?: number; conflict?: boolean; error?: string; save?: unknown; roomDecors?: unknown; care?: unknown }>('/api/save', {
      method: 'PUT',
      body: JSON.stringify({
        save,
        roomDecors,
        care,
        expectedRevision: force ? undefined : cloud.revision,
        force,
        ...(images ? { images } : {}),
      }),
    })
    if (status === 409 && data.conflict) {
      // Máy khác đã lưu bản mới hơn: tải bản mới hơn hoặc báo lỗi để không ghi đè mất dữ liệu.
      setCloud({ status: 'error', revision: data.revision ?? cloud.revision, error: 'Có bản lưu mới hơn từ thiết bị khác. Bé chọn Tải về hoặc Đẩy đè nhé.' })
      return { ok: false, error: 'Có bản lưu mới hơn từ thiết bị khác.' }
    }
    if (!data.ok) {
      setCloud({ status: 'error', error: data.error ?? 'Chưa đồng bộ được.' })
      return { ok: false, error: data.error }
    }
    setCloud({ status: 'synced', revision: data.revision ?? cloud.revision + 1, updatedAt: data.updatedAt ?? Date.now(), error: '' })
    return { ok: true }
  } catch {
    setCloud({ status: 'offline', error: 'Không kết nối được máy chủ.' })
    return { ok: false, error: 'Không kết nối được máy chủ.' }
  }
}

export async function pullCloudToLocal(): Promise<{ ok: boolean; hasSave?: boolean; error?: string }> {
  if (!cloud.user) return { ok: false, error: 'Chưa đăng nhập.' }
  setCloud({ status: 'syncing', error: '' })
  try {
    const { data } = await apiJson<{ ok: boolean; revision: number; updatedAt: number; save: unknown; roomDecors?: unknown; care?: unknown; photoIds?: string[]; error?: string }>('/api/save')
    if (!data.ok) {
      setCloud({ status: 'error', error: data.error ?? 'Không tải được bản lưu.' })
      return { ok: false, error: data.error }
    }
    if (!data.save) {
      setCloud({ status: 'synced', revision: 0, updatedAt: 0, error: '' })
      return { ok: true, hasSave: false }
    }
    const parsed = parseSave(data.save)
    applyingRemote = true
    try {
      update(parsed)
      applyLocalExtra(data.roomDecors, data.care)
    } finally {
      applyingRemote = false
    }
    setCloud({ status: 'synced', revision: data.revision, updatedAt: data.updatedAt, error: '' })
    if (Array.isArray(data.photoIds) && data.photoIds.length) void downloadMissingPhotos(data.photoIds)
    return { ok: true, hasSave: true }
  } catch {
    setCloud({ status: 'error', error: 'Chưa tải được dữ liệu từ tài khoản.' })
    return { ok: false, error: 'Chưa tải được dữ liệu từ tài khoản.' }
  }
}

export async function registerAccount(handle: string, password: string, importLocal = true): Promise<{ ok: boolean; error?: string }> {
  setCloud({ status: 'syncing', error: '' })
  try {
    const save = importLocal ? getSave() : undefined
    const { roomDecors, care } = importLocal ? readLocalExtra() : { roomDecors: undefined, care: undefined }
    const images = save ? await collectLocalImages(save) : undefined
    const { data } = await apiJson<{ ok: boolean; user?: CloudUser; revision?: number; updatedAt?: number; error?: string }>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({ handle, password, princess: getSave().princess, save, roomDecors, care, images }),
    })
    if (!data.ok || !data.user) {
      setCloud({ status: 'error', error: data.error ?? 'Không tạo được tài khoản.' })
      return { ok: false, error: data.error }
    }
    setCloud({ online: true, user: data.user, revision: data.revision ?? 0, updatedAt: data.updatedAt ?? Date.now(), status: 'synced', error: '' })
    return { ok: true }
  } catch {
    setCloud({ status: 'offline', error: 'Không kết nối được máy chủ.' })
    return { ok: false, error: 'Không kết nối được máy chủ.' }
  }
}

export async function loginAccount(handle: string, password: string): Promise<{ ok: boolean; hasSave?: boolean; error?: string }> {
  setCloud({ status: 'syncing', error: '' })
  try {
    const { data } = await apiJson<{ ok: boolean; user?: CloudUser; hasSave?: boolean; revision?: number; updatedAt?: number; error?: string }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ handle, password }),
    })
    if (!data.ok || !data.user) {
      setCloud({ status: 'error', error: data.error ?? 'Đăng nhập thất bại.' })
      return { ok: false, error: data.error }
    }
    setCloud({ online: true, user: data.user, revision: data.revision ?? 0, updatedAt: data.updatedAt ?? 0, status: 'synced', error: '' })
    return { ok: true, hasSave: !!data.hasSave }
  } catch {
    setCloud({ status: 'offline', error: 'Không kết nối được máy chủ.' })
    return { ok: false, error: 'Không kết nối được máy chủ.' }
  }
}

export async function logoutAccount(): Promise<void> {
  clearTimeout(pushTimer)
  try { await apiJson('/api/auth/logout', { method: 'POST' }) } catch { /* bỏ qua */ }
  setCloud({ user: null, revision: 0, updatedAt: 0, status: 'idle', error: '' })
}

export async function syncImportedSaveToCloud(): Promise<{ ok: boolean; error?: string }> {
  if (!cloud.user) return { ok: true }
  return pushLocalToCloud(true, true)
}
