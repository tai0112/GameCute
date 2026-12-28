import { io, type Socket } from 'socket.io-client'
import { dataVersion, levelsFor, type Action, type Badge, type Config, type Joined, type MatchView, type Op, type OpAck, type Patch, type Reason, type RoomView, type ToClient, type ToServer } from '../../shared/protocol'
import { apply, judge, newTable, type Table } from '../../shared/table'

export type Link = 'off' | 'connecting' | 'on' | 'retry'
export interface Pending { op: Op; at: number; sent: boolean }
export interface Mark { id: number; cell: number; seat: number }
export interface NetState {
  link: Link; error: string
  room: RoomView | null; seat: number; match: MatchView | null
  /** Bàn máy chủ đã xác nhận. Thao tác đang chờ nằm riêng để đối soát theo mã. */
  table: Table | null; pending: Pending[]
  marks: Mark[]; hearts: Mark[]; pets: number
}
export interface Refused { reason: Reason; by?: number; act: Action }
const EMPTY: NetState = { link: 'off', error: '', room: null, seat: -1, match: null, table: null, pending: [], marks: [], hearts: [], pets: 0 }
const KEY = 'bbisummer-phong'
interface Session { code: string; key: string }
/** Khóa ghế chỉ nằm trong tab này, không vào bản lưu hay địa chỉ. */
export const session = {
  read(): Session | null { try { const s = JSON.parse(sessionStorage.getItem(KEY) ?? 'null'); return typeof s?.code === 'string' && typeof s?.key === 'string' ? s : null } catch { return null } },
  write(s: Session | null) { try { if (s) sessionStorage.setItem(KEY, JSON.stringify(s)); else sessionStorage.removeItem(KEY) } catch { /* Chế độ riêng tư: vẫn chơi, chỉ không vào lại được sau khi tải lại trang. */ } },
}
const p95 = (list: number[], q = 0.95) => { const s = [...list].sort((a, b) => a - b); return s[Math.min(s.length - 1, Math.floor(s.length * q))] ?? 0 }

export class Net {
  state = EMPTY
  onRefused: (r: Refused) => void = () => {}
  onPatch: (p: Patch) => void = () => {}
  private s: Socket<ToClient, ToServer> | null = null
  private subs = new Set<() => void>()
  private offset = 0
  private best = Infinity
  private count = 0
  private mark = 0
  private timers = new Set<number>()
  private away = false
  private acks: number[] = []
  resyncs = 0

  subscribe = (f: () => void) => { this.subs.add(f); return () => { this.subs.delete(f) } }
  get = () => this.state
  private set(p: Partial<NetState>) { this.state = { ...this.state, ...p }; this.subs.forEach((f) => f()) }
  /** Giờ máy chủ, tính lại từ đồng hồ đơn điệu của máy này. */
  now = () => performance.now() + this.offset
  stats = () => ({ acks: this.acks.length, ack50: p95(this.acks, 0.5), ack95: p95(this.acks), resyncs: this.resyncs, rtt: this.best === Infinity ? 0 : this.best })
  private later(f: () => void, ms: number) { const t = window.setTimeout(() => { this.timers.delete(t); f() }, ms); this.timers.add(t) }

