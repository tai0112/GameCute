import { describe, expect, it } from 'vitest'
import { addresses } from '../server/address'
import { cleanName, Room } from '../server/room'
import { BLITZ_LIMIT, COUNTDOWN, EMPTY_LIMIT, HOLD, levelsFor, LOAD_LIMIT, puzzle, RACE_LIMIT, RACE_TAIL, type Act, type Action, type Config } from '../shared/protocol'
import { grade } from '../src/engine/studio'
import { apply, inverse, judge, newTable } from '../shared/table'

/** Phòng với n bạn và đồng hồ giả. */
function setup(n: number, config: Partial<Config> = {}, start = true) {
  const log: { to: number | 'all'; ev: string; args: unknown[] }[] = []
  const g = { t: 1000, log }
  const room = new Room('123456', { to: (seat, ev, ...args) => { log.push({ to: seat, ev, args }) }, all: (ev, ...args) => { log.push({ to: 'all', ev, args }) } }, g.t)
  const keys = Array.from({ length: n }, (_, i) => { const s = room.join(`Bạn ${i}`, 'meo', g.t++); if (typeof s === 'string') throw new Error(s); return s.key })
  room.setConfig(0, { mode: 'coop', size: 1, level: 1, ...config })
  const run = () => {
    for (let i = 0; i < n; i++) room.ready(i, true, g.t)
    for (let i = 0; i < n; i++) room.loaded(i, room.match!.id, g.t)
    g.t = room.match!.start!
    room.tick(g.t)
  }
  if (start) run()
  let op = 0
  const send = (seat: number, act: Act, id = `op${op++}`) => room.op(seat, { match: room.match!.id, round: room.match!.players.get(seat)!.round, id, rev: 0, act }, g.t)
  /** Đặt k món đúng theo cách tham lam; đủ bàn thì bấm Kiểm tra. */
  const solve = (seat: number, k = 999, check = true) => {
    for (let j = 0; j < k; j++) {
      const m = room.match!, t = m.shared ?? m.players.get(seat)!.table, bag = puzzle(t.level).bag
      const item = bag.findIndex((model, i) => !t.board.includes(i) && t.board.some((v,j)=>v===null && puzzle(t.level).fits(j,model)))
      if (item < 0) break
      const to = t.board.findIndex((v, i) => v === null && puzzle(t.level).fits(i, bag[item]))
      expect(send(seat, { kind: 'place', item, to, other: null }).ok).toBe(true)
    }
    const m = room.match!, t = m.shared ?? m.players.get(seat)!.table
    if (check && !m.result && t.board.every((v) => v !== null)) expect(send(seat, { kind: 'check' }).grade).toMatchObject({ ok: true })
  }
  return { room, g, keys, send, solve, run }
}
const at = (level: number, item: number, taken: number[] = []) => puzzle(level).target.findIndex((_, i) => !taken.includes(i) && puzzle(level).fits(i, puzzle(level).bag[item]))

