import { describe, expect, it } from 'vitest'
import { Room } from '../server/room'
import { coldItem, type Challenge, challenges, mass, prepare, mealZones, quote, eventZone, reward, spent, saving, PICK_MS, audit, CART_MAX, faultOf, makeFair, MARKET_LEVELS, MARKET_LIMIT, PRODUCT, route, SPEED, standAt, tierOf, travel, walkAt, type Cart, type Fair } from '../shared/market'
import type { ShopAction } from '../shared/protocol'

const LIST = [{ sku: 'suadau-1', qty: 2 }, { sku: 'banhtho-0', qty: 1 }, { sku: 'tao-1', qty: 1 }]
describe('luật tiền', () => {
  it.each([
    ['đúng cả bốn món', { 'suadau-1': 2, 'banhtho-0': 1, 'tao-1': 1 }, 70000, 0, true, /^$/],
    ['một hộp 180 ml', { 'suadau-1': 1, 'suadau-0': 1, 'banhtho-0': 1, 'tao-1': 1 }, 67000, 3000, false, /sai dung tích, cần 250 ml mà giỏ có 180 ml/],
    ['một hộp 500 ml', { 'suadau-1': 1, 'suadau-2': 1, 'banhtho-0': 1, 'tao-1': 1 }, 78000, -8000, false, /sai dung tích, cần 250 ml mà giỏ có 500 ml/],
    ['bánh gấu cùng giá', { 'suadau-1': 2, 'banhgau-0': 1, 'tao-1': 1 }, 70000, 0, false, /Thiếu 1 × Bánh thỏ.*Bánh gấu.*không có trong danh sách/],
    ['thiếu một hộp', { 'suadau-1': 1, 'banhtho-0': 1, 'tao-1': 1 }, 58000, 12000, false, /^Thiếu 1 × Sữa dâu 250 ml$/],
    ['dư một túi táo', { 'suadau-1': 2, 'banhtho-0': 1, 'tao-1': 2 }, 98000, -28000, false, /^Dư 1 × Táo đỏ túi 1 kg$/],
  ] as [string, Cart, number, number, boolean, RegExp][])('%s', (_, cart, total, diff, ok, why) => {
    const b = audit({ list: LIST, budget: 70000 }, cart)
    expect(b).toMatchObject({ total, diff, ok }); expect(b.issues.join('; ')).toMatch(why)
  })
})
describe('sơ đồ chợ', () => {
  it('100 seed mỗi màn: đủ hàng, tới được, có cặp thay thế, ván sau đổi chỗ', () => {
    for (let level = 1; level <= MARKET_LEVELS; level++) {
      let prev: Fair | null = null
      for (let seed = 0; seed < 100; seed++) { const f = makeFair(level, seed * 7717, prev); const why = faultOf(f, prev); if (why) throw new Error(`màn ${level} seed ${seed}: ${why}`); prev = f }
    }
    expect([1, 11, 21].map((l) => { const f = makeFair(l, 5); return [f.zones.length, Object.values(f.shelves).flat().length, f.list.length] })).toEqual([[3, 12, 4], [4, 24, 6], [6, 36, 8]])
  })
  it('cùng seed cho cùng sơ đồ', () => { expect(makeFair(30, 99)).toEqual(makeFair(30, 99)) })
  it('đường đi liên tục, đổi đích giữa đường không nhảy chỗ và không nhanh hơn', () => {
    const from = standAt('cua', 0)
    for (const mid of [100, 700, 1500, 2600]) for (const to of ['quay', 'sua', 'do-dung', 'rau-cu'] as const) {
      const a = travel(from, 'do-dung', 0), at = walkAt(a, mid).at, b = travel(a, to, mid), c = travel(b, 'quay', mid + 40)
      expect(b.points[0]).toEqual(at)
      const direct = Math.hypot(b.points.at(-1)![0] - at[0], b.points.at(-1)![1] - at[1])
      expect(b.end - b.start).toBeGreaterThanOrEqual((direct / SPEED) * 1000 - 1e-6)
      expect(Math.hypot(...[0, 1].map((k) => c.points[0][k] - at[k]) as [number, number])).toBeLessThanOrEqual(SPEED * 0.04 + 1e-6)
      expect(c.points.at(-1)).toEqual([0, 5])
    }
    expect(route('trai-cay', 'nuoc')).toEqual(['trai-cay', 'a1', 'a2', 'nuoc'])
  })
})

