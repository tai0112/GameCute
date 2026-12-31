import {decor,isDuo,startPair,pairView,playPair,advancePair,type Pair} from '../shared/duo'
import { randomBytes, randomInt, timingSafeEqual } from 'node:crypto'
import {
  BADGES, BLITZ_LIMIT, COUNTDOWN, EMPTY_LIMIT, HOLD, IDLE_LIMIT, isRace, following, levelsOf, LOAD_LIMIT, MODES, SIZES, NAME_MAX, RACE_LIMIT, RACE_TAIL, SEATS, TICK,
  type Action, type Badge, type Config, type MatchView, type Op, type OpAck, type Grade, type Phase, type Progress, type ShopAction, type Rank, type Result, type RoomView, type ToClient,
} from '../shared/protocol'
import { apply, judge, newTable, placed, type Table } from '../shared/table'
import { PAST, puzzle } from '../src/engine/studio'
import { steerTrip, coldItem, challenge, prepare, mass, eventZone, quote, spent, coupons, reward, mealZones, type Mission, allowance, PICK_MS, planList, strategic, tripScore, SPEED, receiptQuiz, audit, CART_MAX, isPlace, makeFair, MARKET_LIMIT, matched, priceOf, PRODUCT, standAt, travel, unitsOf, type Cart, type Fair, type Trip } from '../shared/market'
import { cleanLook } from '../shared/look'
import { grade } from '../src/engine/studio'

interface Seat {
  next?: boolean
  seat: number; name: string; badge: Badge; key: string
  since: number; offAt: number | null; left: boolean; ready: boolean; loaded: boolean; look: string
}
interface Shop { mission?:Mission; distance?:number; returns?:number; plan?:Fair['list']; cart: Cart; trip: Trip; rev: number; paid: boolean }
import { isShop, validOrder } from '../shared/shops'
interface Player { lastPick?:number; lastPay?:number; servedAt?: number; table: Table; round: number; /** Điểm các kệ đã chốt. */ bank: number; tick: number | null; seen: Map<string, OpAck>; shop: Shop | null }
interface Match {
  pair?:Pair
  id: string; config: Config; level: number; levels: number[]
  start: number | null; end: number | null
  shared: Table | null; fair: Fair | null; players: Map<number, Player>; result: Result | null; loadBy: number
}
export interface Wire {
  to<E extends keyof ToClient>(seat: number, event: E, ...args: Parameters<ToClient[E]>): void
  all<E extends keyof ToClient>(event: E, ...args: Parameters<ToClient[E]>): void
}

export function cleanName(v: unknown) {
  // Bỏ ký tự điều khiển, ký tự ẩn và đảo chiều chữ; React lo phần thoát HTML.
  const s = typeof v === 'string' ? v.slice(0, 200).normalize('NFC').replace(/[\p{C}\p{Zl}\p{Zp}]/gu, ' ').replace(/\s+/g, ' ').trim() : ''
  return [...new Intl.Segmenter('vi').segment(s)].slice(0, NAME_MAX).map((x) => x.segment).join('').slice(0, 60) || 'Bé nhỏ'
}
export const cleanBadge = (v: unknown): Badge => (typeof v === 'string' && Object.hasOwn(BADGES, v) ? (v as Badge) : 'tho')
export const clockText = (ms: number) => `${Math.floor(ms / 60_000)}:${((ms % 60_000) / 1000).toFixed(2).padStart(5, '0').replace('.', ',')}`

/** Một phòng chơi. Mọi quyết định dựa trên `now` được truyền vào nên kiểm thử được bằng đồng hồ giả. */
/** Món bày sẵn trong đề không tính điểm cho ai. */
const gifts = (level: number) => (level ? puzzle(level).start.filter((x) => x !== null).length : 0)
export class Room {
  phase: Phase = 'lobby'
  config: Config = { mode: 'coop', size: 1, level: 1 }
  seats: Seat[] = []
  host = 0
  match: Match | null = null
  notice = ''
  emptyAt: number | null
  active: number
  private records = new Map<string, { value: number; text: string }>()
  private dirty = false
  private progressAt = 0
  private cottage:number[]=[]
  private present:number[]=[]
  private crops:number[]=[]
  furnish(seat:number,v:number[]){
    if(this.phase!=='lobby'||!this.online.some(x=>x.seat===seat)||!Array.isArray(v)||!v.every(Number.isInteger))return
    const valid=(k:number)=>k>=0&&k<decor.length
    if(v.length===6&&seat===this.host&&v.every(valid))this.cottage=v.slice()
    else if(v.length===2&&v[0]===6&&valid(v[1]))this.present=[seat,v[1],(this.present[2]??0)+1]
    else if(v.length===2&&v[0]>=0&&v[0]<6&&valid(v[1])){
      if(!this.cottage.length)this.cottage=[0,1,2,2,1,0]
      this.cottage[v[0]]=v[1]
    }else return
    this.changed()
  }
  private lastFair: Fair | null = null