describe('chung một kệ', () => {
  it('hai thao tác độc lập cùng thành công, tranh món hoặc tranh ô chỉ một thắng', () => {
    const { room, send } = setup(2)
    expect(send(0, { kind: 'place', item: 0, to: 3, other: null })).toMatchObject({ ok: true, rev: 1 })
    expect(send(1, { kind: 'place', item: 0, to: 4, other: null })).toMatchObject({ ok: false, reason: 'item', by: 0 })
    expect(send(1, { kind: 'place', item: 1, to: 3, other: null })).toMatchObject({ ok: false, reason: 'cell', by: 0 })
    expect(send(1, { kind: 'place', item: 1, to: 4, other: null })).toMatchObject({ ok: true, rev: 2 })
    expect(room.match!.shared!.owners[4]).toBe(1)
  })
  it('đặt sai vẫn được, máy chủ không nói sai; Kiểm tra chỉ trả tổng số; sửa rồi mới thắng', () => {
    const { room, g, send } = setup(2)
    const p = puzzle(1), item = 0, wrong = p.target.findIndex((_, i) => !p.fits(i, p.bag[item]))
    const ack = send(0, { kind: 'place', item, to: wrong, other: null })
    expect(ack).toEqual({ ok: true, rev: 1 })
    expect(send(1, { kind: 'check' }).grade).toEqual({ right: 0, total: 8, ok: false, parts: [] })
    expect(g.log.filter((x) => x.ev === 'graded')).toHaveLength(1)
    const right = p.target.findIndex((_, i) => p.fits(i, p.bag[item]))
    send(1, { kind: 'move', item, from: wrong, to: right, other: null })
    expect(send(1, { kind: 'check' }).grade!.right).toBe(1)
    expect(room.phase).toBe('playing')
  })
  it('đặt lên ô có đồ thì món cũ về giỏ; hoàn tác không đè thay đổi mới của bạn khác', () => {
    const { room, send } = setup(2)
    send(0, { kind: 'place', item: 0, to: 3, other: null })
    const a: Action = { kind: 'place', item: 1, to: 3, other: 0 }
    expect(send(0, a).ok).toBe(true)
    expect(room.match!.shared!.board.filter((v) => v !== null)).toEqual([1])
    send(1, { kind: 'move', item: 1, from: 3, to: 7, other: null })
    expect(send(0, inverse(a))).toMatchObject({ ok: false })
    expect(room.match!.shared!.board[7]).toBe(1)
  })
  it('xếp đủ thì cả nhóm thắng, có kỷ lục trong phòng, chơi lại là ván sạch', () => {
    const { room, g, solve, run } = setup(3)
    const first = room.match!.id
    solve(0, 5); g.t += 4000; solve(2)
    expect(room.phase).toBe('result')
    expect(room.match!.result).toMatchObject({ won: true, time: 4000, record: { fresh: true } })
    expect(room.match!.result!.ranks.reduce((n, r) => n + r.count, 0)).toBe(8)
    run()
    expect(room.match!.id).not.toBe(first)
    expect(room.match!.shared!.board.every((v) => v === null)).toBe(true)
    expect(room.op(0, { match: first, round: 0, id: 'cu', rev: 0, act: { kind: 'place', item: 0, to: 0, other: null } }, g.t)).toMatchObject({ ok: false, reason: 'old' })
  })
  it('trang trí tự do: đặt, đổi chỗ, cất; chỉ chủ phòng hoàn tất', () => {
    const { room, g, send } = setup(2, { mode: 'free', size: 3, level: 0 })
    expect(room.match!.shared!.board).toHaveLength(72)
    send(0, { kind: 'place', item: 0, to: 71, other: null }); send(1, { kind: 'place', item: 1, to: 0, other: null })
    expect(send(1, { kind: 'move', item: 0, from: 71, to: 0, other: 1 }).ok).toBe(true)
    expect([room.match!.shared!.board[0], room.match!.shared!.board[71]]).toEqual([0, 1])
    // Bạn 0 thao tác theo hình ảnh cũ: không được làm mất món nào.
    expect(send(0, { kind: 'move', item: 0, from: 71, to: 5, other: null })).toMatchObject({ ok: false, reason: 'moved' })
    expect(send(0, { kind: 'store', item: 1, from: 71 }).ok).toBe(true)
    room.finish(1, g.t); expect(room.match!.result).toBeNull()
    room.finish(0, g.t); expect(room.match!.result).toMatchObject({ mode: 'free', won: true })
  })
})