function shop(n: number, level = 25, rule?: 'green'|'plan'|Challenge) {
  const g = { t: 1000, sent: [] as { to: number | 'all'; ev: string; args: any[] }[] }
  const room = new Room('123456', { to: (to, ev, ...args) => { g.sent.push({ to, ev, args }) }, all: (ev, ...args) => { g.sent.push({ to: 'all', ev, args }) } }, 0)
  const keys = Array.from({ length: n }, (_, i) => (room.join(`B${i}`, 'tho', i) as { key: string }).key)
  room.setConfig(0, { mode: 'market', size: 1, level, rule })
  const start = () => { for (let i = 0; i < n; i++) room.ready(i, true, g.t); for (let i = 0; i < n; i++) room.loaded(i, room.match!.id, g.t); g.t = room.match!.start!; room.tick(g.t) }
  start()
  let k = 0
  const cart = (s: number) => room.match!.players.get(s)!.shop!
  const act = (s: number, a: ShopAction, id = `o${k++}`, rev = cart(s).rev) => room.op(s, { match: room.match!.id, round: 0, id, rev, act: a }, g.t)
  const walk = (s: number, to: any) => { const r = act(s, { kind: 'go', to }); g.t = Math.max(g.t, r.trip!.end); return r }
  /** Mua đúng danh sách rồi tới quầy, chưa trả tiền. */
  const buy = (s: number, skip = 0) => { const f = room.match!.fair!; f.list.slice(skip).forEach((l) => { walk(s, PRODUCT.get(l.sku)!.zone); for (let i = 0; i < l.qty; i++,g.t+=PICK_MS) expect(act(s, { kind: 'take', sku: l.sku }).ok).toBe(true) }); walk(s, 'quay') }
  return { room, g, act, walk, buy, cart, start, keys }
}
describe('một ván đi chợ', () => {
  it('chỉ lấy đồ khi đã tới khu, chỉ trả tiền tại quầy, trả đồ ở đâu cũng được', () => {
    const { room, g, act, walk } = shop(2)
    const f = room.match!.fair!, sku = f.list[0].sku, zone = PRODUCT.get(sku)!.zone
    expect(act(0, { kind: 'take', sku }).reason).toBe('away')
    const r = act(0, { kind: 'go', to: zone })
    g.t = r.trip!.end - 1; expect(act(0, { kind: 'take', sku }).reason).toBe('away')
    g.t++; expect(act(0, { kind: 'take', sku }).ok).toBe(true)
    expect(act(0, { kind: 'pay' }).reason).toBe('away')
    act(0, { kind: 'go', to: 'quay' }); expect(act(0, { kind: 'drop', sku }).ok).toBe(true)
    expect(act(0, { kind: 'drop', sku }).reason).toBe('moved')
    // Hai người cùng lấy một mặt hàng không ảnh hưởng nhau.
    walk(1, zone); for (let i = 0; i < CART_MAX; i++,g.t+=PICK_MS) expect(act(1, { kind: 'take', sku }).ok).toBe(true)
    expect(act(1, { kind: 'take', sku }).reason).toBe('full')
    walk(0, zone); expect(act(0, { kind: 'take', sku }).ok).toBe(true)
    for (const bad of [{ kind: 'go', to: 'cua' }, { kind: 'go', to: 'nha' }, { kind: 'take', sku: 'zzz' }, { kind: 'drop', sku: '__proto__' }]) expect(act(0, bad as ShopAction).ok).toBe(false)
  })
  it('giỏ sai tới quầy trước không giữ chỗ; hai hóa đơn đúng sát nhau chỉ một người thắng', () => {
    const { room, g, act, buy, cart } = shop(3)
    buy(2, 1)
    expect(act(2, { kind: 'pay' })).toMatchObject({ ok: false, reason: 'bill' })
    const kept = cart(2).cart
    buy(0); buy(1)
    expect(act(1, { kind: 'pay' }, 'tra')).toMatchObject({ ok: true })
    expect(act(0, { kind: 'pay' })).toMatchObject({ ok: false, reason: 'late' })
    // Nhấn đúp hoặc gửi lại sau mất mạng nhận lại đúng kết quả cũ.
    g.t += 500; expect(act(1, { kind: 'pay' }, 'tra')).toMatchObject({ ok: true })
    expect(cart(2).cart).toBe(kept)
    const r = room.match!.result!
    expect(r.won).toBe(true); expect(r.ranks.filter((x) => x.rank === 1).map((x) => x.seat)).toEqual([1]); expect(r.ranks[0].seat).toBe(1)
    expect(g.sent.filter((x) => x.ev === 'match' && x.to === 0 && x.args[0].result)).toHaveLength(1)
  })
  it('đổi giỏ sau khi bấm trả tiền thì hóa đơn cũ bị từ chối', () => {
    const { act, buy, cart, room } = shop(2)
    buy(0)
    const rev = cart(0).rev, sku = room.match!.fair!.list[0].sku
    act(0, { kind: 'drop', sku })
    expect(act(0, { kind: 'pay' }, 'x', rev).reason).toBe('stale')
  })
  it('hết 5 phút không ai mua đúng thì không có người thắng', () => {
    const { room, g } = shop(2)
    g.t = room.match!.start! + MARKET_LIMIT; room.tick(g.t)
    expect(room.match!.result).toMatchObject({ won: false }); expect(room.match!.result!.ranks.every((r) => r.rank === null)).toBe(true)
  })
  it('kết nối lại giữ sơ đồ, giỏ và hành trình; chơi lại 10 ván luôn đổi hàng; mọi máy cùng sơ đồ', () => {
    const { room, g, act, walk, start, keys } = shop(4)
    const sku = room.match!.fair!.list[0].sku
    walk(0, PRODUCT.get(sku)!.zone); act(0, { kind: 'take', sku }); act(0, { kind: 'go', to: 'quay' })
    const before = JSON.stringify(room.matchView(0)!.shop)
    room.offline(0, g.t); room.resume(keys[0], g.t + 200)
    expect(JSON.stringify(room.matchView(0)!.shop)).toBe(before)
    for (let i = 0; i < 10; i++) {
      const prev = room.match!.fair!
      g.t = room.match!.end!; room.tick(g.t); start()
      expect(faultOf(room.match!.fair!, prev)).toBe('')
      expect(new Set([0, 1, 2, 3].map((s) => JSON.stringify(room.matchView(s)!.shop!.fair))).size).toBe(1)
      expect(room.matchView(0)!.shop!.cart).toEqual({})
    }
    expect(tierOf(21).max).toBe(3)
  })
})

