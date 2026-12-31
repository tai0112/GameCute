import { randomUUID } from 'node:crypto'
import { createReadStream, existsSync, mkdirSync, unlinkSync, writeFileSync } from 'node:fs'
import type { IncomingMessage, ServerResponse } from 'node:http'
import { join } from 'node:path'
import { parseSave, princessName, SAVE_VERSION, type Save } from '../src/engine/save'
import { generateHouseCode, hashPassword, normalizeHandle, readCookie, SESSION_COOKIE, sessionCookieHeader, signSession, validPassword, verifyPassword, verifySession } from './auth'
import type { GameDb, PlayerRow } from './db'

const MAX_JSON_BYTES = 2_500_000
const MAX_IMAGE_BYTES = 1_600_000
const DATA_URL_RE = /^data:(image\/(?:png|jpeg|webp));base64,([A-Za-z0-9+/=]+)$/
const MIME_EXT: Record<string, string> = { 'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp' }

function sameOrigin(req: IncomingMessage): boolean {
  const from = req.headers.origin
  if (!from) return true
  try { return new URL(from).host === req.headers.host } catch { return false }
}

function sendJson(res: ServerResponse, status: number, body: unknown, extraHeaders?: Record<string, string | string[]>) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...extraHeaders })
  res.end(JSON.stringify(body))
}

async function readJsonBody(req: IncomingMessage, maxBytes = MAX_JSON_BYTES): Promise<Record<string, unknown>> {
  const chunks: Buffer[] = []
  let total = 0
  for await (const chunk of req) {
    const buf = typeof chunk === 'string' ? Buffer.from(chunk) : (chunk as Buffer)
    total += buf.length
    if (total > maxBytes) throw new Error('PAYLOAD_TOO_LARGE')
    chunks.push(buf)
  }
  if (!total) return {}
  const parsed = JSON.parse(Buffer.concat(chunks).toString('utf8'))
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) throw new Error('BAD_JSON')
  return parsed as Record<string, unknown>
}

function safeJson(raw: unknown, fallback: string, maxLen = 32_000): string {
  if (raw === undefined) return fallback
  try {
    const s = JSON.stringify(raw)
    return s && s.length <= maxLen ? s : fallback
  } catch { return fallback }
}

function publicUser(p: PlayerRow) {
  return { id: p.id, handle: p.handle, houseCode: p.house_code, princess: p.princess_name, stars: p.stars, hearts: p.hearts }
}

function countStats(save: Save) {
  const stars = Object.values(save.studio?.stars ?? {}).reduce((a, b) => a + (typeof b === 'number' ? b : 0), 0)
  const hearts = typeof save.studio?.hearts === 'number' ? save.studio.hearts : 0
  return { stars, hearts }
}