describe('đua xếp kệ', () => {
  it('món đúng không bị khóa, gửi lặp không tính hai lần, bàn riêng, không lộ đúng sai cho đối thủ', () => {
    const { room, g, send } = setup(2, { mode: 'race' })
    const to = at(1, 0)
    const ok = send(0, { kind: 'place', item: 0, to, other: null }, 'x')
    expect(send(0, { kind: 'place', item: 0, to, other: null }, 'x')).toEqual(ok)
    expect(room.matchView(0)!.progress.map((p) => p.count)).toEqual([1, 0])
    expect(send(1, { kind: 'place', item: 0, to, other: null }).ok).toBe(true)
    expect(send(0, { kind: 'store', item: 0, from: to }).ok).toBe(true)
    send(0, { kind: 'check' })
    expect(g.log.filter((x) => x.ev === 'graded' || (x.ev === 'patch' && x.to === 'all'))).toEqual([])
  })
  it('người đầu về đích mở 15 giây, người chưa xong xếp theo số món, bằng nhau đồng hạng', () => {
    const { room, g, solve, send } = setup(4, { mode: 'race' })
    solve(1, 3); solve(2, 3); solve(3, 5)
    g.t += 20_000; solve(0)
    expect(room.match!.end).toBe(g.t + RACE_TAIL)
    g.t += RACE_TAIL
    expect(send(1, { kind: 'place', item: 7, to: 0, other: null })).toMatchObject({ ok: false, reason: 'late' })
    room.tick(g.t)
    expect(room.match!.result!.ranks.map((r) => [r.seat, r.rank])).toEqual([[0, 1], [3, 2], [1, 3], [2, 3]])
  })
  it('về đích cùng nhịp 50 ms thì đồng hạng, khác nhịp thì không', () => {
    for (const [gap, ranks] of [[30, [1, 1]], [60, [1, 2]]] as const) {
      const { room, g, solve, send } = setup(2, { mode: 'race' })
      solve(0, 99, false); solve(1, 99, false)
      g.t += 10_000; send(0, { kind: 'check' }); g.t += gap; send(1, { kind: 'check' })
      expect(room.phase).toBe('result')
      expect(room.match!.result!.ranks.map((r) => r.rank)).toEqual(ranks)
    }
  })
  it('hết 5 phút thì dừng, chưa đếm ngược xong thì chưa nhận thao tác', () => {
    const { room, g } = setup(2, { mode: 'race' })
    g.t = room.match!.start! - 1
    expect(room.op(0, { match: room.match!.id, round: 0, id: 'som', rev: 0, act: { kind: 'place', item: 0, to: 0, other: null } }, g.t)).toMatchObject({ reason: 'early' })
    g.t = room.match!.start! + RACE_LIMIT; room.tick(g.t)
    expect(room.match!.result!.ranks.map((r) => r.rank)).toEqual([1, 1])
    expect(room.match!.result!.record).toBeNull()
  })
})

describe('đua 90 giây', () => {
  it('cùng chuỗi kệ, tự sang kệ, giữ điểm, lệnh của kệ trước bị bỏ', () => {
    const { room, g, solve, send } = setup(2, { mode: 'blitz' })
    const m = room.match!
    solve(0, 8)
    const p = m.players.get(0)!
    expect([p.round, p.bank, p.table.level]).toEqual([1, 8, m.levels[1]])
    expect(room.op(0, { match: m.id, round: 0, id: 'tre', rev: 0, act: { kind: 'place', item: 0, to: 0, other: null } }, g.t)).toMatchObject({ reason: 'old' })
    solve(1, 8); expect(m.players.get(1)!.table.level).toBe(m.levels[1])
    solve(1, 3)
    // Di chuyển món đúng sang ô sai thì mất điểm tạm; đặt lại không cộng lặp.
    const t = m.players.get(1)!.table, from = t.board.findIndex((v) => v !== null), item = t.board[from]!, q = puzzle(t.level)
    const bad = q.target.findIndex((_, i) => t.board[i] === null && !q.fits(i, q.bag[item]))
    send(1, { kind: 'move', item, from, to: bad, other: null })
    const now = m.players.get(1)!.table, extra = Math.max(0, grade(now.level, now.board).right - q.start.filter((x) => x !== null).length)
    g.t = m.start! + BLITZ_LIMIT; room.tick(g.t)
    expect(m.result!.ranks.map((r) => [r.seat, r.count])).toEqual(expect.arrayContaining([[1, 8 + extra], [0, 8]]))
  })
  it('chỉ chọn đề vừa cỡ phòng, bằng điểm đồng hạng', () => {
    expect([1, 2, 3, 4, 5].map((s) => levelsFor(s).length)).toEqual([118, 173, 200, 215, 230])
    const { room, g } = setup(2, { mode: 'blitz', level: 0 })
    expect(room.match!.levels.every((n) => puzzle(n).target.length <= 24)).toBe(true)
    g.t += BLITZ_LIMIT; room.tick(g.t)
    expect(room.match!.result!.ranks.map((r) => r.rank)).toEqual([1, 1])
  })
})