  open() {
    if (this.s) return
    const s: Socket<ToClient, ToServer> = io({ path: '/socket.io', reconnectionDelay: 400, reconnectionDelayMax: 5000, randomizationFactor: 0.4, timeout: 6000 })
    this.s = s
    this.set({ ...EMPTY, link: 'connecting' })
    s.on('connect', () => { void this.connected() })
    s.on('disconnect', (why) => { if (this.s === s) { this.set({ link: 'retry', pending: this.state.pending.map((p) => ({ ...p, sent: false })) }); if (why === 'io server disconnect') s.connect() } })
    s.io.on('reconnect_attempt', () => { if (this.state.link !== 'on') this.set({ link: this.state.room ? 'retry' : 'connecting' }) })
    s.on('room', (room) => { if (this.state.seat >= 0) this.set({ room, match: room.phase === 'lobby' ? null : this.state.match, ...(room.phase === 'lobby' ? { table: null, pending: [] } : {}) }) })
    s.on('match', (m) => { if (this.state.seat >= 0) this.take(m) })
    s.on('patch', (p) => this.patch(p))
    s.on('round', (r) => {
      const { match } = this.state
      if (match?.id !== r.match) return
      this.set({ match: { ...match, round: r.round, level: r.level }, table: newTable(r.level, match.size), pending: this.state.pending.filter((p) => p.op.round >= r.round), marks: [] })
    })
    s.on('progress', (p) => { const { match } = this.state; if (match?.id === p.match) this.set({ match: { ...match, progress: p.list, end: p.end } }) })
    s.on('heart', (seat) => this.heart(seat))
    s.on('gone', (why) => { session.write(null); this.set({ room: null, match: null, table: null, pending: [], seat: -1, error: why }) })
    document.addEventListener('visibilitychange', this.shown); addEventListener('pageshow', this.shown); addEventListener('online', this.shown)
  }
  close() {
    const s = this.s
    if (!s) return
    this.s = null
    document.removeEventListener('visibilitychange', this.shown); removeEventListener('pageshow', this.shown); removeEventListener('online', this.shown)
    for (const t of this.timers) clearTimeout(t)
    this.timers.clear()
    s.io.removeAllListeners(); s.removeAllListeners(); s.disconnect()
    this.state = EMPTY
  }
  private async connected() {
    const s = this.s!, old = session.read()
    this.set({ link: 'on', error: '' })
    this.syncClock()
    if (!old) { if (this.state.seat >= 0) this.set({ room: null, match: null, table: null, seat: -1, pending: [] }); return }
    const r = await s.timeout(6000).emitWithAck('resume', { ...old, data: dataVersion() }).catch(() => null)
    if (this.s !== s) return
    if (!r) { s.disconnect().connect(); return }
    if (!r.ok) session.write(null)
    this.enter(r)
    this.flush()
  }
  /** iOS có thể giữ một kết nối đã chết sau khi khóa máy, nên quay lại là hỏi thử ngay. */
  private shown = () => {
    if (document.hidden) { this.away = true; return }
    const s = this.s
    if (!s || !this.away) return
    this.away = false
    this.set({ marks: [], hearts: [] })
    if (!s.connected) { s.connect(); return }
    this.syncClock()
    void this.resync(2500)
  }
  async resync(wait = 5000) {
    const s = this.s
    if (!s?.connected || this.state.seat < 0) return
    this.resyncs++
    const r = await s.timeout(wait).emitWithAck('sync').catch(() => undefined)
    if (this.s !== s) return
    if (r === undefined) { s.disconnect().connect(); return }
    if (!r) return
    this.set({ room: r.room })
    if (r.match) this.take(r.match); else this.set({ match: null, table: null, pending: [] })
  }
  /** Lấy mẫu có thời gian khứ hồi ngắn nhất trong vài lần hỏi giờ. */
  private syncClock() {
    this.best = Infinity
    for (let i = 0; i < 6; i++) this.later(() => {
      const s = this.s, t0 = performance.now()
      s?.timeout(3000).emit('time', (err, server) => {
        const rtt = performance.now() - t0
        if (err || this.s !== s || rtt >= this.best) return
        this.best = rtt; this.offset = server + rtt / 2 - performance.now()
      })
    }, i * 130)
  }
  private enter(r: Joined) {
    if (!r.ok) { this.set({ error: r.error, room: null, match: null, table: null, seat: -1, pending: [] }); return false }
    session.write({ code: r.room.code, key: r.key })
    this.set({ room: r.room, seat: r.seat, error: '' })
    if (r.match) this.take(r.match); else this.set({ match: null, table: null, pending: [] })
    return true
  }
  private take(m: MatchView) {
    const same = this.state.match?.id === m.id
    // Bàn cũ hơn bản đang có (gói đến trễ) thì chỉ lấy phần trạng thái ván.
    const keep = same && this.state.match!.round === m.round && this.state.table && this.state.table.rev > m.rev
    this.set({
      match: m, table: keep ? this.state.table : { level: m.level, board: m.board, owners: m.owners, rev: m.rev },
      pending: same && !m.result ? this.state.pending.filter((p) => p.op.round === m.round) : [], ...(same ? {} : { marks: [], hearts: [] }),
    })
  }
  private patch(p: Patch) {
    const { match, table } = this.state
    if (!match || !table || match.id !== p.match || match.round !== p.round || p.rev <= table.rev) return
    if (p.rev !== table.rev + 1) { void this.resync(); return }
    const mine = p.by === this.state.seat
    const cell = p.changes.find(([, item]) => item !== null)?.[0]
    const show = !mine && cell !== undefined && !document.hidden
    const m = show ? { id: ++this.mark, cell, seat: p.by } : null
    this.set({ table: apply(table, p.changes, p.rev), pending: mine ? this.state.pending.filter((x) => x.op.id !== p.op) : this.state.pending, marks: m ? [...this.state.marks.slice(-5), m] : this.state.marks })
    if (m) this.later(() => this.set({ marks: this.state.marks.filter((x) => x !== m) }), 1500)
    this.onPatch(p)
  }
  private heart(seat: number) {
    if (document.hidden) return
    const h = { id: ++this.mark, cell: this.mark % 5, seat }
    this.set({ hearts: [...this.state.hearts.slice(-9), h], pets: this.state.pets + 1 })
    this.later(() => this.set({ hearts: this.state.hearts.filter((x) => x !== h) }), 1700)
  }

