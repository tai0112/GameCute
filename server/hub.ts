import { randomInt } from 'node:crypto'
import { createReadStream } from 'node:fs'
import { stat } from 'node:fs/promises'
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http'
import type { AddressInfo } from 'node:net'
import { extname, join, normalize, resolve, sep } from 'node:path'
import { Server, type Socket } from 'socket.io'
import { dataVersion, TICK, type Joined, type ToClient, type ToServer } from '../shared/protocol'
import { addresses } from './address'
import { createApi } from './api'
import { loadSecret } from './auth'
import { GameDb } from './db'
import { Room } from './room'

interface Data { room?: Room; seat?: number; tokens: number; at: number; hearts: number }
type Sock = Socket<ToServer, ToClient, Record<string, never>, Data>
const TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.json': 'application/json',
  '.woff2': 'font/woff2', '.woff': 'font/woff', '.png': 'image/png', '.ico': 'image/x-icon', '.webmanifest': 'application/manifest+json',
}
const MAX_ROOMS = 40
const STALE = 'Game trên máy này khác phiên bản với máy chủ. Bé tải lại trang nhé.'
const loopback = (ip = '') => ip === '::1' || ip.replace('::ffff:', '').startsWith('127.')

export async function startHub({ dist, port, host = '0.0.0.0', ip, now = () => performance.now(), dataDir }: { dist: string; port: number; host?: string; /** Địa chỉ được chọn bằng tay. */ ip?: string; now?: () => number; /** Thư mục chứa SQLite & ảnh, hoặc ':memory:' khi chạy test. */ dataDir?: string }) {
  const root = resolve(dist)
  const resolvedData = dataDir ?? (process.env.VITEST ? ':memory:' : join(root, '..', 'data'))
  const db = new GameDb(resolvedData === ':memory:' ? ':memory:' : join(resolvedData, 'gamecute.db'))
  const secret = loadSecret(resolvedData)
  const api = createApi({ db, secret, uploadsDir: resolvedData === ':memory:' ? null : join(resolvedData, 'uploads') })
  const rooms = new Map<string, Room>()
  const http = createServer((req, res) => { void serve(req, res).catch(() => { if (!res.headersSent) res.writeHead(500); res.end() }) })

  async function serve(req: IncomingMessage, res: ServerResponse) {
    let path: string
    try { path = decodeURIComponent(new URL(req.url ?? '/', 'http://lan').pathname) } catch { res.writeHead(400).end(); return }
    res.setHeader('X-Content-Type-Options', 'nosniff')
    if (path.startsWith('/api/') && path !== '/api/lan') {
      await api.handle(req, res, path)
      return
    }
    if (req.method !== 'GET' && req.method !== 'HEAD') { res.writeHead(405).end(); return }
    if (path === '/api/lan') {
      // Danh sách card mạng chỉ dành cho chính máy chủ, khách không cần biết.
      const mine = loopback(req.socket.remoteAddress)
      const list = mine ? addresses().map(({ ip: a, name, note }) => ({ ip: a, name, note, pick: a === ip })) : []
      res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' })
      res.end(JSON.stringify({ game: 'bbisummer-princes', data: dataVersion(), port: (http.address() as AddressInfo).port, addresses: list }))
      return
    }
    const file = normalize(join(root, path === '/' ? 'index.html' : path))
    if (path.includes('\0') || !file.startsWith(root + sep)) { res.writeHead(403).end(); return }
    const info = await stat(file).catch(() => null)
    if (!info?.isFile()) { res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }).end('Không có trang này.'); return }
    res.writeHead(200, {
      'Content-Type': TYPES[extname(file)] ?? 'application/octet-stream', 'Content-Length': info.size,
      'Cache-Control': path.startsWith('/assets/') ? 'public, max-age=31536000, immutable' : 'no-cache',
    })
    if (req.method === 'HEAD') { res.end(); return }
    createReadStream(file).on('error', () => res.destroy()).pipe(res)
  }

  const io = new Server<ToServer, ToClient, Record<string, never>, Data>(http, {
    serveClient: false, maxHttpBufferSize: 8192, pingInterval: 5000, pingTimeout: 8000, perMessageDeflate: false,
    // Trang web lạ mở trên cùng máy không được nối vào dịch vụ này.
    allowRequest: (req, ok) => {
      const from = req.headers.origin
      let same = !from
      try { same ||= new URL(from!).host === req.headers.host } catch { /* Origin sai dạng thì từ chối. */ }
      ok(null, same)
    },
  })
  const channel = (code: string, seat: number) => `${code}:${seat}`
  const makeRoom = () => {
    let code: string
    do code = String(randomInt(100_000, 1_000_000)); while (rooms.has(code))
    const room = new Room(code, { to: (seat, ev, ...args) => { io.to(channel(code, seat)).emit(ev, ...args) }, all: (ev, ...args) => { io.to(code).emit(ev, ...args) } }, now())
    rooms.set(code, room)
    return room
  }
  /** Mỗi địa chỉ được sai mã 8 lần và tạo 30 phòng trong một phút. */
  const tries = new Map<string, { bad: number; made: number; at: number }>()
  const quota = (s: Sock) => {
    const key = s.handshake.address, t = now()
    let q = tries.get(key)
    if (!q || t - q.at > 60_000) tries.set(key, (q = { bad: 0, made: 0, at: t }))
    return q
  }

  io.on('connection', (s: Sock) => {
    Object.assign(s.data, { tokens: 60, at: now(), hearts: 6 })
    // Mỗi máy được khoảng 25 sự kiện một giây, dồn tối đa 60.
    s.use(([event, ...args], next) => {
      const t = now(), d = s.data
      d.hearts = Math.min(6, d.hearts + ((t - d.at) / 1000) * 3)
      d.tokens = Math.min(60, d.tokens + ((t - d.at) / 1000) * 25); d.at = t
      if (d.tokens >= 1) { d.tokens--; next(); return }
      const ack = args.at(-1)
      if (event === 'op' && typeof ack === 'function') ack({ ok: false, reason: 'busy', rev: 0 })
    })
    const enter = (room: Room, seat: number, key: string): Joined => {
      // Một ghế chỉ có một kết nối: tab cũ nhường cho tab vừa mở.
      for (const other of io.sockets.adapter.rooms.get(channel(room.code, seat)) ?? []) {
        const o = io.sockets.sockets.get(other)
        if (o && o !== s) { o.data.room = undefined; o.emit('gone', 'Ghế này vừa được mở ở một tab khác.'); void o.leave(room.code); void o.leave(channel(room.code, seat)) }
      }
      s.data.room = room; s.data.seat = seat
      void s.join([room.code, channel(room.code, seat)])
      return { ok: true, seat, key, room: room.view(), match: room.matchView(seat) }
    }
    const quit = () => {
      const { room, seat } = s.data
      if (!room || seat === undefined) return
      s.data.room = undefined
      void s.leave(room.code); void s.leave(channel(room.code, seat))
      room.leave(seat, now())
    }
    /** Dữ liệu lạ không được làm sập dịch vụ. */
    const on = <E extends keyof ToServer>(event: E, f: (...a: any[]) => void) => s.on(event as any, (...a: any[]) => {
      try { f(...a) } catch (e) { console.error(`Lỗi khi xử lý "${event}":`, (e as Error).message) }
    })
    const withRoom = (f: (room: Room, seat: number, now: number) => void) => { if (s.data.room) f(s.data.room, s.data.seat!, now()) }

    const reply = <T,>(ack: unknown, v: T) => { if (typeof ack === 'function') ack(v) }
    on('time', (ack) => reply(ack, now()))
    on('create', (p, ack) => {
      if (p?.data !== dataVersion()) return reply(ack, { ok: false, error: STALE })
      const q = quota(s)
      if (++q.made > 30 || rooms.size >= MAX_ROOMS) return reply(ack, { ok: false, error: 'Đang có nhiều phòng quá. Bé đợi một phút rồi thử lại nhé.' })
      quit()
      const room = makeRoom()
      const seat = room.join(p.name, p.badge, now(), p.look)
      reply(ack, typeof seat === 'string' ? { ok: false, error: seat } : enter(room, seat.seat, seat.key))
    })
    on('join', (p, ack) => {
      if (p?.data !== dataVersion()) return reply(ack, { ok: false, error: STALE })
      const q = quota(s)
      if (q.bad >= 8) return reply(ack, { ok: false, error: 'Bé nhập sai mã nhiều lần quá. Đợi một phút rồi thử lại nhé.' })
      const room = rooms.get(String(p.code))
      if (!room) { q.bad++; return reply(ack, { ok: false, error: 'Không tìm thấy phòng này. Bé xem lại mã sáu số nhé.' }) }
      quit()
      const seat = room.join(p.name, p.badge, now(), p.look)
      reply(ack, typeof seat === 'string' ? { ok: false, error: seat } : enter(room, seat.seat, seat.key))
    })
    on('resume', (p, ack) => {
      if (p?.data !== dataVersion()) return reply(ack, { ok: false, error: STALE })
      const q = quota(s)
      const room = q.bad < 8 ? rooms.get(String(p.code)) : undefined
      const seat = room?.resume(p.key, now())
      if (!room || !seat) { q.bad++; return reply(ack, { ok: false, error: 'Ghế của bé đã hết hạn giữ. Bé vào lại bằng mã phòng nhé.' }) }
      reply(ack, enter(room, seat.seat, seat.key))
    })
    on('sync', (ack) => reply(ack, s.data.room ? { room: s.data.room.view(), match: s.data.room.matchView(s.data.seat!) } : null))
    on('config', (c) => withRoom((r, seat) => r.setConfig(seat, c)))
    on('ready', (v) => withRoom((r, seat, t) => r.ready(seat, v, t)))
    on('furnish', (v) => withRoom((r, seat) => { if(s.data.hearts>=1){s.data.hearts-=0.5;r.furnish(seat,v)} }))
    on('steer', v => withRoom((r,seat,t)=>r.steer(seat,v,t)))
    on('look', (v) => withRoom((r, seat) => { if (s.data.hearts >= 1) { s.data.hearts -= 0.5; r.dress(seat, v) } }))
    on('loaded', (id) => withRoom((r, seat, t) => r.loaded(seat, id, t)))
    on('op', (o, ack) => { if (typeof ack === 'function') ack(s.data.room ? s.data.room.op(s.data.seat!, o, now()) : { ok: false, reason: 'old', rev: 0 }) })
    on('heart', () => withRoom((r, seat) => { if (s.data.hearts >= 1) { s.data.hearts--; io.to(r.code).volatile.emit('heart', seat) } }))
    on('finish', () => withRoom((r, seat, t) => r.finish(seat, t)))
    on('nextLevel', (id, on) => withRoom((r, seat, t) => r.nextLevel(seat, id, on, t)))
    on('stopRound', (id) => withRoom((r, seat) => r.stopRound(seat, id)))
    on('lobby', () => withRoom((r, seat) => r.backToLobby(seat)))
    on('leave', quit)
    s.on('disconnect', () => { const { room, seat } = s.data; if (room) { s.data.room = undefined; room.offline(seat!, now()) } })
  })

  const beat = setInterval(() => {
    const t = now()
    for (const [code, room] of rooms) if (!room.tick(t)) { rooms.delete(code); io.in(code).socketsLeave(code) }
    for (const [k, q] of tries) if (t - q.at > 60_000) tries.delete(k)
  }, TICK)

  await new Promise<void>((ok, no) => { http.once('error', no); http.listen(port, host, () => { http.off('error', no); ok() }) }).catch((e) => { clearInterval(beat); db.close(); void io.close(); throw e })
  return { port: (http.address() as AddressInfo).port, rooms, io, db, close: async () => { clearInterval(beat); db.close(); await io.close() } }
}