describe('phòng', () => {
  it('chỉ chủ phòng đổi luật, đổi luật hủy sẵn sàng, cần đủ người và tải xong', () => {
    const { room, g } = setup(2, {}, false)
    room.ready(1, true, g.t)
    room.setConfig(1, { mode: 'race', size: 1, level: 1 }); expect(room.config.mode).toBe('coop')
    room.setConfig(0, { mode: 'race', size: 1, level: 100 }); expect(room.config.level).toBe(1)
    room.setConfig(0, { mode: 'race', size: 1, level: 0 }); expect(room.seats.some((s) => s.ready)).toBe(false)
    room.ready(0, true, g.t); expect(room.phase).toBe('lobby')
    room.ready(1, true, g.t); expect(room.phase).toBe('loading')
    expect(room.join('Muộn', 'tho', g.t)).toMatch(/đang chơi/)
    room.loaded(0, room.match!.id, g.t); room.loaded(1, 'sai', g.t); expect(room.phase).toBe('loading')
    room.loaded(1, room.match!.id, g.t); expect(room.match!.start).toBe(g.t + COUNTDOWN)
    expect(setup(1, {}, false).room.phase).toBe('lobby')
  })
  it('máy tải quá lâu thì về phòng chờ và nói rõ ai', () => {
    const { room, g } = setup(2, {}, false)
    room.ready(0, true, g.t); room.ready(1, true, g.t); room.loaded(0, room.match!.id, g.t)
    room.tick(g.t + LOAD_LIMIT)
    expect(room.phase).toBe('lobby'); expect(room.notice).toContain('Bạn 1')
  })
  it('giữ ghế 30 giây, quá hạn thì rời trận và trao chủ phòng cho người kết nối lâu nhất', () => {
    const { room, g, keys } = setup(3, { mode: 'race' })
    room.offline(0, g.t); room.tick(g.t + HOLD - 1); expect(room.host).toBe(0)
    expect(room.resume(keys[0], g.t + 100)?.seat).toBe(0)
    expect(room.resume('x'.repeat(32), g.t)).toBeNull()
    room.offline(0, g.t + 200); room.tick(g.t + 200 + HOLD)
    expect(room.host).toBe(1); expect(room.seats[0].left).toBe(true)
    expect(room.resume(keys[0], g.t + 200 + HOLD)).toBeNull()
  })
  it('phòng trống 5 phút thì dọn, khóa ghế không nằm trong dữ liệu gửi đi', () => {
    const { room, g, keys } = setup(2)
    const sent = JSON.stringify(g.log)
    for (const k of keys) expect(sent).not.toContain(k)
    room.leave(0, g.t); room.leave(1, g.t)
    expect(room.tick(g.t + EMPTY_LIMIT - 1)).toBe(true)
    expect(room.tick(g.t + EMPTY_LIMIT)).toBe(false)
  })
  it('làm sạch biệt danh và từ chối lệnh dị dạng', () => {
    expect(cleanName('  Mây\u202e\n\u0000 xinh  ')).toBe('Mây xinh')
    expect(cleanName('a'.repeat(500))).toHaveLength(14)
    expect(cleanName(null)).toBe('Bé nhỏ')
    const t = newTable(1, 1)
    for (const a of [null, {}, { kind: 'place', item: -1, to: 0, other: null }, { kind: 'place', item: 0, to: 1.5, other: null }, { kind: 'place', item: 0, to: '0', other: null }, { kind: 'place', item: 0, to: 0 }, { kind: 'bay', item: 0 }]) expect(judge(t, a as unknown as Action, 0)).toMatchObject({ reason: 'bad' })
    const { room, g } = setup(2)
    for (const o of [null, 5, 'x', {}, { id: 'a' }]) expect(room.op(0, o, g.t).ok).toBe(false)
  })
})

it('chọn Wi-Fi trước VPN, WSL và Docker', () => {
  const i = (address: string) => [{ address, family: 'IPv4' as const, internal: false, netmask: '', mac: '', cidr: null }]
  const list = addresses({ 'vEthernet (WSL)': i('172.20.0.1'), Tailscale: i('100.85.1.2'), docker0: i('172.17.0.1'), 'Wi-Fi': i('192.168.1.20'), Ethernet: i('10.0.0.4'), x: i('169.254.1.1') })
  expect(list.map((a) => a.ip)).toEqual(['192.168.1.20', '10.0.0.4', '100.85.1.2', '172.20.0.1', '172.17.0.1'])
})