it('không thể đổi đích giữa đường hoặc lấy dồn nhiều món',()=>{
  const {room,g,act}=shop(2)
  const [a,b]=room.match!.fair!.zones,sku=room.match!.fair!.shelves[a]![0]
  const trip=act(0,{kind:'go',to:a}).trip!
  expect(act(0,{kind:'go',to:b}).reason).toBe('pace')
  g.t=trip.end
  expect(act(0,{kind:'take',sku}).ok).toBe(true)
  expect(act(0,{kind:'take',sku}).reason).toBe('pace')
  g.t+=PICK_MS
  expect(act(0,{kind:'take',sku}).ok).toBe(true)
})
it.each([1,11,21])('màn %i chọn đúng ngân sách, không lộ kế hoạch, đi ngắn hơn thắng dù về sau',level=>{
  const {room,g,act,walk}=shop(2,level,'plan')
  const f=room.match!.fair!
  const ranked=f.zones.map(z=>[...f.shelves[z]!].sort((a,b)=>PRODUCT.get(a)!.price-PRODUCT.get(b)!.price))
  const skus=ranked.map(r=>r[0])
  expect(act(0,{kind:'go',to:f.zones[0]}).ok).toBe(false)
  expect(act(0,{kind:'plan',skus:[]}).ok).toBe(false)
  expect(act(0,{kind:'plan',skus:ranked.map(r=>r[r.length-1])}).ok).toBe(false)
  for(const i of [0,1]){
    expect(act(i,{kind:'plan',skus}).ok).toBe(true)
    expect(act(i,{kind:'plan',skus}).ok).toBe(false)
    expect(room.matchView(i)?.shop?.fair.list.map(l=>l.sku)).toEqual(skus)
    if(!i){
      expect(room.matchView(1)?.shop?.fair.list).toEqual([])
      walk(0,f.zones[0]);walk(0,'quay')
    }
    for(const sku of skus){
      walk(i,PRODUCT.get(sku)!.zone)
      expect(act(i,{kind:'take',sku}).ok).toBe(true)
      g.t+=PICK_MS
    }
    walk(i,'quay')
    expect(act(i,{kind:'pay'}).ok).toBe(true)
    if(!i)expect(room.match!.result).toBeNull()
  }
  expect(room.match!.result?.ranks[0]).toMatchObject({seat:1,rank:1})
})
it('đường về ngắn nhất đồng hạng khi cùng lộ trình, dù khác thời điểm',()=>{
  const {room,buy,act}=shop(2,1,'green')
  for(const i of [0,1]){buy(i);expect(act(i,{kind:'pay'}).ok).toBe(true)}
  expect(room.match!.result?.ranks.map(x=>x.rank)).toEqual([1,1])
})