export function createApi({ db, secret, uploadsDir, now = () => Date.now() }: { db: GameDb; secret: string; uploadsDir: string | null; now?: () => number }) {
  const memPhotos = new Map<string, { mime: string; buf: Buffer }>()
  const limits = new Map<string, { auth: number; api: number; at: number }>()

  const checkLimit = (req: IncomingMessage, kind: 'auth' | 'api') => {
    const ip = req.socket.remoteAddress ?? 'unknown', t = now()
    let slot = limits.get(ip)
    if (!slot || t - slot.at > 60_000) limits.set(ip, (slot = { auth: 0, api: 0, at: t }))
    if (kind === 'auth') return ++slot.auth <= 30
    return ++slot.api <= 160
  }

  const currentUser = (req: IncomingMessage): PlayerRow | null => {
    const token = readCookie(req, SESSION_COOKIE)
    if (!token) return null
    const pid = verifySession(token, secret, now())
    if (!pid) return null
    return db.findById(pid)
  }

  const storeImage = (playerId: string, photoId: string, dataUrl: unknown): boolean => {
    if (typeof dataUrl !== 'string' || !/^[a-zA-Z0-9_-]{2,64}$/.test(photoId)) return false
    const m = DATA_URL_RE.exec(dataUrl)
    if (!m) return false
    const mime = m[1], ext = MIME_EXT[mime]
    if (!ext) return false
    const buf = Buffer.from(m[2], 'base64')
    if (!buf.length || buf.length > MAX_IMAGE_BYTES) return false
    const rel = `${playerId}_${photoId}.${ext}`
    if (uploadsDir) {
      mkdirSync(uploadsDir, { recursive: true })
      writeFileSync(join(uploadsDir, rel), buf)
    } else {
      memPhotos.set(`${playerId}:${photoId}`, { mime, buf })
    }
    db.putPhoto({ id: photoId, player_id: playerId, mime, size: buf.length, file_path: rel, created_at: now() })
    return true
  }

  const storeImagesMap = (playerId: string, images: unknown): number => {
    if (!images || typeof images !== 'object' || Array.isArray(images)) return 0
    let count = 0
    for (const [id, url] of Object.entries(images as Record<string, unknown>)) {
      if (count >= 40) break
      if (storeImage(playerId, id, url)) count++
    }
    return count
  }

  async function handle(req: IncomingMessage, res: ServerResponse, path: string): Promise<boolean> {
    if (!path.startsWith('/api/') || path === '/api/lan') return false
    const method = req.method ?? 'GET'
    if (method !== 'GET' && method !== 'HEAD' && !sameOrigin(req)) {
      sendJson(res, 403, { ok: false, error: 'Nguồn truy cập không hợp lệ.' })
      return true
    }

    const isAuthPath = path.startsWith('/api/auth/')
    if (!checkLimit(req, isAuthPath ? 'auth' : 'api')) {
      sendJson(res, 429, { ok: false, error: 'Thao tác nhanh quá. Bé đợi một chút rồi thử lại nhé.' })
      return true
    }

    try {
      // ───── Auth
      if (path === '/api/auth/me' && method === 'GET') {
        const user = currentUser(req)
        if (!user) { sendJson(res, 200, { ok: true, user: null }); return true }
        const save = db.getSave(user.id)
        sendJson(res, 200, { ok: true, user: publicUser(user), hasSave: !!save, revision: save?.revision ?? 0, updatedAt: save?.updated_at ?? 0 })
        return true
      }

      if (path === '/api/auth/register' && method === 'POST') {
        const body = await readJsonBody(req)
        const handleName = normalizeHandle(body.handle)
        if (!handleName) { sendJson(res, 400, { ok: false, error: 'Tên tài khoản cần dài 3–24 ký tự (chữ không dấu, số, dấu gạch dưới hoặc dấu chấm).' }); return true }
        if (!validPassword(body.password)) { sendJson(res, 400, { ok: false, error: 'Mật khẩu / mã PIN cần dài từ 4 đến 64 ký tự.' }); return true }
        if (db.findByHandle(handleName)) { sendJson(res, 409, { ok: false, error: 'Tên tài khoản này đã có người dùng. Bé chọn tên khác nhé.' }); return true }

        let parsedSave: Save | null = null
        if (body.save !== undefined && body.save !== null) {
          try { parsedSave = parseSave(body.save) } catch (e) { sendJson(res, 400, { ok: false, error: (e as Error).message }); return true }
        }
        const player = db.createPlayer({
          id: randomUUID(),
          handle: handleName,
          house_code: generateHouseCode(db),
          pass_hash: hashPassword(body.password),
          princess_name: parsedSave ? parsedSave.princess : princessName(body.princess),
        }, now())

        let revision = 0
        let updatedAt = 0
        if (parsedSave) {
          const { stars, hearts } = countStats(parsedSave)
          const put = db.putSave(player.id, {
            saveVersion: SAVE_VERSION,
            saveJson: JSON.stringify(parsedSave),
            roomDecorsJson: safeJson(body.roomDecors, '{}'),
            careJson: safeJson(body.care, 'null'),
            princessName: parsedSave.princess,
            stars,
            hearts,
          }, { force: true, now: now() })
          if (put.ok) { revision = put.revision; updatedAt = put.updatedAt }
          storeImagesMap(player.id, body.images)
        }
        const token = signSession(player.id, secret, now())
        const fresh = db.findById(player.id) ?? player
        sendJson(res, 201, { ok: true, user: publicUser(fresh), hasSave: revision > 0, revision, updatedAt }, { 'Set-Cookie': sessionCookieHeader(req, token) })
        return true
      }

      if (path === '/api/auth/login' && method === 'POST') {
        const body = await readJsonBody(req, 16_000)
        const handleName = normalizeHandle(body.handle)
        if (!handleName || !validPassword(body.password)) {
          sendJson(res, 400, { ok: false, error: 'Tên tài khoản hoặc mật khẩu không hợp lệ.' })
          return true
        }
        const user = db.findByHandle(handleName)
        if (!user || !verifyPassword(body.password, user.pass_hash)) {
          sendJson(res, 401, { ok: false, error: 'Sai tên tài khoản hoặc mật khẩu.' })
          return true
        }
        db.touchPlayer(user.id, { last_seen_at: now() })
        const save = db.getSave(user.id)
        const token = signSession(user.id, secret, now())
        sendJson(res, 200, { ok: true, user: publicUser(user), hasSave: !!save, revision: save?.revision ?? 0, updatedAt: save?.updated_at ?? 0 }, { 'Set-Cookie': sessionCookieHeader(req, token) })
        return true
      }

      if (path === '/api/auth/logout' && method === 'POST') {
        sendJson(res, 200, { ok: true }, { 'Set-Cookie': sessionCookieHeader(req, null) })
        return true
      }

      // ───── Cloud Save
      if (path === '/api/save' && method === 'GET') {
        const user = currentUser(req)
        if (!user) { sendJson(res, 401, { ok: false, error: 'Chưa đăng nhập.' }); return true }
        const row = db.getSave(user.id)
        if (!row) { sendJson(res, 200, { ok: true, revision: 0, updatedAt: 0, save: null, roomDecors: {}, care: null, photoIds: [] }); return true }
        const photoIds = db.listPhotos(user.id).map((p) => p.id)
        sendJson(res, 200, {
          ok: true,
          revision: row.revision,
          updatedAt: row.updated_at,
          save: JSON.parse(row.save_json),
          roomDecors: JSON.parse(row.room_decors_json || '{}'),
          care: JSON.parse(row.care_json || 'null'),
          photoIds,
        })
        return true
      }

      if (path === '/api/save' && method === 'PUT') {
        const user = currentUser(req)
        if (!user) { sendJson(res, 401, { ok: false, error: 'Chưa đăng nhập.' }); return true }
        const body = await readJsonBody(req)
        let parsed: Save
        try { parsed = parseSave(body.save) } catch (e) { sendJson(res, 400, { ok: false, error: (e as Error).message }); return true }
        const expectedRevision = typeof body.expectedRevision === 'number' && Number.isInteger(body.expectedRevision) ? body.expectedRevision : undefined
        const force = body.force === true
        const { stars, hearts } = countStats(parsed)
        const result = db.putSave(user.id, {
          saveVersion: SAVE_VERSION,
          saveJson: JSON.stringify(parsed),
          roomDecorsJson: safeJson(body.roomDecors, '{}'),
          careJson: safeJson(body.care, 'null'),
          princessName: parsed.princess,
          stars,
          hearts,
        }, { expectedRevision, force, now: now() })
        if (!result.ok) {
          sendJson(res, 409, {
            ok: false,
            conflict: true,
            revision: result.current.revision,
            updatedAt: result.current.updated_at,
            save: JSON.parse(result.current.save_json),
            roomDecors: JSON.parse(result.current.room_decors_json || '{}'),
            care: JSON.parse(result.current.care_json || 'null'),
          })
          return true
        }
        const savedImages = storeImagesMap(user.id, body.images)
        sendJson(res, 200, { ok: true, revision: result.revision, updatedAt: result.updatedAt, savedImages })
        return true
      }

      // ───── Album Photos
      if (path.startsWith('/api/photos/')) {
        const user = currentUser(req)
        if (!user) { sendJson(res, 401, { ok: false, error: 'Chưa đăng nhập.' }); return true }
        const photoId = path.slice('/api/photos/'.length)
        if (!/^[a-zA-Z0-9_-]{2,64}$/.test(photoId)) { sendJson(res, 400, { ok: false, error: 'Mã ảnh không hợp lệ.' }); return true }

        if (method === 'POST') {
          const body = await readJsonBody(req, MAX_JSON_BYTES)
          if (!storeImage(user.id, photoId, body.dataUrl)) {
            sendJson(res, 400, { ok: false, error: 'Ảnh không hợp lệ hoặc vượt quá 1.5MB.' })
            return true
          }
          sendJson(res, 200, { ok: true, id: photoId })
          return true
        }

        if (method === 'GET') {
          const row = db.getPhoto(user.id, photoId)
          if (!row) { sendJson(res, 404, { ok: false, error: 'Không thấy ảnh.' }); return true }
          if (uploadsDir) {
            const full = join(uploadsDir, row.file_path)
            if (!existsSync(full)) { sendJson(res, 404, { ok: false, error: 'Tệp ảnh không còn trên máy chủ.' }); return true }
            res.writeHead(200, { 'Content-Type': row.mime, 'Content-Length': row.size, 'Cache-Control': 'private, max-age=31536000, immutable' })
            createReadStream(full).on('error', () => res.destroy()).pipe(res)
            return true
          }
          const mem = memPhotos.get(`${user.id}:${photoId}`)
          if (!mem) { sendJson(res, 404, { ok: false, error: 'Không thấy ảnh.' }); return true }
          res.writeHead(200, { 'Content-Type': mem.mime, 'Content-Length': mem.buf.length, 'Cache-Control': 'private, max-age=31536000, immutable' })
          res.end(mem.buf)
          return true
        }

        if (method === 'DELETE') {
          const removed = db.deletePhoto(user.id, photoId)
          if (removed) {
            if (uploadsDir) { try { unlinkSync(join(uploadsDir, removed.file_path)) } catch { /* đã xóa */ } }
            else memPhotos.delete(`${user.id}:${photoId}`)
          }
          sendJson(res, 200, { ok: true })
          return true
        }
      }

      sendJson(res, 404, { ok: false, error: 'Không tìm thấy API.' })
      return true
    } catch (e) {
      const msg = (e as Error).message
      if (msg === 'PAYLOAD_TOO_LARGE') sendJson(res, 413, { ok: false, error: 'Dữ liệu quá lớn.' })
      else if (msg === 'BAD_JSON' || e instanceof SyntaxError) sendJson(res, 400, { ok: false, error: 'Dữ liệu JSON không hợp lệ.' })
      else sendJson(res, 500, { ok: false, error: 'Lỗi máy chủ khi xử lý yêu cầu.' })
      return true
    }
  }

  return { handle }
}