it('hoàn tác mọi lệnh đưa bàn về đúng như cũ', () => {
  let t = newTable(0, 5)
  const acts: Action[] = [{ kind: 'place', item: 0, to: 143, other: null }, { kind: 'place', item: 48, to: 1, other: null }, { kind: 'move', item: 0, from: 143, to: 1, other: 48 }, { kind: 'place', item: 5, to: 1, other: 0 }, { kind: 'store', item: 48, from: 143 }]
  const past = [t.board]
  for (const a of acts) { const v = judge(t, a, 0); if (!v.ok) throw new Error(v.reason); t = apply(t, v.changes, t.rev + 1); past.push(t.board) }
  for (const a of [...acts].reverse()) { past.pop(); const v = judge(t, inverse(a), 0); if (!v.ok) throw new Error(v.reason); t = apply(t, v.changes, t.rev + 1); expect(t.board).toEqual(past.at(-1)) }
})

it('chỉ chủ phòng được dừng đúng ván và mọi ghế vẫn còn', () => {
  const { room, run } = setup(2)
  const id = room.match!.id
  room.stopRound(1, id)
  expect(room.phase).toBe('playing')
  room.stopRound(0, id)
  expect(room.phase).toBe('lobby')
  expect(room.view().seats.filter(s => s.online && !s.ready)).toHaveLength(2)
  run()
  room.stopRound(0, id)
  expect(room.phase).toBe('playing')
})
it('đi chợ chớp nhoáng giới hạn thời gian và ví', () => {
  const { room, send } = setup(2, {mode:'market', rule:'rush'})
  const m = room.match!, f = m.fair!, shop = m.players.get(0)!.shop!
  expect(m.end! - m.start!).toBe(90000)
  const sku = f.shelves[f.zones[0]]![0]
  shop.trip.to = f.zones[0]
  shop.cart = Object.fromEntries(f.list.map(l => [l.sku,l.qty]))
  expect(send(0, {kind:'take',sku}).reason).toBe('budget')
})
it('theo thứ tự từ chối lấy trước dòng sau', () => {
  const { room, send } = setup(2, {mode:'market', rule:'order'})
  const m = room.match!, f = m.fair!, shop = m.players.get(0)!.shop!
  for (const i of [1,0]) {
    const sku = f.list[i].sku
    shop.trip.to = f.zones.find(z => f.shelves[z]!.includes(sku))!
    expect(send(0, {kind:'take',sku}).ok).toBe(i === 0)
  }
})

it('chọn màn tiếp ngay trong kết quả, không trộn phiếu chơi lại', () => {
  const { room, g, solve } = setup(2)
  solve(0)
  expect(room.phase).toBe('result')
  const id = room.match!.id
  room.nextLevel(1, id, true, g.t)
  room.ready(0, true, g.t)
  expect(room.phase).toBe('result')
  room.nextLevel(1, id, false, g.t)
  room.nextLevel(0, id, true, g.t)
  room.nextLevel(1, 'old', true, g.t)
  expect(room.phase).toBe('result')
  room.nextLevel(1, id, true, g.t)
  expect(room.phase).toBe('loading')
  expect(room.match!.level).toBe(2)
  expect(room.view().seats.every(s => s.online && !s.next)).toBe(true)
})

import { PRODUCT, receiptQuiz } from '../shared/market'
it.each([1, 11, 21])('hóa đơn bí mật màn %i kiểm tra tiền tại máy chủ', level => {
  const { room, send } = setup(2, { mode: 'market', rule: 'math', level })
  const m = room.match!, f = m.fair!, shop = m.players.get(0)!.shop!
  shop.trip.to = 'quay'
  shop.cart = Object.fromEntries(f.list.map(l => [l.sku, l.qty]))
  const { rows } = receiptQuiz(f)
  expect(rows.length).toBe(level > 10 ? 3 : 2)
  const answer = rows.reduce((sum, l) => sum + PRODUCT.get(l.sku)!.price * l.qty, 0)
  expect(send(0, { kind: 'pay' }).reason).toBe('bill')
  expect(send(0, { kind: 'pay', answer: answer + 1 }).reason).toBe('bill')
  expect(send(0, { kind: 'pay', answer }).ok).toBe(true)
})