describe('phiên chợ đặc biệt',()=>{
  it.each(Object.keys(challenges) as Challenge[])('%s có hàng và đủ ví ở cả 30 màn',rule=>{
    for(let level=1;level<=30;level++){
      const f=makeFair(level,level*571)
      prepare(f,rule)
      if(rule==='meal'){
        expect(mealZones(f)).toHaveLength(4)
        expect(mealZones(f).reduce((n,z)=>n+Math.min(...f.shelves[z]!.map(k=>PRODUCT.get(k)!.price)),0)).toBeLessThanOrEqual(f.budget)
        continue
      }
      let n=0,total=0
      for(const l of f.list){
        expect(f.shelves[PRODUCT.get(l.sku)!.zone]).toContain(l.sku)
        if(rule==='weigh')expect(mass(l.sku)).toBeGreaterThan(0)
        for(let i=0;i<l.qty;i++)total+=quote(f,rule,l.sku,n++,0)
      }
      expect(total).toBeLessThanOrEqual(f.budget)
    }
  })
  it.each(Object.keys(challenges) as Challenge[])('%s mua, trả tiền và tính điểm trên máy chủ',rule=>{
    const {room,g,walk,act,cart}=shop(2,11,rule)
    const f=room.match!.fair!,v=cart(0).mission!
    if(rule==='memory'){
      expect(act(0,{kind:'go',to:f.zones[0]}).reason).toBe('early')
      g.t+=15000
    }
    if(rule==='meal'){
      const skus=mealZones(f).map(z=>[...f.shelves[z]!].sort((a,b)=>PRODUCT.get(a)!.price-PRODUCT.get(b)!.price)[0])
      expect(act(0,{kind:'plan',skus}).ok).toBe(true)
    }
    const list=room.matchView(0)!.shop!.fair.list.slice().sort((a,b)=>Number(b.sku===v.secret)-Number(a.sku===v.secret))
    let carry=0
    for(const {sku,qty} of list){
      for(let i=0;i<qty;i++){
        if(rule==='limited'&&carry===3){
          walk(0,'quay')
          expect(act(0,{kind:'stash'}).ok).toBe(true)
          expect(act(0,{kind:'drop',sku:list[0].sku}).reason).toBe('locked')
          carry=0
        }
        walk(0,PRODUCT.get(sku)!.zone)
        if(rule==='weigh')expect(act(0,{kind:'take',sku,grams:27}).reason).toBe('scale')
        expect(act(0,{kind:'take',sku,grams:mass(sku)}).ok).toBe(true)
        carry++;g.t+=PICK_MS
      }
    }
    walk(0,'quay')
    if(rule==='recipe'||rule==='voucher')expect(act(0,{kind:'pay'}).ok).toBe(false)
    g.t+=600
    expect(act(0,{kind:'pay',voucher:0,steps:[0,1,2]}).ok).toBe(true)
    expect(v.points).toBeGreaterThan(0)
    if(rule==='secret')expect(reward(f,v)).toBe(30)
    if(rule==='voucher')expect(saving(v)).toBeGreaterThan(0)
    room.tick(room.match!.end!+1)
    expect(room.match!.result?.ranks[0].seat).toBe(0)
  })
  it('đội dùng chung ví và giỏ, hai đội độc lập, hồi phục khi kết nối lại',()=>{
    const {room,g,act,walk,cart,keys}=shop(4,1,'team')
    const f=room.match!.fair!
    for(const [i,{sku}] of f.list.entries()){
      const seat=i%2*2
      walk(seat,PRODUCT.get(sku)!.zone)
      expect(act(seat,{kind:'take',sku}).ok).toBe(true)
      walk(2-seat,PRODUCT.get(sku)!.zone)
      expect(act(2-seat,{kind:'take',sku}).ok).toBe(false)
      g.t+=PICK_MS
    }
    expect(cart(1).cart).toEqual({})
    expect(spent(cart(0).mission!)).toBe(f.budget)
    room.offline(2,g.t);room.resume(keys[2],g.t+1)
    expect(room.matchView(2)!.shop!.cart).toEqual(cart(0).cart)
    walk(0,'quay');expect(act(0,{kind:'pay'}).ok).toBe(true)
    expect(cart(2).paid).toBe(true)
    room.tick(room.match!.end!+1)
    expect(room.match!.result!.ranks.filter(r=>r.rank===1).map(r=>r.seat).sort()).toEqual([0,2])
  })
  it('đèn lồng và giảm giá luân phiên, hoàn tiền đúng giá lúc lấy',()=>{
    for(const rule of ['sale','night'] as const){
      const {room,g,act,walk,cart}=shop(2,1,rule)
      const f=room.match!.fair!,v=cart(0).mission!,zone=eventZone(f,rule,0).zone
      const sku=f.list.find(l=>PRODUCT.get(l.sku)!.zone===zone)!.sku
      walk(0,zone);expect(act(0,{kind:'take',sku}).ok).toBe(true)
      const original=spent(v)
      if(rule==='sale')expect(original).toBeLessThan(PRODUCT.get(sku)!.price)
      else expect(reward(f,v)).toBe(4)
      g.t+=15000
      expect(eventZone(f,rule,15000).zone).not.toBe(zone)
      expect(spent(v)).toBe(original)
      act(0,{kind:'drop',sku});expect(spent(v)).toBe(0)
      if(rule==='night')expect(reward(f,v)).toBe(0)
    }
  })
})

