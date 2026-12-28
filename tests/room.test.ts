import { describe, expect, it } from 'vitest'
import { addresses } from '../server/address'
import { cleanName, Room } from '../server/room'
import { BLITZ_LIMIT, COUNTDOWN, EMPTY_LIMIT, HOLD, itemsOf, levelsFor, LOAD_LIMIT, puzzle, RACE_LIMIT, RACE_TAIL, type Action, type Config } from '../shared/protocol'
import { judge, newTable } from '../shared/table'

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
  const send = (seat: number, act: Action, id = `op${op++}`) => room.op(seat, { match: room.match!.id, round: room.match!.players.get(seat)!.round, id, rev: 0, act }, g.t)
  /** Xếp k món đúng theo cách giải tham lam. */
  const solve = (seat: number, k = 99) => {
    for (let j = 0; j < k; j++) {
      const m = room.match!, t = m.shared ?? m.players.get(seat)!.table
      const item = itemsOf(t.level).findIndex((_, i) => !t.board.includes(i))
      const to = t.board.findIndex((v, i) => v === null && puzzle(t.level).fits(i, itemsOf(t.level)[item]))
      expect(send(seat, { kind: 'place', item, to }).ok).toBe(true)
      if (m.result || m.players.get(seat)!.tick !== null) return
    }
  }
  return { room, g, keys, send, solve, run }
}
const at = (level: number, item: number, taken: number[] = []) => puzzle(level).target.findIndex((_, i) => !taken.includes(i) && puzzle(level).fits(i, puzzle(level).bag[item]))