import { icingTarget,packOptions,scanCode,recallOrder,challengeOrder,order, shops, validOrder, type ShopMode } from '../shared/shops'
it.each(Object.keys(shops) as ShopMode[])('đấu tiệm %s cùng đề, kiểm điểm, chống gửi lặp và xếp hạng', mode=>{
  const {room,send,g}=setup(2,{mode,level:12})
  const m=room.match!
  expect(m.end!-m.start!).toBe(90000)
  for(let level=1;level<=12;level++){
    const o=order(mode,m.id,level,0)
    let answer=mode==='till'?[...o.items.map(scanCode),...Array(o.change).fill('1')]:mode==='bloom'?[...o.pattern].reverse():mode==='echo'?recallOrder(o.pattern,o.recall):mode==='cake'?[...o.recipe,icingTarget(level,0).map(p=>p[0]).join('-')]:o.recipe
    const c=challengeOrder(m.id,level,0)
    if(mode==='tea'||mode==='parcel'){
      expect(validOrder(mode,m.id,level,0,answer)).toBe(false)
      answer=[...answer,...(mode==='tea'?[c.tea,c.milk,c.brew]:packOptions(c.holes,[])[0]).map(String)]
    }
    expect(validOrder(mode,m.id,level,0,answer)).toBe(true)
    if(level!==12)continue
    g.t+=1000
    expect(send(0,{kind:'serve',answer:[]}).ok).toBe(false)
    expect(send(0,{kind:'serve',answer},'same').ok).toBe(true)
    expect(send(0,{kind:'serve',answer},'same').ok).toBe(true)
    expect(room.matchView(0)?.round).toBe(1)
    expect(room.matchView(1)?.round).toBe(0)
  }
  room.tick(m.end!+1)
  expect(m.result?.ranks[0]).toMatchObject({seat:0,count:1,rank:1})
})

