import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import { get } from 'node:http'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { io, type Socket } from 'socket.io-client'
import { afterAll, beforeAll, expect, it } from 'vitest'
import { startHub } from '../server/hub'
import { dataVersion, puzzle, type Act, type Config, type Joined, type MatchView, type OpAck, type RoomView, type ToClient, type ToServer } from '../shared/protocol'
import { encodeLook, readLook } from '../shared/look'
import { LOOKS } from '../src/data/fashion'
import { apply, newTable, type Table } from '../shared/table'

let hub: Awaited<ReturnType<typeof startHub>>
let skew = 0
const open: Socket[] = []
beforeAll(async () => {
  const base = mkdtempSync(join(tmpdir(), 'bbi-')), dist = join(base, 'dist')
  mkdirSync(join(dist, 'assets'), { recursive: true })
  writeFileSync(join(dist, 'index.html'), '<title>ok</title>'); writeFileSync(join(base, 'bi-mat.txt'), 'bí mật')
  hub = await startHub({ dist, port: 0, host: '127.0.0.1', now: () => performance.now() + skew })
})
afterAll(async () => { for (const s of open) s.disconnect(); await hub.close() })

const until = async (f: () => unknown) => { for (let i = 0; i < 300; i++) { if (f()) return; await new Promise((r) => setTimeout(r, 10)) } throw new Error('Chờ quá lâu: ' + f) }
type C = Socket<ToClient, ToServer>
class Bot {
  s: C; room!: RoomView; match: MatchView | null = null; table: Table = newTable(1, 1); seat = -1; key = ''; hearts: number[] = []; gone = ''; gaps = 0
  constructor() {
    this.s = io(`http://127.0.0.1:${hub.port}`, { forceNew: true, reconnection: false })
    open.push(this.s as Socket)
    this.s.on('room', (r) => { this.room = r }); this.s.on('match', (m) => this.take(m)); this.s.on('heart', (n) => this.hearts.push(n)); this.s.on('gone', (w) => { this.gone = w })
    this.s.on('patch', (p) => { if (p.rev !== this.table.rev + 1) this.gaps++; this.table = apply(this.table, p.changes, p.rev) })
    this.s.on('round', (r) => { this.table = newTable(r.level, 1) })
  }
  take(m: MatchView | null) { this.match = m; if (m) this.table = { level: m.level, board: m.board, owners: m.owners, rev: m.rev } }
  in(r: Joined) { if (r.ok) { this.room = r.room; this.seat = r.seat; this.key = r.key; this.take(r.match) } return r }
  async create() { return this.in(await this.s.emitWithAck('create', { name: 'Chủ', badge: 'meo', data: dataVersion() })) }
  async join(code: string) { return this.in(await this.s.emitWithAck('join', { code, name: 'Khách', badge: 'tho', data: dataVersion() })) }
  async resume(code: string, key: string) { return this.in(await this.s.emitWithAck('resume', { code, key, data: dataVersion() })) }
  op(act: Act, id = Math.random().toString(36), rev = this.table.rev): Promise<OpAck> { return this.s.emitWithAck('op', { match: this.match!.id, round: 0, id, rev, act }) }
  place(item: number, to: number, id?: string) { return this.op({ kind: 'place', item, to, other: null }, id) }
}
async function party(n: number, config: Config) {
  const bots = Array.from({ length: n }, () => new Bot())
  await bots[0].create()
  for (const b of bots.slice(1)) await b.join(bots[0].room.code)
  bots[0].s.emit('config', config)
  // Chờ máy chủ xử lý xong, vì đổi luật sẽ hủy trạng thái sẵn sàng.
  await bots[0].s.emitWithAck('sync')
  await until(() => bots.every((b) => b.room.config.mode === config.mode && b.room.seats.length === n))
  await go(bots)
  return bots
}
async function go(bots: Bot[]) {
  const old = bots[0].match?.id
  for (const b of bots) b.s.emit('ready', true)
  await until(() => bots.every((b) => b.match && b.match.id !== old && b.room.phase === 'loading'))
  for (const b of bots) b.s.emit('loaded', b.match!.id)
  await until(() => bots.every((b) => b.match?.start))
  skew += 3600
  await until(() => bots.every((b) => b.room.phase === 'playing'))
}
const spot = (t: Table, item: number) => t.board.findIndex((v, i) => v === null && puzzle(t.level).fits(i, puzzle(t.level).bag[item]))