  constructor(readonly code: string, private wire: Wire, now: number) { this.emptyAt = now; this.active = now }

  view(): RoomView {
    return {
      cottage:this.cottage.slice(),present:this.present.slice(),code: this.code, phase: this.phase, config: this.config, host: this.host, notice: this.notice,
      seats: this.seats.map((s) => ({ seat: s.seat, name: s.name, badge: s.badge, online: s.offAt === null, ready: s.ready, next: s.next, loaded: s.loaded, left: s.left, look: s.look })),
    }
  }
  matchView(seat: number): MatchView | null {
    const m = this.match
    if (!m) return null
    const p = m.players.get(seat)
    const t = m.shared ?? p?.table
    if (!t) return null
    return {
      ...(m.pair?{pair:pairView(m.pair,[...m.players.keys()].indexOf(seat))}:{}),
      id: m.id, mode: m.config.mode, size: m.config.size, level: t.level, round: p?.round ?? 0, start: m.start, end: m.end,
      rev: t.rev, board: t.board, owners: t.owners, progress: this.progress(), result: m.result,
      shop: m.fair && p?.shop ? { fair: p.shop.plan ? {...m.fair,list:p.shop.plan} : m.fair, ...p.shop } : null,
    }
  }
  private changed() { this.wire.all('room', this.view()) }
  private get here() { return this.seats.filter((s) => !s.left) }
  private get online() { return this.seats.filter((s) => !s.left && s.offAt === null) }

  join(name: unknown, badge: unknown, now: number, look?: unknown): Seat | string {
    if (this.phase !== 'lobby' && this.phase !== 'result') return 'Phòng đang chơi dở. Bé đợi hết ván rồi vào nhé.'
    if (this.phase === 'result') this.purge()
    const free = Array.from({ length: SEATS }, (_, i) => i).find((i) => !this.seats.some((s) => s.seat === i))
    if (free === undefined) return 'Phòng đã đủ 4 bé rồi.'
    const s: Seat = { seat: free, name: cleanName(name), badge: cleanBadge(badge), key: randomBytes(24).toString('base64url'), since: now, offAt: null, left: false, ready: false, loaded: false, look: cleanLook(look) }
    this.seats.push(s)
    this.seats.sort((a, b) => a.seat - b.seat)
    this.emptyAt = null; this.active = now
    this.pickHost()
    this.changed()
    return s
  }
  /** Đổi dáng nhân vật; chỉ là hình thức nên lúc nào cũng được. */
  dress(seat: number, look: unknown) { const s = this.here.find((x) => x.seat === seat), next = cleanLook(look); if (s && s.look !== next) { s.look = next; this.changed() } }
  resume(key: unknown, now: number): Seat | null {
    if (typeof key !== 'string') return null
    const given = Buffer.from(key)
    const s = this.here.find((x) => { const k = Buffer.from(x.key); return k.length === given.length && timingSafeEqual(k, given) })
    if (!s) return null
    if (s.offAt !== null) s.since = now
    s.offAt = null; this.emptyAt = null; this.active = now
    this.changed()
    this.advance(now)
    return s
  }
  offline(seat: number, now: number) {
    const s = this.here.find((x) => x.seat === seat)
    if (!s || s.offAt !== null) return
    s.offAt = now
    if (this.phase === 'lobby' || this.phase === 'result') { s.ready = false; s.next = false }
    if (!this.online.length) this.emptyAt = now
    this.changed()
  }
  leave(seat: number, now: number) {
    const s = this.here.find((x) => x.seat === seat)
    if (!s) return
    s.left = true; s.key = ''; s.offAt ??= now; s.ready = false
    if (this.phase === 'lobby') this.purge()
    else if (this.phase === 'loading' && this.here.length < 2) this.toLobby('Chưa đủ hai bé để bắt đầu.')
    if (!this.online.length) this.emptyAt ??= now
    this.pickHost()
    if (this.phase === 'countdown' || this.phase === 'playing') { if (!this.here.length) this.toLobby(''); else this.maybeEnd(now) }
    this.changed()
    this.advance(now)
  }
  private purge() { this.seats = this.seats.filter((s) => !s.left) }
  /** Chủ phòng giữ nguyên trong 30 giây mất mạng; sau đó trao cho người kết nối lâu nhất. */
  private pickHost() {
    if (this.here.some((s) => s.seat === this.host)) return
    const pool = this.online.length ? this.online : this.here
    const next = [...pool].sort((a, b) => a.since - b.since || a.seat - b.seat)[0]
    if (next) this.host = next.seat
  }