import {duo,pack,puzzleCats,playPair,startPair,pairView,drop,blank,type Duo} from '../shared/duo'
it.each(Object.keys(duo) as Duo[])('phòng hai người %s có trạng thái riêng và kết thúc đúng giờ',mode=>{
 const {room,g}=setup(2,{mode,level:1})
 expect(room.matchView(0)!.pair!.me).toBe(0)
 expect(room.matchView(1)!.pair!.me).toBe(1)
 g.t=room.match!.end!;room.tick(g.t)
 expect(room.phase).toBe('result')
 if(mode==='cup')expect(room.matchView(0)!.pair!.history.length).toBe(3)
})
it('manh mối riêng, xác nhận đồng bộ và chống gửi lại',()=>{
 const {room,send,g}=setup(2,{mode:'secret'})
 const clue=(i:number)=>room.matchView(i)!.pair!.secret
 const first={kind:'serve' as const,answer:['0',String(clue(1))]}
 expect(send(0,first,'same').ok).toBe(true)
 expect(send(0,first,'same').ok).toBe(true)
 g.t+=600
 expect(send(1,{kind:'serve',answer:['1',String(clue(0))]}).ok).toBe(true)
 expect(room.matchView(1)!.pair!.scores).toEqual([1,1])
})
it('giấu vị trí và từ khoá',()=>{
 const d=startPair('hide',1,90)
 expect(playPair(d,0,['0','3'],0)).toBe(true)
 expect(pairView(d,1).hidden).toBe(-1)
 expect(playPair(d,1,['1','3'],800)).toBe(true)
 expect(d.scores[1]).toBe(1)
 expect(pairView(startPair('draw',1,1),1).secret).toBe(-1)
})
it('thả trái đồng thời, ghép quả, không nhận ô sai',()=>{
 const a=blank();drop(a,1,1);expect(drop(a,1,1)).toBe(2)
 const d=startPair('fruit',2,30)
 for(const i of [0,1])expect(playPair(d,i,['0','2'],0)).toBe(true)
 expect(playPair(d,1,['1','-1'],400)).toBe(false)
})
it('mọi giỏ mèo đủ số ô',()=>{
 for(let n=1;n<=100;n++)expect(pack(n).reduce((x,y)=>x+y)).toBe(puzzleCats(n).filter(x=>!x).length)
})
it('nhà chung chỉ cho chủ khôi phục toàn bộ, từng bé được thay từng ô',()=>{
 const {room}=setup(2,{},false)
 room.furnish(1,[1,2,3,4,5,6])
 expect(room.view().cottage).toEqual([])
 room.furnish(0,[1,2,3,4,5,6]);room.furnish(1,[3,9]);room.furnish(0,[-1,20])
 expect(room.view().cottage).toEqual([1,2,3,9,5,6])
})
it('đủ 100 bố cục mèo khác nhau',()=>{
 expect(new Set(Array.from({length:100},(_,n)=>puzzleCats(n+1).join(''))).size).toBe(100)
})
it('thực hiện từng công đoạn trong các trò đôi',()=>{
 const test=(g:Duo,moves:number[][])=>{
   const d=startPair(g,1,0)
   moves.forEach(([i,...args],k)=>expect(playPair(d,i,[d.local[i],...args].map(String),950*k),g).toBe(true))
   return d
 }
 expect(test('hotel',[[0,0],[1,0],[0,0]]).scores).toEqual([1,1])
 expect(test('move',[[0,1],[0,2],[0,3],[1,7],[1,11],[1,15]]).scores).toEqual([1,1])
 expect(test('kitchen',[[0,0],[1,1],[0,6],[1,10],[1,1,1],[0,3,1],[1,0,1],[1,11],[0,12]]).scores).toEqual([3,3])
 expect(test('draw',[[0,0,0,10,11,12,13],[1,0]]).scores).toEqual([1,1])
 expect(test('fashion',[[0,0],[1,63]]).scores).toEqual([3,0])
 expect(test('claw',[[0,0],[0,0]]).count[0]).toBe(1)
 expect(test('treasure',[[0,1],[1,14]]).pos).toEqual([1,14])
 expect(test('cats',[[0,4,0]]).scores[0]).toBe(3)
})
it('mua luân phiên không bấm liên tục hay lấy lại cùng mặt hàng',()=>{
 const d=startPair('budget',1,0)
 expect(playPair(d,0,['0','0'],0)).toBe(true)
 expect(playPair(d,0,['1','1'],400)).toBe(false)
 expect(playPair(d,1,['1','0'],400)).toBe(false)
 for(let n=1;n<8;n++)expect(playPair(d,n%2,[String(n),String(n)],n*500)).toBe(true)
 expect(d.scores).toEqual([25,43])
})
it('đồng bộ nét vẽ riêng, khôi phục được sau khi nối lại và không gửi cả bàn',()=>{
 const {room,send,g}=setup(2,{mode:'draw'})
 g.log.length=0
 for(let n=0;n<20;n++){
   const act={kind:'serve' as const,answer:[n,1,0,10,20,30,40].map(String)}
   expect(send(0,act,'pen'+n).ok).toBe(true)
   expect(send(0,act,'pen'+n).ok).toBe(true)
 }
 expect(g.log.filter(e=>e.ev==='ink'&&e.to===1)).toHaveLength(20)
 expect(g.log.some(e=>e.ev==='match')).toBe(false)
 expect(room.matchView(1)?.pair?.lines).toHaveLength(20)
 expect(send(0,{kind:'serve',answer:['20','7']}).ok).toBe(true)
 expect(room.matchView(1)?.pair?.lines).toHaveLength(19)
})
import {island,station,cook} from '../shared/adventure'
it('bếp không cho bỏ qua sơ chế, chọn sai bếp hoặc nhấc quá sớm',()=>{
 const p=station(0)
 expect(cook(p,0,12,0,2)).toBe(false)
 for(const k of [0,1,6])expect(cook(p,0,k,0,2)).toBe(true)
 expect(cook(p,0,10,0,2)).toBe(false)
 expect(cook(p,1,8,0,2)).toBe(false)
 expect(cook(p,1,10,0,2)).toBe(true)
 expect(cook(p,0,11,300,2)).toBe(false)
 expect(cook(p,1,11,6500,2)).toBe(true)
 expect(p.stars).toBe(1)
})
it('đảo đối xứng và cả hai người tới được chìa và kho báu theo bờ',()=>{
 for(let i=0;i<12;i++){
   const t=island(i,0)
   expect(t).toEqual([...t].reverse())
   for(const v of ['🔑','💎','🪙','🌀','🪨'])expect(t.filter(k=>k===v)).toHaveLength(2)
   for(const k of [0,1,2,3,7,11,15,14,13,12,8,4])expect(['🪨','🌀']).not.toContain(t[k])
 }
})