it.each([0,36000])('đồ lạnh lấy sau cùng, chờ %i ms ở quầy',delay=>{
 const {room,act,cart,buy,g}=shop(2,1,'fresh')
 const f=room.match!.fair!,cold=coldItem(f)
 f.list.sort((a,b)=>Number(a.sku===cold)-Number(b.sku===cold))
 buy(0);g.t+=delay
 expect(act(0,{kind:'pay'}).ok).toBe(true)
 expect(cart(0).mission!.coldBonus??0).toBe(delay?0:40)
})

it('steering caps speed, respects aisles, allows shopping after release and resumes tap routes',()=>{
  const {room,g,cart,act,walk}=shop(2,1)
  const steer=(x:number,z:number)=>room.steer(0,{match:room.match!.id,x,z},g.t)
  const move=(x:number,z:number,n:number)=>{
    for(let i=0;i<n;i++){steer(x,z);g.t+=100}
    steer(0,0)
  }
  move(2,0,5)
  expect(cart(0).distance).toBeCloseTo(2)
  move(0,-1,10)
  expect(cart(0).trip.to).toBe('trai-cay')
  expect(cart(0).distance).toBeCloseTo(6)
  const sku=room.match!.fair!.shelves['trai-cay']![0]
  expect(act(0,{kind:'take',sku}).ok).toBe(true)
  move(-1,0,6)
  expect(cart(0).trip.points[0][0]).toBeCloseTo(-1.5)
  expect(walk(0,'quay').trip!.points[0][0]).toBeCloseTo(-1.5)
})
it('stale and early inputs are ignored and lost input stops within 240ms',()=>{
  const {room,g,cart}=shop(2,1,'memory')
  const v={match:room.match!.id,x:1,z:0}
  room.steer(0,v,g.t)
  g.t+=16000
  room.steer(0,{...v,match:'old'},g.t)
  expect(cart(0).trip.manual).toBeUndefined()
  room.steer(0,v,g.t)
  expect(cart(0).trip.end-g.t).toBeCloseTo(240)
})