  private async ask(f: (s: Socket<ToClient, ToServer>) => Promise<Joined>) {
    const s = this.s
    if (!s?.connected) { this.set({ error: 'Chưa nối được với máy chủ. Bạn đợi vài giây rồi thử lại nhé.' }); return false }
    try { return this.enter(await f(s)) } catch { this.set({ error: 'Máy chủ chưa trả lời. Bạn thử lại nhé.' }); return false }
  }
  create = (name: string, badge: Badge) => this.ask((s) => s.timeout(6000).emitWithAck('create', { name, badge, data: dataVersion() }))
  join = (code: string, name: string, badge: Badge) => this.ask((s) => s.timeout(6000).emitWithAck('join', { code, name, badge, data: dataVersion() }))
  leave() { this.s?.emit('leave'); session.write(null); this.set({ ...EMPTY, link: this.state.link }) }
  /** Hiện ngay lựa chọn mới để hai lần đổi liền nhau không đè lên nhau; máy chủ gửi lại bản chuẩn sau đó. */
  config = (p: Partial<Config>) => {
    const { room } = this.state
    if (!room || !this.s?.connected) return
    const config = { ...room.config, ...p }
    if (config.level && !levelsFor(config.size).includes(config.level)) config.level = 0
    this.set({ room: { ...room, config } })
    this.s.emit('config', config)
  }
  ready = (on: boolean) => { if (this.s?.connected) this.s.emit('ready', on) }
  loaded = (id: string) => { if (this.s?.connected) this.s.emit('loaded', id) }
  finish = () => { if (this.s?.connected) this.s.emit('finish') }
  lobby = () => { if (this.s?.connected) this.s.emit('lobby') }
  love = () => { if (this.s?.connected) this.s.volatile.emit('heart') }
  clearError = () => { if (this.state.error) this.set({ error: '' }) }

  /** Kệ nhìn thấy: bàn chuẩn cộng các thao tác còn chờ mà vẫn hợp lệ. */
  view(): { table: Table; wait: number[] } | null {
    const { table, pending, seat } = this.state
    if (!table) return null
    let t = table
    const wait: number[] = []
    for (const p of pending) {
      const v = judge(t, p.op.act, seat)
      if (!v.ok) continue
      t = apply(t, v.changes, t.rev)
      for (const [i] of v.changes) wait.push(i)
    }
    return { table: t, wait }
  }
  /** Hiện ngay trên máy rồi gửi đi. Trả về lý do nếu biết chắc là không hợp lệ. */
  act(act: Action): { ok: true } | { ok: false; reason: Reason; by?: number } {
    const { match, seat } = this.state, view = this.view()
    if (!match || !view || match.start === null) return { ok: false, reason: 'early' }
    if (this.now() < match.start) return { ok: false, reason: 'early' }
    if (match.result || (match.end !== null && this.now() >= match.end)) return { ok: false, reason: 'late' }
    const v = judge(view.table, act, seat)
    if (!v.ok) return v
    const op: Op = { match: match.id, round: match.round, id: `${seat}-${++this.count}-${Math.random().toString(36).slice(2, 8)}`, rev: this.state.table!.rev, act }
    this.set({ pending: [...this.state.pending, { op, at: performance.now(), sent: false }] })
    this.flush()
    return { ok: true }
  }
  private flush() {
    const s = this.s
    if (!s?.connected || this.state.seat < 0) return
    const wait = this.state.pending.filter((p) => !p.sent)
    if (!wait.length) return
    this.set({ pending: this.state.pending.map((p) => (p.sent ? p : { ...p, sent: true })) })
    for (const { op } of wait) {
      const t0 = performance.now()
      s.timeout(4000).emit('op', op, (err, r) => { if (this.s === s) this.settle(op, err ? null : r, performance.now() - t0) })
    }
  }
  private settle(op: Op, r: OpAck | null, ms: number) {
    const has = this.state.pending.some((p) => p.op.id === op.id)
    if (!r || r.reason === 'busy') {
      // Không rõ máy chủ đã nhận chưa: gửi lại đúng mã cũ, máy chủ sẽ không tính hai lần.
      if (has) { this.set({ pending: this.state.pending.map((p) => (p.op.id === op.id ? { ...p, sent: false } : p)) }); this.later(() => this.flush(), r ? 300 : 0) }
      return
    }
    this.acks.push(ms)
    if (this.acks.length > 500) this.acks.shift()
    if (has) this.set({ pending: this.state.pending.filter((p) => p.op.id !== op.id) })
    if (!r.ok) { if (r.reason && r.reason !== 'old') this.onRefused({ reason: r.reason, by: r.by, act: op.act }) } else if (this.state.match?.id === op.match && this.state.match.round === op.round && this.state.table && this.state.table.rev < r.rev) void this.resync()
  }
}

export interface Lan { data: string; port: number; addresses: { ip: string; name: string; note: string; pick: boolean }[] }
/** Bản phát hành tĩnh không có dịch vụ này; khi đó trả về null. */
export async function findLan(): Promise<Lan | null> {
  try {
    const r = await fetch('/api/lan', { cache: 'no-store', signal: AbortSignal.timeout?.(5000) })
    const j = await r.json()
    return j?.game === 'bbisummer-princes' ? j : null
  } catch { return null }
}