  setConfig(seat: number, raw: unknown) {
    if (seat !== this.host || this.phase !== 'lobby') return
    const c = (raw ?? {}) as Partial<Config>
    if (typeof c.mode !== 'string' || !Object.hasOwn(MODES, c.mode) || !Number.isInteger(c.size) || !SIZES[c.size! - 1]) return
    const level = c.level!
    if (level !== 0 && !levelsOf(c.mode, c.size!).includes(level)) return
    const rule = c.mode === 'market' && (strategic(c.rule) || c.rule === 'math' || c.rule === 'rush' || c.rule === 'order') ? c.rule : undefined
    this.config = { mode: c.mode, size: c.size!, level, ...(rule ? { rule } : {}) }
    for (const s of this.seats) s.ready = false
    this.notice = ''
    this.changed()
  }
  nextLevel(seat: number, id: string, on: boolean, now: number) {
    const m = this.match, player = this.online.find(p => p.seat === seat)
    if (!player || this.phase !== 'result' || !m?.result || m.id !== id || typeof on !== 'boolean') return
    const level = following(m.result, m.config.size)
    if (!level) return
    player.ready = false
    player.next = on
    this.active = now
    if (this.online.length >= 2 && this.here.every(p => p.next && p.offAt === null)) {
      this.config = { ...m.config, level }
      this.begin(now)
    } else this.changed()
  }
  ready(seat: number, on: unknown, now: number) {
    const s = this.here.find((x) => x.seat === seat)
    if (!s || (this.phase !== 'lobby' && this.phase !== 'result')) return
    s.next = false; s.ready = on === true; this.active = now; this.notice = ''
    this.changed()
    this.advance(now)
  }
  /** Bắt đầu tải khi mọi người đã sẵn sàng, rồi đếm ngược khi mọi máy đã tải xong. */
  private advance(now: number) {
    if ((this.phase === 'lobby' || this.phase === 'result') && this.online.length >= 2 && this.here.every((s) => s.ready && s.offAt === null)) this.begin(now)
    else if (this.phase === 'loading' && this.match && this.online.length >= 2 && this.here.every((s) => s.loaded && s.offAt === null)) {
      const m = this.match
      m.start = now + COUNTDOWN
      m.end = m.pair ? (m.config.mode==='cup'?45000*m.pair.series.length:120000) : isShop(m.config.mode) ? 90000 : { race: RACE_LIMIT, market: MARKET_LIMIT, blitz: BLITZ_LIMIT, coop: null, free: null }[m.config.mode]
      if (m.fair && m.config.rule === 'rush') m.end = Math.min(180, 70 + 5 * m.fair.list.reduce((n, l) => n + l.qty, 0)) * 1000
      if (m.end !== null) m.end += m.start
      this.phase = 'countdown'
      this.sendMatch(); this.changed()
    }
  }
  private begin(now: number) {
    this.purge()
    const { mode, size, level } = this.config
    if(isDuo(mode)&&this.seats.length!==2){this.toLobby('Trò này cần đúng hai bé.');return}
    if(this.config.rule==='team' && this.seats.length===3){this.toLobby('Đấu đội cần 4 bé hoặc 2 bé đấu đơn.');return}
    const pool = levelsOf(mode, size)
    // Bốc thăm chỉ lấy màn thường; màn nâng cao thì chủ phòng phải tự chọn.
    const plain = pool.filter((n) => n <= PAST), first = mode === 'free' ? 0 : level || plain[randomInt(plain.length)]
    const levels = [first]
    if (mode === 'blitz') {
      const rest = (first > PAST ? pool.filter((n) => n > PAST) : plain).filter((n) => n !== first)
      while (rest.length) levels.push(rest.splice(randomInt(rest.length), 1)[0])
    }
    const race = isRace(mode), market = mode === 'market'
    // Một sơ đồ duy nhất cho mọi máy, khác ván trước.
    const fair = market ? (this.lastFair = makeFair(first, randomInt(2 ** 31), this.lastFair)) : null
    if(fair && challenge(this.config.rule))prepare(fair,this.config.rule)
    if(fair && this.config.rule==='plan'){
      fair.budget=allowance(fair)
      fair.list=[]
    }
    const shared = race ? null : newTable(first, size)
    const table = () => (isShop(mode) ? {level:first,board:[],owners:[],rev:0} : market ? { level: 0, board: [], owners: [], rev: 0 } : newTable(first, size))
    this.match = {
      pair:isDuo(mode)?startPair(mode,first,randomInt(1000000)):undefined,
      id: randomBytes(6).toString('hex'), config: { ...this.config }, level: first, levels, start: null, end: null, shared, fair, result: null, loadBy: now + LOAD_LIMIT,
      players: new Map(this.seats.map((s) => [s.seat, { table: shared ?? table(), round: 0, bank: 0, tick: null, seen: new Map(), shop: market ? { cart: {}, trip: standAt('cua', now), rev: 0, paid: false } : null }])),
    }
    if(mode==='farm'&&this.crops.length)this.match.pair!.boards[0]=this.crops.slice()
    const rule=this.config.rule
    if(fair && challenge(rule)){
      let index=0
      for(const p of this.match.players.values()){
        const mission:Mission={rule,stored:{},prices:{},lights:{},mistakes:0}
        if(rule==='team')mission.team=index%2
        if(rule==='secret')mission.secret=fair.list[(fair.seed+index)%fair.list.length].sku
        p.shop!.mission=mission
        index++
      }
    }
    for (const s of this.seats) { s.next = false; s.ready = false; s.loaded = false }
    this.phase = 'loading'; this.notice = ''; this.active = now
    this.sendMatch(); this.changed()
  }
  private sendMatch() { for (const s of this.online) { const v = this.matchView(s.seat); if (v) this.wire.to(s.seat, 'match', v) } }
  loaded(seat: number, id: unknown, now: number) {
    const s = this.here.find((x) => x.seat === seat)
    if (!s || this.phase !== 'loading' || id !== this.match?.id || s.loaded) return
    s.loaded = true
    this.changed()
    this.advance(now)
  }
  private toLobby(notice: string) {
    this.phase = 'lobby'; this.match = null; this.notice = notice
    this.purge()
    for (const s of this.seats) { s.next = false; s.ready = false; s.loaded = false }
    this.pickHost()
    this.changed()
  }
  stopRound(seat: number, id: string) {
    if (seat === this.host && this.match && this.match.id === id && !this.match.result)
      this.toLobby('Chủ phòng đã dừng ván. Cả nhóm vẫn ở đây, bé chọn màn mới nhé.')
  }
  backToLobby(seat: number) { if (seat === this.host && this.phase === 'result') this.toLobby('') }

