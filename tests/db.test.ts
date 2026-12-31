import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { startHub } from '../server/hub'
import { newSave } from '../src/engine/save'

const TINY_PNG = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO7+8l8AAAAASUVORK5CYII='

describe('cơ sở dữ liệu SQLite & đồng bộ tài khoản', () => {
  let dir: string
  let hub: Awaited<ReturnType<typeof startHub>>
  let base: string

  beforeAll(async () => {
    dir = mkdtempSync(join(tmpdir(), 'gamecute-db-'))
    writeFileSync(join(dir, 'index.html'), '<!doctype html><html></html>')
    hub = await startHub({ dist: dir, port: 0, host: '127.0.0.1', dataDir: ':memory:' })
    base = `http://127.0.0.1:${hub.port}`
  })

  afterAll(async () => {
    await hub.close()
    rmSync(dir, { recursive: true, force: true })
  })

  it('đăng ký kèm import tiến độ máy hiện tại, trang trí 3 phòng và ảnh album', async () => {
    const localSave = { ...newSave(), princess: 'Bống', done: [1, 2, 3], lastLevel: 4 }
    const roomDecors = { ngu: { wall: '#dcd4f5', dot: '#fff5b8', floorA: '#dec4b6', floorB: '#ebd5c8', rug: '#c4b5eb', accent: '#b49be8' } }
    const care = { clean: 90, chill: 85, energy: 95, joy: 100, at: 1700000000000 }

    const reg = await fetch(`${base}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ handle: 'bongcute', password: '1234', save: localSave, roomDecors, care, images: { p1: TINY_PNG } }),
    })
    expect(reg.status).toBe(201)
    const cookie = reg.headers.get('set-cookie')?.split(';')[0] ?? ''
    expect(cookie).toContain('gc_session=')
    const regBody = (await reg.json()) as { ok: boolean; user: { handle: string; houseCode: string; princess: string }; revision: number }
    expect(regBody.ok).toBe(true)
    expect(regBody.user.handle).toBe('bongcute')
    expect(regBody.user.princess).toBe('Bống')
    expect(regBody.user.houseCode).toMatch(/^[A-Z]+-\d{4}$/)
    expect(regBody.revision).toBe(1)

    // Đọc lại bản lưu từ tài khoản
    const got = await fetch(`${base}/api/save`, { headers: { Cookie: cookie } })
    expect(got.status).toBe(200)
    const gotBody = (await got.json()) as { ok: boolean; revision: number; save: { princess: string; done: number[] }; roomDecors: typeof roomDecors; care: typeof care; photoIds: string[] }
    expect(gotBody.ok).toBe(true)
    expect(gotBody.revision).toBe(1)
    expect(gotBody.save.princess).toBe('Bống')
    expect(gotBody.save.done).toEqual([1, 2, 3])
    expect(gotBody.roomDecors.ngu.wall).toBe('#dcd4f5')
    expect(gotBody.care.joy).toBe(100)
    expect(gotBody.photoIds).toEqual(['p1'])

    // Tải lại ảnh album đã import
    const img = await fetch(`${base}/api/photos/p1`, { headers: { Cookie: cookie } })
    expect(img.status).toBe(200)
    expect(img.headers.get('content-type')).toBe('image/png')
    expect((await img.arrayBuffer()).byteLength).toBeGreaterThan(20)
  })

  it('chặn trùng tên, kiểm tra mật khẩu, phát hiện xung đột revision và hỗ trợ force import', async () => {
    const dup = await fetch(`${base}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ handle: 'bongcute', password: '9999' }),
    })
    expect(dup.status).toBe(409)

    const badPass = await fetch(`${base}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ handle: 'bongcute', password: 'wrong' }),
    })
    expect(badPass.status).toBe(401)

    const okLogin = await fetch(`${base}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ handle: 'bongcute', password: '1234' }),
    })
    expect(okLogin.status).toBe(200)
    const cookie = okLogin.headers.get('set-cookie')?.split(';')[0] ?? ''

    // Lưu bản mới revision 1 -> 2
    const save2 = { ...newSave(), princess: 'Bống', done: [1, 2, 3, 4], lastLevel: 5 }
    const put1 = await fetch(`${base}/api/save`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Cookie: cookie },
      body: JSON.stringify({ save: save2, expectedRevision: 1 }),
    })
    expect(put1.status).toBe(200)
    expect(((await put1.json()) as { revision: number }).revision).toBe(2)

    // Thiết bị khác vẫn giữ expectedRevision = 1 -> trả về 409 Conflict
    const conflict = await fetch(`${base}/api/save`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Cookie: cookie },
      body: JSON.stringify({ save: save2, expectedRevision: 1 }),
    })
    expect(conflict.status).toBe(409)
    expect(((await conflict.json()) as { conflict: boolean }).conflict).toBe(true)

    // Người chơi chủ động chọn Import / Đẩy đè (force: true) -> thành công revision 3
    const forced = await fetch(`${base}/api/save`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Cookie: cookie },
      body: JSON.stringify({ save: { ...save2, done: [1, 2, 3, 4, 5] }, force: true }),
    })
    expect(forced.status).toBe(200)
    expect(((await forced.json()) as { revision: number }).revision).toBe(3)

    // Xóa ảnh album
    const del = await fetch(`${base}/api/photos/p1`, { method: 'DELETE', headers: { Cookie: cookie } })
    expect(del.status).toBe(200)
    const gone = await fetch(`${base}/api/photos/p1`, { headers: { Cookie: cookie } })
    expect(gone.status).toBe(404)
  })
})