it('bốn máy tranh nhau cùng lúc, mọi máy hội tụ về một kệ', async () => {
  const bots = await party(4, { mode: 'coop', size: 3, level: 100 })
  const wins = await Promise.all(bots.map((b) => b.place(0, spot(b.table, 0))))
  expect(wins.filter((w) => w.ok)).toHaveLength(1)
  // Mỗi máy lấy món ngẫu nhiên theo bàn mình đang thấy, nên va chạm liên tục.
  await Promise.all(bots.map(async (b) => {
    while (b.match && !b.match.result) {
      const left = puzzle(100).bag.map((_, i) => i).filter((i) => !b.table.board.includes(i))
      if (!left.length) { if (b === bots[0]) await b.op({ kind: 'check' }); await new Promise((r) => setTimeout(r, 10)); continue }
      const item = left[Math.floor(Math.random() * Math.min(6, left.length))]
      await b.place(item, spot(b.table, item)); await new Promise((r) => setTimeout(r, 45))
    }
  }))
  await until(() => bots.every((b) => b.match?.result))
  for (const b of bots) { expect(b.table.board).toEqual(bots[0].table.board); expect(b.gaps).toBe(0) }
  expect(new Set(bots[0].table.board).size).toBe(puzzle(100).target.length)
  await go(bots)
  expect(bots.every((b) => b.table.rev === 0 && !b.match!.result)).toBe(true)
}, 20_000)

it('mất mạng rồi vào lại đúng ghế, gửi lại lệnh cũ không đặt hai lần, khóa không lộ', async () => {
  const [a, b] = await party(2, { mode: 'coop', size: 1, level: 1 })
  const to = spot(b.table, 0)
  await b.place(0, to, 'lenh-1')
  b.s.disconnect()
  await until(() => a.room.seats[1].online === false)
  await a.place(1, spot(a.table, 1))
  const c = new Bot()
  expect((await c.resume(a.room.code, a.key.replace(/.$/, '_'))).ok).toBe(a.key.endsWith('_'))
  expect(await c.resume(a.room.code, b.key)).toMatchObject({ ok: true, seat: 1 })
  expect(c.table.rev).toBe(2)
  expect(await c.place(0, to, 'lenh-1')).toMatchObject({ ok: true, rev: 1 })
  expect(c.table.rev).toBe(2)
  expect(JSON.stringify([a.room, a.match])).not.toContain(b.key)
  const d = new Bot()
  await d.resume(a.room.code, b.key)
  await until(() => c.gone)
  expect((await c.place(3, 3)).reason).toBe('old')
})
it('chủ phòng mất mạng quá 30 giây thì đổi chủ; người lạ và sai mã bị chặn', async () => {
  const [a, b] = await party(2, { mode: 'race', size: 1, level: 1 })
  const late = new Bot()
  expect(await late.join(a.room.code)).toMatchObject({ ok: false })
  a.s.disconnect()
  await until(() => !b.room.seats[0].online)
  skew += 30_100
  await until(() => b.room.host === 1 && b.room.seats[0].left)
  const spam = new Bot()
  let r: Joined | undefined
  for (let i = 0; i < 9; i++) r = await spam.join('000001')
  expect(r).toMatchObject({ ok: false, error: expect.stringContaining('nhiều lần') })
  expect(await spam.s.emitWithAck('create', { name: 'x', badge: 'tho', data: 'cu' })).toMatchObject({ ok: false, error: expect.stringContaining('phiên bản') })
  skew += 61_000
})
it('dồn lệnh bị giới hạn, dữ liệu rác không làm sập dịch vụ', async () => {
  const [a, b] = await party(2, { mode: 'coop', size: 1, level: 1 })
  const raw = b.s as unknown as Socket
  raw.emit('op', null); raw.emit('config', 'x'); raw.emit('time'); raw.emit('join', null, 5); raw.emit('la-hoac', {})
  const acks = await Promise.all(Array.from({ length: 90 }, () => b.place(0, 99)))
  expect(acks.filter((x) => x.reason === 'busy').length).toBeGreaterThan(20)
  for (let i = 0; i < 20; i++) a.s.emit('heart')
  await new Promise((r) => setTimeout(r, 150))
  expect(b.hearts.length).toBeGreaterThan(0); expect(b.hearts.length).toBeLessThanOrEqual(8)
  raw.emit('op', { id: 'x'.repeat(20_000) })
  await until(() => !b.s.connected)
  expect((await a.place(0, spot(a.table, 0))).ok).toBe(true)
})
it('dáng nhân vật: gửi khi vào phòng, đổi ở sảnh, máy cũ không gửi vẫn chơi được, mã rác bị lọc', async () => {
  const a = new Bot(), b = new Bot(), code = [LOOKS[1], LOOKS[2]].map((l) => encodeLook(l.outfit)), of = (x: Bot, seat: number) => x.room.seats.find((q) => q.seat === seat)!.look
  a.in(await a.s.emitWithAck('create', { name: 'Chủ', badge: 'meo', data: dataVersion(), look: code[0] }))
  // Máy cũ không có trường look.
  await b.join(a.room.code)
  await until(() => a.room.seats.length === 2)
  expect(of(b, a.seat)).toBe(code[0]); expect(readLook(of(a, b.seat))).toEqual(LOOKS[0].outfit)
  b.s.emit('look', code[1]); await until(() => of(a, b.seat) === code[1])
  ;(b.s as unknown as Socket).emit('look', { a: 1 }); ;(b.s as unknown as Socket).emit('look', '<script>.' + code[0])
  await until(() => of(a, b.seat) !== code[1])
  await b.s.emitWithAck('sync'); expect(readLook(of(a, b.seat))).toEqual(LOOKS[1].outfit)
  // Rời rồi vào lại ghế cũ thì dáng còn nguyên.
  const { key } = b; b.s.disconnect(); const c = new Bot(); await c.resume(a.room.code, key)
  expect(readLook(of(c, c.seat))).toEqual(LOOKS[1].outfit)
})
it('chỉ phục vụ tệp trong dist và chặn trang lạ', async () => {
  const fetchRaw = (path: string, headers = {}) => new Promise<{ status: number; body: string }>((ok) => get({ host: '127.0.0.1', port: hub.port, path, headers }, (r) => { let body = ''; r.on('data', (d) => { body += d }).on('end', () => ok({ status: r.statusCode!, body })) }))
  expect((await fetchRaw('/')).body).toContain('ok')
  for (const p of ['/../bi-mat.txt', '/..%2fbi-mat.txt', '/%2e%2e/bi-mat.txt', '/..%5cbi-mat.txt', '/assets/', '/%00']) { const r = await fetchRaw(p); expect(r.status).toBeGreaterThanOrEqual(400); expect(r.body).not.toContain('bí mật') }
  expect(JSON.parse((await fetchRaw('/api/lan')).body)).toMatchObject({ game: 'bbisummer-princes', data: dataVersion() })
  expect((await fetchRaw('/socket.io/?EIO=4&transport=polling', { Origin: 'http://trang-la.example' })).status).toBe(403)
  expect((await fetchRaw('/socket.io/?EIO=4&transport=polling', { Origin: `http://127.0.0.1:${hub.port}` })).status).toBe(200)
})