  private progress(): Progress[] {
    const m = this.match
    if (!m) return []
    return [...m.players].map(([seat, p]) => ({
      seat, round: p.round, bank: p.bank, finished: p.tick === null ? null : p.tick * TICK,
      count: isShop(m.config.mode) ? p.bank : m.fair ? matched(p.shop!.plan ?? m.fair.list, p.shop!.cart) : m.shared ? m.shared.owners.filter((o) => o === seat).length : placed(p.table),
      total: isShop(m.config.mode) ? Math.max(1,...[...m.players.values()].map(x=>x.bank)) : m.fair && m.config.rule==='meal' ? mealZones(m.fair).length : m.fair && m.config.rule==='plan' ? m.fair.zones.length : m.fair ? m.fair.list.reduce((n, l) => n + l.qty, 0) : p.table.board.length, ...(p.shop ? { trip: p.shop.trip } : {}),
    }))
  }
  /** Điểm thật, chỉ tính khi chốt ván hoặc bấm Kiểm tra. */
  private score(p: Player) { return p.bank + Math.max(0, grade(p.table.level, p.table.board).right - gifts(p.table.level)) }
  op(seat: number, raw: unknown, now: number): OpAck {
    const o = (raw ?? {}) as Partial<Op>
    const m = this.match, p = m?.players.get(seat)
    const t = m && p ? (m.shared ?? p.table) : null
    const fail = (reason: OpAck['reason'], by?: number): OpAck => ({ ok: false, reason, by, rev: t?.rev ?? 0 })
    if (!m || !p || !t || !this.here.some((s) => s.seat === seat)) return fail('old')
    if (typeof o.id !== 'string' || !o.id || o.id.length > 40 || !o.act) return fail('bad')
    if (o.match !== m.id) return fail('old')
    // Gửi lặp nhận lại đúng kết quả cũ, kể cả khi ván đã sang kệ khác hoặc vừa kết thúc.
    const before = p.seen.get(o.id)
    if (before) return before
    if (m.start === null || now < m.start) return fail('early')
    if (m.result || this.phase === 'result' || (m.end !== null && now >= m.end)) return fail('late')
    if (o.round !== p.round) return fail('old')
    if (p.tick !== null) return fail('late')
    if (this.phase === 'countdown') { this.phase = 'playing'; this.changed() }
    let ack: OpAck
    if(m.pair){
      const d=m.pair
      const oldLines=d.lines.length
      if(o.act.kind!=='serve'||!playPair(d,[...m.players.keys()].indexOf(seat),o.act.answer,now-m.start))return fail('bad')
      if(m.config.mode==='farm')this.crops=d.boards[0].slice()
      if(d.series.length===1) [...m.players.values()].forEach((q,i)=>q.bank=d.scores[i])
      this.active=now
      ack={ok:true,rev:0}
      if(m.config.mode==='draw'&&d.lines.length===oldLines+1&&d.turn===[...m.players.keys()].indexOf(seat)&&d.lines.length){
        for(const [idx,id] of [...m.players.keys()].entries())this.wire.to(id,'ink',{id:m.id,step:d.step,stroke:d.lines[d.lines.length-1],rev:d.local[idx],index:d.lines.length-1})
      }else this.sendMatch()
    }else if (isShop(m.config.mode) && !isDuo(m.config.mode)) {
      if (o.act.kind !== 'serve' || !validOrder(m.config.mode,m.id,m.level,p.round,o.act.answer)) return fail('bad')
      if (now - (p.servedAt ?? m.start) < 450) return fail('busy')
      p.servedAt = now
      p.round++
      p.bank += 1
      this.active = now
      this.dirty = true
      ack = {ok:true, rev:0}
      this.wire.to(seat, 'match', this.matchView(seat)!)
    } else if (m.fair) ack = this.shopping(m, m.fair, p, seat, o as Op, now)
    else if (o.act.kind === 'check') ack = this.check(m, p, t, seat, now)
    else {
      const v = judge(t, o.act as Action, seat)
      if (!v.ok) ack = fail(v.reason, v.by)
      else {
        const next = apply(t, v.changes, t.rev + 1)
        if (m.shared) { m.shared = next; for (const q of m.players.values()) q.table = next }
        p.table = next
        ack = { ok: true, rev: next.rev }
        const patch = { match: m.id, round: p.round, rev: next.rev, changes: v.changes, by: seat, op: o.id }
        if (m.shared) this.wire.all('patch', patch); else this.wire.to(seat, 'patch', patch)
        this.dirty = true; this.active = now
      }
    }
    p.seen.set(o.id, ack)
    if (p.seen.size > 400) p.seen.delete(p.seen.keys().next().value!)
    this.maybeEnd(now)
    return ack
  }
  private check(m: Match, p: Player, t: Table, seat: number, now: number): OpAck {
    if (!t.level) return { ok: false, reason: 'bad', rev: t.rev }
    const g: Grade = grade(t.level, t.board)
    if (m.shared) this.wire.all('graded', { match: m.id, by: seat, grade: g })
    if (g.ok) {
      if (m.config.mode === 'blitz') {
        p.bank += g.total - gifts(p.table.level); p.round++
        p.table = newTable(m.levels[p.round % m.levels.length], m.config.size)
        this.wire.to(seat, 'round', { match: m.id, round: p.round, level: p.table.level })
        this.dirty = true
      } else {
        const tick = Math.floor((now - m.start!) / TICK)
        if (m.shared) for (const q of m.players.values()) q.tick = tick
        else {
          if (![...m.players.values()].some((q) => q.tick !== null)) m.end = Math.min(m.end!, now + RACE_TAIL)
          p.tick = tick
          this.sendProgress(now)
        }
      }
    }
    return { ok: true, rev: t.rev, grade: g }
  }
  steer(seat:number, v:{match:string; x:number; z:number}, now:number) {
    const m=this.match, s=m?.players.get(seat)?.shop
    if (!v || !m?.fair || m.id!==v.match || !s || s.paid || m.result || this.phase!=='playing' ||
        m.start===null || now<m.start || (m.end!==null && now>=m.end) ||
        !this.online.some(p=>p.seat===seat) || !Number.isFinite(v.x) || !Number.isFinite(v.z) ||
        Math.abs(v.x)>2 || Math.abs(v.z)>2) return
    if ((m.config.rule==='plan'||s.mission?.rule==='meal')&&!s.plan) return
    if (s.mission?.rule==='memory' && now-m.start<15000) return
    const prev=s.trip
    if (!prev.manual && !v.x && !v.z) return
    s.trip=steerTrip(prev,m.fair.zones,v.x,v.z,now)
    // Replace only the unused part of the previous segment.
    s.distance=Math.max(0,(s.distance??0)-Math.max(0,prev.end-now)*SPEED/1000)+(s.trip.end-now)*SPEED/1000
    this.active=now
    this.wire.all('walk',{match:m.id,seat,trip:s.trip,distance:s.distance})
  }
  /** Đi chợ. Kiểm tra giỏ và ghi người thắng trong cùng một lượt xử lý nên không thể có hai người thắng. */
  private shopping(m: Match, fair: Fair, p: Player, seat: number, o: Op, now: number): OpAck {
    const s = p.shop!, a = o.act as ShopAction
    const fail = (reason: OpAck['reason'], issues?: string[]): OpAck => ({ ok: false, reason, rev: s.rev, ...(issues ? { issues } : {}) })
    const here = s.trip.end <= now ? s.trip.to : null
    this.active = now
    const v=s.mission,elapsed=now-m.start!
    const planning=m.config.rule==='plan'||v?.rule==='meal', scored=strategic(m.config.rule)
    const members=v?.team===undefined?[[seat,p] as const]:[...m.players].filter(([,q])=>q.shop?.mission?.team===v.team)
    const sync=()=>{
      if(!v)return
      for(const [i,q] of members){
        const other=q.shop!
        other.cart=s.cart;other.rev=s.rev;other.mission=v;other.returns=s.returns
        this.wire.to(i,'match',this.matchView(i)!)
      }
    }
    if(v?.rule==='memory' && elapsed<15000)return fail('early')
    if(a.kind==='stash'){
      if(v?.rule!=='limited'||here!=='quay')return fail('away')
      if(Object.keys(s.cart).some(k=>s.cart[k]>(fair.list.find(l=>l.sku===k)?.qty??0)))return fail('order')
      if(unitsOf(s.cart)<=unitsOf(v.stored))return fail('bag')
      v.stored={...s.cart};s.rev++;sync()
      return {ok:true,rev:s.rev}
    }
    if(a.kind==='plan'){
      if(!planning||s.plan)return fail('bad')
      const list=planList(v?.rule==='meal'?{...fair,zones:mealZones(fair)}:fair,a.skus)
      if(!list)return fail('budget')
      s.plan=list
      this.wire.to(seat,'match',this.matchView(seat)!)
      return {ok:true,rev:s.rev}
    }
    if(planning && !s.plan)return fail('bad')
    if(s.plan)fair={...fair,list:s.plan}
    if (a.kind === 'go') {
      if (!isPlace(a.to, fair.zones)) return fail('bad')
      if (!here && s.trip.to!==a.to) return fail('pace')
      if (s.trip.to !== a.to) { s.trip = travel(s.trip, a.to, now)
        s.distance=(s.distance??0)+(s.trip.end-now)*SPEED/1000
        this.wire.all('walk', { match: m.id, seat, trip: s.trip }) }
      return { ok: true, rev: s.rev, trip: s.trip }
    }
    if (a.kind === 'take') {
      const x = typeof a.sku === 'string' ? PRODUCT.get(a.sku) : undefined
      if (!x || !fair.shelves[x.zone]?.includes(x.id)) return fail('bad')
      if (here !== x.zone) return fail('away')
      if(v?.rule==='weigh' && mass(x.id)>0 && a.grams!==mass(x.id))return fail('scale')
      if(v?.rule==='limited' && unitsOf(s.cart)-unitsOf(v.stored)>=3)return fail('bag')
      if(v?.rule==='team' && (s.cart[x.id]??0)>=(fair.list.find(l=>l.sku===x.id)?.qty??0))return fail('order')
      if ((planning || m.config.rule === 'rush') && priceOf(s.cart) + x.price > fair.budget) return fail('budget')
      if (m.config.rule === 'order' && fair.list.find(l => (s.cart[l.sku] ?? 0) < l.qty)?.sku !== x.id) return fail('order')
      if (unitsOf(s.cart) >= CART_MAX) return fail('full')
      if(now-(p.lastPick??-Infinity)<PICK_MS)return fail('pace')
      if(v){
        const price=quote(fair,v.rule,x.id,unitsOf(s.cart),elapsed)
        if(v.rule==='flux'&&spent(v)+price>fair.budget)return fail('budget')
        if(v.rule==='fresh'){
          if(x.id===coldItem(fair))v.chilledAt??=elapsed
          else if(v.chilledAt!==undefined)v.mistakes+=2
        }
        v.first??=x.id
        ;(v.prices[x.id]??=[]).push(price)
        ;(v.lights[x.id]??=[]).push(v.rule==='night'&&eventZone(fair,v.rule,elapsed).zone===here)
      }
      p.lastPick=now
      s.cart = { ...s.cart, [x.id]: (s.cart[x.id] ?? 0) + 1 }; s.rev++; this.dirty = true; sync()
      return { ok: true, rev: s.rev }
    }
    if (a.kind === 'drop') {
      if (typeof a.sku !== 'string' || !Object.hasOwn(s.cart, a.sku)) return fail('moved')
      if (m.config.rule === 'order' && [...fair.list].reverse().find(l => s.cart[l.sku])?.sku !== a.sku) return fail('order')
      if(v && s.cart[a.sku]<=(v.stored[a.sku]??0))return fail('locked')
      v?.prices[a.sku]?.pop();v?.lights[a.sku]?.pop()
      s.returns=(s.returns??0)+1
      const { [a.sku]: q, ...rest } = s.cart
      s.cart = q > 1 ? { ...rest, [a.sku]: q - 1 } : rest; s.rev++; this.dirty = true; sync()
      return { ok: true, rev: s.rev }
    }
    if (a.kind !== 'pay') return fail('bad')
    if (here !== 'quay') return fail('away')
    if (o.rev !== s.rev) return fail('stale')
    if(now-(p.lastPay??-Infinity)<500)return fail('pace')
    const bill = audit(fair, s.cart)
    if (!bill.ok && !((planning || v?.rule==='flux') && !bill.issues.length && bill.diff>=0)) {
      p.lastPay=now
      if(v?.rule==='memory'||v?.rule==='mochi'){
        v.mistakes++;sync()
        return fail('bill',['Chưa đúng rồi, bé kiểm tra lại giỏ nhé. Trừ 5 điểm.'])
      }
      return fail('bill', bill.issues)
    }
    if (m.config.rule === 'math' && a.answer !== receiptQuiz(fair).answer)
      return fail('bill', ['Bé tính lại các dòng bí mật nhé!'])
    if(v?.rule==='recipe' && (!Array.isArray(a.steps)||a.steps.length!==3||a.steps.some((x,i)=>x!==i))){
      p.lastPay=now;return fail('bill',['Bé xếp lại thứ tự chế biến nhé!'])
    }
    if(v?.rule==='voucher'){
      if(typeof a.voucher!=='number'||!Number.isInteger(a.voucher)||!coupons(v)[a.voucher]?.value)return fail('bill',['Mã này chưa đủ điều kiện.'])
      v.voucher=a.voucher
    }
    if(v?.rule==='fresh'&&v.chilledAt!==undefined&&elapsed-v.chilledAt<=35000)v.coldBonus=40
    s.paid = true
    p.tick = Math.floor((now - m.start!) / TICK)
    if(scored){
      const distance=members.reduce((n,[,q])=>n+(q.shop!.distance??0),0)
      const points=Math.max(1,tripScore(fair,planning,distance,s.returns??0)+(v?reward(fair,v):0))
      if(v)v.points=points
      for(const [,q] of members){
        q.bank=points;q.tick=p.tick;q.shop!.paid=true
      }
      this.dirty=true
      if(v)sync()
      else this.wire.to(seat,'match',this.matchView(seat)!)
    }else this.end(now)
    return { ok: true, rev: s.rev }
  }
  private maybeEnd(now: number) {
    const m = this.match
    if (!m || m.result || m.start === null) return
    const playing = this.here.map((s) => m.players.get(s.seat)).filter((p) => p !== undefined)
    const timeUp = m.end !== null && now >= m.end
    const d=m.pair
    if(d && d.series.length>1 && now-m.start >= (d.stage+1)*45000){
      do {advancePair(d)} while(d.history.length<d.series.length && now-m.start >= (d.stage+1)*45000)
      ;[...m.players.values()].forEach((p,i)=>p.bank=d.stars[i])
      this.sendMatch()
    }
    if (d?.finish || timeUp || (strategic(m.config.rule) && playing.every(p=>p.tick!==null)) || (m.config.mode !== 'free' && m.config.mode !== 'market' && playing.every((p) => p.tick !== null))) this.end(now)
  }
  finish(seat: number, now: number) {
    const m = this.match
    if (seat !== this.host || !m?.shared || m.start === null || now < m.start || m.result) return
    this.end(now)
  }
  private end(now: number) {
    const m = this.match!
    const { mode, size } = m.config
    const race = isRace(mode)
    const time = Math.min(now, m.end ?? now) - m.start!
    const won = isShop(mode) ? [...m.players].some(([seat,p])=>p.bank>0 && this.here.some(s=>s.seat===seat)) : mode === 'market' ? [...m.players.values()].some((p) => p.shop!.paid) : race || mode === 'free' || grade(m.level, m.shared!.board).ok
    const scored=strategic(m.config.rule)
    const list: Rank[] = this.progress().map((p) => {
      const s = this.seats.find((x) => x.seat === p.seat)
      return { seat: p.seat, name: s?.name ?? 'Bé cũ', badge: s?.badge ?? 'tho', rank: null, count: scored ? p.bank : mode === 'race' || mode === 'blitz' ? this.score(m.players.get(p.seat)!) : p.count, time: mode === 'race' || mode === 'market' ? p.finished : null, left: !s || s.left }
    })
    // Bạn đã về đích rồi mới rời phòng vẫn giữ thứ hạng.
    const out = (r: Rank) => Number(r.left && r.time === null)
    const time0 = (r: Rank) => r.time ?? Number.MAX_SAFE_INTEGER
    list.sort((a, b) => out(a) - out(b) || time0(a) - time0(b) || b.count - a.count)
    // Đi chợ chỉ có một người thắng; những bạn khác không xếp hạng.
    if(scored){
      list.sort((a,b)=>b.count-a.count)
      list.forEach((r,i)=>{if(r.time!==null)r.rank=i && list[i-1].count===r.count ? list[i-1].rank : i+1})
    }else if (mode === 'market') { if (won) list[0].rank = 1 } else if (race && won) list.forEach((r, i) => {
      if (out(r)) return
      const prev = list[i - 1]
      r.rank = prev && prev.time === r.time && prev.count === r.count ? prev.rank : i + 1
    })
    m.result = { mode, level: m.level, won, time, ranks: list, record: null }
    if (won && mode !== 'free' && !scored) {
      // Kỷ lục chỉ sống trong phòng này, không ghi vào bản lưu cá nhân.
      const top = list[0]
      const value = isShop(mode) || mode === 'blitz' ? -top.count : mode === 'race' || mode === 'market' ? top.time : time
      const names = race ? list.filter((r) => r.rank === 1).map((r) => r.name).join(', ') : 'Cả nhóm'
      const key = mode === 'blitz' ? `blitz:${size}` : `${mode}:${m.level}:${m.config.rule ?? "classic"}`
      const old = this.records.get(key)
      if (value !== null && value !== 0 && !out(top)) {
        const fresh = !old || value < old.value
        if (fresh) this.records.set(key, { value, text: `${isShop(mode) || mode === 'blitz' ? `${top.count} điểm` : clockText(value)} · ${names}` })
        m.result.record = { text: this.records.get(key)!.text, fresh }
      } else if (old) m.result.record = { text: old.text, fresh: false }
    }
    this.phase = 'result'; this.active = now
    for (const s of this.seats) { s.next = false; s.ready = false; s.loaded = false }
    this.dirty = false
    this.sendMatch(); this.changed()
  }
  private sendProgress(now: number) {
    if (!this.match) return
    this.dirty = false; this.progressAt = now
    this.wire.all('progress', { match: this.match.id, end: this.match.end, list: this.progress() })
  }

  /** Gọi mỗi 50 ms. Trả về false khi phòng nên bị dọn. */
  tick(now: number): boolean {
    if (this.phase === 'countdown' && now >= this.match!.start!) { this.phase = 'playing'; this.changed() }
    this.maybeEnd(now)
    if (this.dirty && now - this.progressAt >= 100) this.sendProgress(now)
    for (const s of this.here) if (s.offAt !== null && now - s.offAt >= HOLD) {
      this.leave(s.seat, now)
    }
    if (this.phase === 'loading' && now >= this.match!.loadBy) {
      const slow = this.here.filter((s) => !s.loaded || s.offAt !== null).map((s) => s.name).join(', ')
      this.toLobby(`Máy của ${slow} chưa tải xong. Mọi người bấm Sẵn sàng lại nhé.`)
    }
    if (now - this.active >= IDLE_LIMIT) { this.wire.all('gone', 'Phòng đã nghỉ quá lâu nên được dọn rồi.'); return false }
    return this.emptyAt === null || now - this.emptyAt < EMPTY_LIMIT
  }
}