describe('chung một kệ', () => {
  it('hai thao tác độc lập cùng thành công, tranh món hoặc tranh ô chỉ một thắng', () => {
    const { room, send } = setup(2)
    const a = at(1, 0)
    const same = puzzle(1).target.findIndex((_, i) => i !== a && puzzle(1).fits(i, puzzle(1).bag[0]))
    expect(send(0, { kind: 'place', item: 0, to: a })).toMatchObject({ ok: true, rev: 1 })
    expect(send(1, { kind: 'place', item: 0, to: same })).toMatchObject({ ok: false, reason: 'item', by: 0 })
    const other = puzzle(1).bag.findIndex((id, i) => i > 0 && puzzle(1).fits(a, id))
    expect(send(1, { kind: 'place', item: other, to: a })).toMatchObject({ ok: false, reason: 'cell', by: 0 })
    const c = at(1, other, [a])
    expect(send(1, { kind: 'place', item: other, to: c })).toMatchObject({ ok: true, rev: 2 })
    expect(room.match!.shared!.owners[c]).toBe(1)
  })
  it('xếp đủ thì cả nhóm thắng, có kỷ lục trong phòng, chơi lại là ván sạch', () => {
    const { room, g, solve, run } = setup(3)
    const first = room.match!.id
    solve(0, 5); g.t += 4000; solve(2)
    expect(room.phase).toBe('result')
    expect(room.match!.result).toMatchObject({ won: true, time: 4000, record: { fresh: true } })
    expect(room.match!.result!.ranks.reduce((n, r) => n + r.count, 0)).toBe(12)
    run()
    expect(room.match!.id).not.toBe(first)
    expect(room.match!.shared!.board.every((v) => v === null)).toBe(true)
    expect(room.op(0, { match: first, round: 0, id: 'cu', rev: 0, act: { kind: 'place', item: 0, to: at(1, 0) } }, g.t)).toMatchObject({ ok: false, reason: 'old' })
  })
  it('trang trí tự do: đặt, đổi chỗ, cất; chỉ chủ phòng hoàn tất', () => {
    const { room, g, send } = setup(2, { mode: 'free', size: 3, level: 0 })
    expect(room.match!.shared!.board).toHaveLength(72)
    send(0, { kind: 'place', item: 0, to: 71 }); send(1, { kind: 'place', item: 1, to: 0 })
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
  it('sai trả về giỏ, món đúng bị khóa, gửi lặp không cộng thêm', () => {
    const { room, send } = setup(2, { mode: 'race' })
    const to = at(1, 0), bad = puzzle(1).target.findIndex((_, i) => !puzzle(1).fits(i, puzzle(1).bag[0]))
    expect(send(0, { kind: 'place', item: 0, to: bad })).toMatchObject({ ok: false, reason: 'wrong' })
    const ok = send(0, { kind: 'place', item: 0, to }, 'x')
    expect(send(0, { kind: 'place', item: 0, to }, 'x')).toEqual(ok)
    expect(send(0, { kind: 'store', item: 0, from: to })).toMatchObject({ ok: false, reason: 'locked' })
    expect(room.matchView(0)!.progress.map((p) => p.count)).toEqual([1, 0])
    // Bàn của người kia độc lập.
    expect(send(1, { kind: 'place', item: 0, to }).ok).toBe(true)
  })
  it('người đầu về đích mở 15 giây, người chưa xong xếp theo số món, bằng nhau đồng hạng', () => {
    const { room, g, solve, send } = setup(4, { mode: 'race' })
    solve(1, 3); solve(2, 3); solve(3, 5)
    g.t += 20_000; solve(0)
    expect(room.match!.end).toBe(g.t + RACE_TAIL)
    g.t += RACE_TAIL
    expect(send(1, { kind: 'place', item: 11, to: 0 })).toMatchObject({ ok: false, reason: 'late' })
    room.tick(g.t)
    expect(room.match!.result!.ranks.map((r) => [r.seat, r.rank])).toEqual([[0, 1], [3, 2], [1, 3], [2, 3]])
  })
  it('về đích cùng nhịp 50 ms thì đồng hạng, khác nhịp thì không', () => {
    for (const [gap, ranks] of [[30, [1, 1]], [60, [1, 2]]] as const) {
      const { room, g, solve } = setup(2, { mode: 'race' })
      solve(0, 11); solve(1, 11)
      g.t += 10_000; solve(0, 1); g.t += gap; solve(1, 1)
      expect(room.phase).toBe('result')
      expect(room.match!.result!.ranks.map((r) => r.rank)).toEqual(ranks)
    }
  })
  it('hết 5 phút thì dừng, chưa đếm ngược xong thì chưa nhận thao tác', () => {
    const { room, g } = setup(2, { mode: 'race' })
    g.t = room.match!.start! - 1
    expect(room.op(0, { match: room.match!.id, round: 0, id: 'som', rev: 0, act: { kind: 'place', item: 0, to: at(1, 0) } }, g.t)).toMatchObject({ reason: 'early' })
    g.t = room.match!.start! + RACE_LIMIT; room.tick(g.t)
    expect(room.match!.result!.ranks.map((r) => r.rank)).toEqual([1, 1])
    expect(room.match!.result!.record).toBeNull()
  })
})

describe('đua 90 giây', () => {
  it('cùng chuỗi kệ, tự sang kệ, giữ điểm, lệnh của kệ trước bị bỏ', () => {
    const { room, g, solve } = setup(2, { mode: 'blitz' })
    const m = room.match!
    solve(0, 12)
    const p = m.players.get(0)!
    expect([p.round, p.score, p.table.level]).toEqual([1, 12, m.levels[1]])
    expect(room.op(0, { match: m.id, round: 0, id: 'tre', rev: 0, act: { kind: 'place', item: 0, to: 0 } }, g.t)).toMatchObject({ reason: 'old' })
    solve(1, 12); expect(m.players.get(1)!.table.level).toBe(m.levels[1])
    solve(1, 2)
    g.t = m.start! + BLITZ_LIMIT; room.tick(g.t)
    expect(m.result!.ranks.map((r) => [r.seat, r.rank, r.count])).toEqual([[1, 1, 14], [0, 2, 12]])
  })
  it('chỉ chọn đề vừa cỡ phòng, bằng điểm đồng hạng', () => {
    expect([1, 2, 3].map((s) => levelsFor(s).length)).toEqual([27, 63, 100])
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
    expect(cleanName(null)).toBe('Bạn nhỏ')
    const t = newTable(1, 1)
    for (const a of [null, {}, { kind: 'place', item: -1, to: 0 }, { kind: 'place', item: 0, to: 1.5 }, { kind: 'place', item: 0, to: '0' }, { kind: 'bay', item: 0 }]) expect(judge(t, a as unknown as Action, 0)).toMatchObject({ reason: 'bad' })
    const { room, g } = setup(2)
    for (const o of [null, 5, 'x', {}, { id: 'a' }]) expect(room.op(0, o, g.t).ok).toBe(false)
  })
})

it('chọn Wi-Fi trước VPN, WSL và Docker', () => {
  const i = (address: string) => [{ address, family: 'IPv4' as const, internal: false, netmask: '', mac: '', cidr: null }]
  const list = addresses({ 'vEthernet (WSL)': i('172.20.0.1'), Tailscale: i('100.85.1.2'), docker0: i('172.17.0.1'), 'Wi-Fi': i('192.168.1.20'), Ethernet: i('10.0.0.4'), x: i('169.254.1.1') })
  expect(list.map((a) => a.ip)).toEqual(['192.168.1.20', '10.0.0.4', '100.85.1.2', '172.20.0.1', '172.17.0.1'])
})