import { order,challengeOrder } from '../shared/shops'
it('hai máy cùng pha trà, gửi lặp chỉ tính một lần, bình chọn màn tiếp', async () => {
  const bots = await party(2, {mode:'tea', size:1, level:1})
  const [a,b]=bots
  const id=a.match!.id
  skew+=1100
  const c=challengeOrder(id,1,0)
  const act = {kind:'serve' as const,answer:[...order('tea',id,1,0).recipe,String(c.tea),String(c.milk),String(c.brew)]}
  expect((await a.op(act,'tea1')).ok).toBe(true)
  expect((await a.op(act,'tea1')).ok).toBe(true)
  await until(()=>a.match?.round===1)
  expect(b.match!.round).toBe(0)
  skew+=91000
  await until(()=>bots.every(x=>x.match?.result))
  for(const bot of bots){
    expect(bot.match!.result!.ranks[0]).toMatchObject({rank:1,count:1,seat:a.seat})
    bot.s.emit('nextLevel',id,true)
  }
  await until(()=>bots.every(x=>x.match?.level===2))
  for(const bot of bots){expect(bot.match!.round).toBe(0);bot.s.disconnect()}
})

import { PRODUCT } from '../shared/market'
it('bốn máy tranh lấy món cuối trong đội và tách giỏ hai đội', async()=>{
  const bots=await party(4,{mode:'market',size:1,level:1,rule:'team'})
  try{
    const sku=bots[0].match!.shop!.fair.list[0].sku
    const pair=[bots[0],bots[2]]
    await Promise.all(pair.map(b=>b.op({kind:'go',to:PRODUCT.get(sku)!.zone})))
    skew+=12000
    const replies=await Promise.all(pair.map(b=>b.op({kind:'take',sku})))
    expect(replies.filter(r=>r.ok)).toHaveLength(1)
    await until(()=>pair.every(b=>b.match?.shop?.cart[sku]===1))
    expect(bots[1].match!.shop!.cart).toEqual({})
    expect(bots[3].match!.shop!.cart).toEqual({})
  }finally{for(const b of bots)b.s.disconnect()}
})
