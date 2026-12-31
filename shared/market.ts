/** Đi chợ: danh mục hàng, sơ đồ, đường đi và luật tính tiền. Tách hẳn khỏi bộ xếp mỹ phẩm. */
import { FAIRS } from './fairs'

export const MARKET_LEVELS = 30
export const MARKET_LIMIT = 5 * 60_000
export const CART_MAX = 40
/** Tốc độ đi, đơn vị bản đồ mỗi giây. Giống nhau cho mọi người và không đổi theo cài đặt. */
export const SPEED = 4

export type ZoneId = 'trai-cay' | 'sua' | 'banh' | 'nuoc' | 'rau-cu' | 'do-dung'
export type Place = ZoneId | 'cua' | 'quay'
export type Look = 'carton' | 'cup' | 'cheese' | 'bun' | 'cookie' | 'cake' | 'fruit' | 'berry' | 'banana' | 'bottle' | 'can' | 'carrot' | 'potato' | 'tissue' | 'soap' | 'candle' | 'tote'
export interface Product { id: string; zone: ZoneId; family: string; name: string; size: string; price: number; look: Look; color: string; /** 0 nhỏ, 1 vừa, 2 lớn. */ step: number }
export const ZONES: Record<ZoneId, { name: string; icon: string; color: string }> = {
  'trai-cay': { name: 'Trái cây', icon: '🍎', color: '#ff9d9d' }, sua: { name: 'Sữa', icon: '🥛', color: '#9fc8f5' }, banh: { name: 'Bánh', icon: '🍰', color: '#ffc77a' },
  nuoc: { name: 'Nước', icon: '🧃', color: '#8fdccb' }, 'rau-cu': { name: 'Rau củ', icon: '🥕', color: '#a9d98a' }, 'do-dung': { name: 'Đồ dùng', icon: '🧻', color: '#c9b3f5' },
}
type Row = [family: string, name: string, look: Look, color: string, ...sizes: [string, number][]]
const TABLE: Record<ZoneId, Row[]> = {
  'trai-cay': [
    ['tao', 'Táo đỏ', 'fruit', '#e8475c', ['túi 500 g', 15000], ['túi 1 kg', 28000], ['túi 2 kg', 54000]],
    ['cam', 'Cam ngọt', 'fruit', '#ff9a3c', ['túi 500 g', 14000], ['túi 1 kg', 26000], ['túi 2 kg', 50000]],
    ['dautay', 'Dâu tây', 'berry', '#f2436a', ['hộp 200 g', 32000], ['hộp 300 g', 45000], ['hộp 500 g', 72000]],
    ['chuoi', 'Chuối', 'banana', '#ffd84d', ['3 quả', 9000], ['6 quả', 17000], ['12 quả', 32000]],
  ],
  sua: [
    ['suadau', 'Sữa dâu', 'carton', '#ff9dbb', ['180 ml', 9000], ['250 ml', 12000], ['500 ml', 20000]],
    ['suachuoi', 'Sữa chuối', 'carton', '#ffd666', ['180 ml', 8500], ['250 ml', 11500], ['500 ml', 19500]],
    ['suachua', 'Sữa chua', 'cup', '#8fb8f2', ['1 hộp', 7000], ['4 hộp', 26000], ['6 hộp', 38000]],
    ['phomai', 'Phô mai', 'cheese', '#ffc23d', ['4 miếng', 22000], ['8 miếng', 40000], ['16 miếng', 76000]],
  ],
  banh: [
    ['banhtho', 'Bánh thỏ', 'bun', '#fff0dc', ['1 cái', 18000], ['hộp 2 cái', 34000], ['hộp 4 cái', 66000]],
    ['banhgau', 'Bánh gấu', 'bun', '#b9805a', ['1 cái', 18000], ['hộp 2 cái', 34000], ['hộp 4 cái', 66000]],
    ['banhquy', 'Bánh quy', 'cookie', '#d99a5b', ['100 g', 15000], ['200 g', 28000], ['300 g', 40000]],
    ['bonglan', 'Bông lan dâu', 'cake', '#ffb3c7', ['1 lát', 16000], ['3 lát', 45000], ['6 lát', 86000]],
  ],
  nuoc: [
    ['nuoccam', 'Nước cam', 'bottle', '#ffa53d', ['330 ml', 13000], ['500 ml', 18000], ['1 lít', 32000]],
    ['tradao', 'Trà đào', 'bottle', '#f58b6b', ['330 ml', 12000], ['500 ml', 17000], ['1 lít', 30000]],
    ['nuocsuoi', 'Nước suối', 'bottle', '#7cc4f2', ['330 ml', 5000], ['500 ml', 7000], ['1,5 lít', 13000]],
    ['soda', 'Soda dâu', 'can', '#f2628a', ['250 ml', 10000], ['330 ml', 12500], ['500 ml', 17500]],
  ],
  'rau-cu': [
    ['carot', 'Cà rốt', 'carrot', '#ff8a3d', ['300 g', 8000], ['500 g', 12500], ['1 kg', 23000]],
    ['cachua', 'Cà chua', 'fruit', '#ee4b3f', ['300 g', 9000], ['500 g', 14000], ['1 kg', 26000]],
    ['khoai', 'Khoai tây', 'potato', '#d9b071', ['500 g', 13000], ['1 kg', 24000], ['2 kg', 46000]],
    ['cu', 'Củ dền', 'fruit', '#a83a6a', ['300 g', 10000], ['500 g', 16000], ['1 kg', 30000]],
  ],
  'do-dung': [
    ['khangiay', 'Khăn giấy', 'tissue', '#a9c9f7', ['50 tờ', 8000], ['100 tờ', 14500], ['200 tờ', 27000]],
    ['xaphong', 'Xà phòng', 'soap', '#f7a6c4', ['60 g', 9500], ['90 g', 13500], ['120 g', 17000]],
    ['nen', 'Nến thơm', 'candle', '#cbb4f7', ['80 g', 25000], ['150 g', 42000], ['250 g', 65000]],
    ['tuivai', 'Túi vải', 'tote', '#f3dcb8', ['cỡ S', 19000], ['cỡ M', 25000], ['cỡ L', 31000]],
  ],
}
export const PRODUCTS: Product[] = (Object.keys(TABLE) as ZoneId[]).flatMap((zone) => TABLE[zone].flatMap(([family, name, look, color, ...sizes]) => (sizes as [string, number][]).map(([size, price], step) => ({ id: `${family}-${step}`, zone, family, name, size, price, look, color, step }))))
export const PRODUCT = new Map(PRODUCTS.map((p) => [p.id, p]))
export const money = (n: number) => `${n.toLocaleString('vi-VN')} đ`

// Sơ đồ cố định: lối giữa, khu hàng hai bên, quầy ở dưới giữa.
export type Spot = readonly [x: number, y: number]
export const NODES: Record<string, Spot> = {
  cua: [-3.2, 5.4], quay: [0, 5], a0: [0, 3.5], a1: [0, 1.4], a2: [0, -1.4], a3: [0, -4.2],
  'trai-cay': [-1.5, 1.4], sua: [1.5, 1.4], banh: [-1.5, -1.4], nuoc: [1.5, -1.4], 'rau-cu': [-1.5, -4.2], 'do-dung': [1.5, -4.2],
}
const EDGES: [string, string][] = [['cua', 'a0'], ['quay', 'a0'], ['a0', 'a1'], ['a1', 'a2'], ['a2', 'a3'], ['a1', 'trai-cay'], ['a1', 'sua'], ['a2', 'banh'], ['a2', 'nuoc'], ['a3', 'rau-cu'], ['a3', 'do-dung']]
export const ZONE_ORDER: ZoneId[] = ['trai-cay', 'sua', 'banh', 'nuoc', 'rau-cu', 'do-dung']
const far = (a: Spot, b: Spot) => Math.hypot(a[0] - b[0], a[1] - b[1])

/** Đường ngắn nhất giữa hai nút (đồ thị là cây nên chỉ có một đường). */
export function route(from: string, to: string): string[] {
  const walk = (at: string, prev: string): string[] | null => {
    if (at === to) return [at]
    for (const [a, b] of EDGES) {
      const next = a === at ? b : b === at ? a : ''
      if (!next || next === prev) continue
      const rest = walk(next, at)
      if (rest) return [at, ...rest]
    }
    return null
  }
  return walk(from, '') ?? [from]
}
/** Hành trình: các điểm, nút tương ứng ('' là giữa đường) và thời gian theo giờ máy chủ. */
export interface Trip { manual?: boolean; to: Place; nodes: string[]; points: Spot[]; start: number; end: number }
export const standAt = (to: Place, at: number): Trip => ({ to, nodes: [to], points: [NODES[to]], start: at, end: at })
export function walkAt(t: Trip, now: number): { at: Spot; leg: number } {
  let left = (Math.max(0, now - t.start) / 1000) * SPEED
  for (let i = 0; i + 1 < t.points.length; i++) {
    const a = t.points[i], b = t.points[i + 1], d = far(a, b)
    if (left < d) return { at: [a[0] + ((b[0] - a[0]) * left) / d, a[1] + ((b[1] - a[1]) * left) / d], leg: i }
    left -= d
  }
  return { at: t.points.at(-1)!, leg: t.points.length - 1 }
}
/** Short server-timed segments stop on their own if the controller disconnects. */
export function steerTrip(t: Trip, zones: ZoneId[], dx: number, dz: number, now: number): Trip {
  const start = walkAt(t, now).at
  let [x,z] = start
  const norm = Math.hypot(dx,dz), back = Math.min(...zones.map(id=>NODES[id][1])) - .65
  const points = [start]
  let length = 0
  if (norm > .01) {
    // Slide along the front edges of the shelves and the walls.
    for (let i=0; i<12; i++) {
      const step = SPEED * .02
      const width = z < 3 ? 1.5 : 3.65
      const nx = Math.max(-width,Math.min(width,x+step*dx/norm))
      const nz = Math.max(Math.abs(nx)>1.5 ? 3 : back,Math.min(5.4,z+step*dz/norm))
      if (x===nx && z===nz) break
      length += Math.hypot(nx-x,nz-z)
      x=nx; z=nz
      points.push([x,z])
    }
  }
  const to = [...zones,'quay' as const].find(id=>far([x,z],NODES[id])<=1.12) ?? 'cua'
  return {manual:true,to,points,nodes:[],start:now,end:now+length*1000/SPEED}
}
/** Đổi đích giữa đường thì đi tiếp từ đúng chỗ đang đứng, không nhảy vị trí. */
export function travel(t: Trip, to: Place, now: number): Trip {
  const { at, leg } = walkAt(t, now)
  let nodes: string[]
  if (t.manual) {
    // Join the centre aisle from wherever the joystick stopped.
    const join = Math.abs(at[0])>1.5 ? 'a0' : ['a0','a1','a2','a3','quay'].sort((a,b)=>
      len(at,route(a,to))-len(at,route(b,to)))[0]
    nodes = ['',...route(join,to)]
  } else if (leg >= t.points.length - 1) nodes = route(t.to, to)
  else {
    const ends = [t.nodes[leg], t.nodes[leg + 1]].filter(Boolean)
    // Đang ở giữa cạnh a–b: đi về đầu nào cho đường ngắn hơn.
    const real = ends.length === 2 ? ends : [...ends, ...neighbours(at, ends[0])]
    const best = real.map((n) => ['', ...route(n, to)]).sort((p, q) => len(at, p) - len(at, q))[0]
    nodes = best
  }
  const points = nodes.map((n) => (n ? NODES[n] : at))
  let d = 0
  for (let i = 0; i + 1 < points.length; i++) d += far(points[i], points[i + 1])
  return { to, nodes, points, start: now, end: now + (d / SPEED) * 1000 }
}
const len = (at: Spot, nodes: string[]) => { let d = 0, p = at; for (const n of nodes) { const q = n ? NODES[n] : at; d += far(p, q); p = q } return d }
/** Đầu kia của cạnh chứa điểm `at`, khi chỉ còn biết một đầu. */
const neighbours = (at: Spot, n: string) => EDGES.flatMap(([a, b]) => { const o = a === n ? b : b === n ? a : ''; return o && Math.abs(far(NODES[n], at) + far(at, NODES[o]) - far(NODES[n], NODES[o])) < 1e-6 ? [o] : [] })
export const isPlace = (v: unknown, zones: ZoneId[]): v is Place => v === 'quay' || zones.includes(v as ZoneId)

export interface Line { sku: string; qty: number }
export type Cart = Record<string, number>
export interface Fair { level: number; seed: number; zones: ZoneId[]; shelves: Partial<Record<ZoneId, string[]>>; list: Line[]; budget: number }
const base = (level: number) => (level <= 10 ? { zones: 3, slots: 4, lines: 4, max: 1 } : level <= 20 ? { zones: 4, slots: 6, lines: 6, max: 2 } : { zones: 6, slots: 6, lines: 8, max: 3 })
export const fairOf = (level: number) => FAIRS[level - 1]
export const tierOf = (level: number) => { const t = base(level); return { ...t, max: fairOf(level).max ?? t.max } }
export const tierName = (level: number) => (level <= 10 ? 'Chợ nhỏ' : level <= 20 ? 'Chợ phố' : 'Siêu thị')
export const priceOf = (cart: Cart) => Object.entries(cart).reduce((n, [sku, q]) => n + (PRODUCT.get(sku)?.price ?? 0) * q, 0)
export const unitsOf = (cart: Cart) => Object.values(cart).reduce((n, q) => n + q, 0)
export const matched = (list: Line[], cart: Cart) => list.reduce((n, l) => n + Math.min(l.qty, cart[l.sku] ?? 0), 0)

function build(level: number, seed: number): Fair {
  let s = (Math.imul(seed ^ (level * 7919), 2654435761) ^ 0x9e3779b9) >>> 0
  const rand = (n: number) => { s = (s + 0x6d2b79f5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n }
  const mix = <T,>(l: T[]) => { for (let i = l.length - 1; i > 0; i--) { const j = rand(i + 1); [l[i], l[j]] = [l[j], l[i]] } return l }
  const t = tierOf(level), d = fairOf(level), zones = ZONE_ORDER.slice(0, t.zones), familiesOf = (z: ZoneId) => [...new Set(PRODUCTS.filter((p) => p.zone === z).map((p) => p.family))], zoneOf = (family: string) => PRODUCT.get(`${family}-0`)!.zone
  // Món của kịch bản trước, rồi chia đều các dòng còn lại cho những khu đang ít món nhất.
  const want: { family: string; step: number | null }[] = (d.must ?? []).map((m) => { const [family, k] = m.split(':'); return { family, step: k === undefined ? null : +k } })
  while (want.length < t.lines) {
    const had = new Set(want.map((w) => w.family)), count = (z: ZoneId) => want.filter((w) => zoneOf(w.family) === z).length
    const z = mix([...zones]).filter((q) => familiesOf(q).some((f) => !had.has(f)) && count(q) < t.slots - 2).sort((p, q) => count(p) - count(q))[0]
    want.push({ family: mix(familiesOf(z).filter((f) => !had.has(f)))[0], step: null })
  }
  // Ít nhất một mục tiêu cỡ vừa, có cả loại nhỏ hơn rẻ hơn và loại lớn hơn đắt hơn. Món ở khu thoáng nhất được chọn để đủ chỗ bày.
  const crowd = (f: string) => want.filter((w) => zoneOf(w.family) === zoneOf(f)).length
  const pivot = want.find((w) => w.step === 1) ?? mix(want.filter((w) => w.step === null)).sort((p, q) => crowd(p.family) - crowd(q.family))[0]
  want.forEach((w, i) => { if (w === pivot) w.step = 1; else w.step ??= d.size === 'nho' ? 0 : d.size === 'lon' ? 2 : d.size === 'xen' ? (i % 2) * 2 : rand(3) })
  const list: Line[] = want.map((w) => ({ sku: `${w.family}-${w.step}`, qty: d.bulk ? Math.max(2, 1 + rand(t.max)) : 1 + rand(t.max) })), shelves: Fair['shelves'] = {}
  for (const z of zones) {
    const mine = want.filter((w) => zoneOf(w.family) === z), shelf = new Set(mine.map((w) => `${w.family}-${w.step}`)), put = (sku: string) => { if (shelf.size < t.slots) shelf.add(sku) }
    if (mine.includes(pivot)) { put(`${pivot.family}-0`); put(`${pivot.family}-2`) }
    if (d.same) for (const w of want) { const price = PRODUCT.get(`${w.family}-${w.step}`)!.price; for (const p of PRODUCTS) if (p.zone === z && p.price === price && p.family !== w.family) put(p.id) }
    const near = mix(mine.flatMap((w) => [0, 1, 2].map((k) => `${w.family}-${k}`))), had = new Set(mine.map((w) => w.family))
    const rest = mix(familiesOf(z).filter((f) => !had.has(f)).flatMap((f) => [0, 1, 2].map((k) => `${f}-${k}`)))
    for (const sku of [...near.slice(0, mine.length * 2), ...rest, ...near]) put(sku)
    shelves[z] = mix([...shelf])
  }
  if (t.max > 1 && !list.some((l) => l.qty === t.max)) list[rand(list.length)].qty = t.max
  mix(list)
  return { level, seed, zones, shelves, list, budget: list.reduce((n, l) => n + PRODUCT.get(l.sku)!.price * l.qty, 0) }
}
const where = (f: Fair) => new Map(f.zones.flatMap((z) => f.shelves[z]!.map((sku, i) => [sku, `${z}:${i}`] as const)))
/** Lý do sơ đồ không dùng được, hoặc chuỗi rỗng. */
export function faultOf(f: Fair, prev?: Fair | null): string {
  const t = tierOf(f.level), at = where(f)
  if (at.size !== t.zones * t.slots || f.zones.some((z) => f.shelves[z]!.length !== t.slots || f.shelves[z]!.some((sku) => PRODUCT.get(sku)?.zone !== z))) return 'thiếu hàng hoặc sai khu'
  if (f.list.length !== t.lines || new Set(f.list.map((l) => l.sku)).size !== t.lines || f.list.some((l) => l.qty < 1 || l.qty > t.max || !at.has(l.sku))) return 'danh sách sai'
  if (f.zones.some((z) => route('cua', z).at(-1) !== z || route(z, 'quay').at(-1) !== 'quay')) return 'có khu không tới được'
  if (f.budget !== f.list.reduce((n, l) => n + PRODUCT.get(l.sku)!.price * l.qty, 0)) return 'ngân sách sai'
  const pair = f.list.some(({ sku }) => { const p = PRODUCT.get(sku)!, same = [...at.keys()].map((x) => PRODUCT.get(x)!).filter((x) => x.family === p.family); return same.some((x) => x.price < p.price) && same.some((x) => x.price > p.price) })
  if (!pair) return 'thiếu cặp thay thế rẻ hơn và đắt hơn'
  if (prev) {
    const old = where(prev), again = f.list.filter((l) => old.has(l.sku)), moved = again.filter((l) => old.get(l.sku) !== at.get(l.sku)).length
    if (moved < Math.ceil(again.length / 2)) return 'hàng mục tiêu chưa đổi chỗ đủ'
    if (JSON.stringify(prev.shelves) === JSON.stringify(f.shelves)) return 'bố cục trùng ván trước'
  }
  return ''
}
export function makeFair(level: number, seed: number, prev?: Fair | null): Fair {
  for (let i = 0; i < 24; i++) { const f = build(level, (seed + i * 101) >>> 0); if (!faultOf(f, prev)) return f }
  // Dự phòng: bộ đã kiểm thử, xoay hàng trong từng khu cho tới khi hợp lệ.
  const base = build(level, 1)
  for (let k = 0; k < 6; k++) {
    const f = { ...base, seed, shelves: Object.fromEntries(base.zones.map((z) => { const s = base.shelves[z]!; return [z, [...s.slice(k % s.length), ...s.slice(0, k % s.length)]] })) }
    if (!faultOf(f, prev)) return f
  }
  return base
}

export interface Bill { ok: boolean; total: number; diff: number; issues: string[] }
/** Đúng mọi mã hàng, đúng số lượng, không dư món nào và chênh lệch bằng 0. */
export function audit(f: Pick<Fair, 'list' | 'budget'>, cart: Cart): Bill {
  const total = priceOf(cart), diff = f.budget - total
  const need = new Map(f.list.map((l) => [l.sku, l.qty])), issues: string[] = []
  const extra: Line[] = [], short: Line[] = []
  for (const l of f.list) if ((cart[l.sku] ?? 0) < l.qty) short.push({ sku: l.sku, qty: l.qty - (cart[l.sku] ?? 0) })
  for (const [sku, q] of Object.entries(cart)) if (q > (need.get(sku) ?? 0)) extra.push({ sku, qty: q - (need.get(sku) ?? 0) })
  // Ghép món thiếu với món nhầm quy cách cùng loại để nói đúng lý do.
  for (const s of short) for (const e of extra) {
    const a = PRODUCT.get(s.sku)!, b = PRODUCT.get(e.sku)!
    if (a.family !== b.family || !s.qty || !e.qty) continue
    const n = Math.min(s.qty, e.qty)
    s.qty -= n; e.qty -= n
    issues.push(`${a.name}: sai ${/(ml|lít)$/.test(a.size) ? 'dung tích' : 'quy cách'}, cần ${a.size} mà giỏ có ${b.size}`)
  }
  for (const s of short) if (s.qty) { const p = PRODUCT.get(s.sku)!; issues.push(`Thiếu ${s.qty} × ${p.name} ${p.size}`) }
  for (const e of extra) if (e.qty) { const p = PRODUCT.get(e.sku)!; issues.push(need.has(e.sku) ? `Dư ${e.qty} × ${p.name} ${p.size}` : `${p.name} ${p.size} không có trong danh sách`) }
  return { ok: !issues.length && diff === 0, total, diff, issues }
}

// Danh sách đã xáo theo seed. Cả phòng cùng tính những dòng này.
export function receiptQuiz(fair: Fair) {
  const rows = fair.list.slice(0, fair.level > 10 ? 3 : 2).reverse()
  return { rows, answer: rows.reduce((sum, l) => sum + PRODUCT.get(l.sku)!.price * l.qty, 0) }
}

export const PICK_MS = 270
export const strategic = (rule?:string) => rule==='plan'||rule==='green'||challenge(rule)
export function allowance(f:Fair){
  let lo=0, hi=0
  for(const z of f.zones){
    const prices=f.shelves[z]!.map(k=>PRODUCT.get(k)!.price)
    lo+=Math.min(...prices);hi+=Math.max(...prices)
  }
  return lo+Math.floor((hi-lo)*.48/1000)*1000
}
// One featured item per aisle. Shelf order is already seeded for the room.
export function stars(f:Fair,sku:string){
  const p=PRODUCT.get(sku)!, shelf=f.shelves[p.zone]!
  const prices=shelf.map(k=>PRODUCT.get(k)!.price)
  return 1+Math.round(4*(p.price-Math.min(...prices))/Math.max(1,Math.max(...prices)-Math.min(...prices)))+(shelf[0]===sku?1:0)
}
export function planList(f:Fair, skus:unknown){
  if(!Array.isArray(skus)||skus.length!==f.zones.length)return null
  let sum=0
  for(const [i,z] of f.zones.entries()){
    const sku=skus[i]
    if(typeof sku!=='string'||!f.shelves[z]?.includes(sku))return null
    sum+=PRODUCT.get(sku)!.price
  }
  if(sum>f.budget)return null
  return skus.map((sku:string)=>({sku,qty:1}))
}
export function tripScore(f:Fair,plan:boolean,distance:number,returns:number){
  const bonus=plan?f.list.reduce((n,l)=>n+stars(f,l.sku)*10,0):0
  return Math.max(1,200+bonus-Math.round(distance)-5*returns)
}

export const challenges = {
  fresh:{name:'Chuyến hàng lạnh',text:'Lấy món có bông tuyết cuối cùng và về quầy trong 35 giây để nhận 40 điểm. Mua thêm món thường sau đồ lạnh mất 10 điểm mỗi món.'},
  memory:{name:'🧠 Siêu trí nhớ',text:'Ghi nhớ danh sách trong 15 giây đầu. Khi phiếu úp xuống, bé mới xuất phát. Mỗi lần thử hóa đơn sai trừ 5 điểm.'},
  sale:{name:'🏷️ Săn sale',text:'Cứ 15 giây một khu giảm 30%. Giá được giữ lúc lấy hàng. Mỗi 1.000đ tiết kiệm thêm 1 điểm.'},
  voucher:{name:'🎟️ Cao thủ voucher',text:'Chọn một mã tại quầy. So sánh mức giảm, điều kiện và giới hạn. Mỗi 1.000đ giảm thêm 1 điểm.'},
  recipe:{name:'🍳 Đi chợ nấu ăn',text:'Đọc công thức, tìm nguyên liệu đúng cỡ và số phần, rồi sắp xếp các bước chế biến tại quầy.'},
  meal:{name:'🥗 Bữa ăn cân bằng',text:'Chọn một món mỗi nhóm trái cây, sữa, bánh và rau củ trong ngân sách. Mỗi sao thêm 10 điểm.'},
  weigh:{name:'⚖️ Cân hàng',text:'Chọn đúng loại trái cây, rau củ. Dùng quả cân 50 g, 100 g và 500 g để cân đúng từng gói.'},
  mochi:{name:'🐱 Mochi nhờ mua đồ',text:'Mochi chỉ đưa hình, quy cách và số lượng. Bé tìm đúng món trên kệ. Mỗi lần thử hóa đơn sai trừ 5 điểm.'},
  limited:{name:'🧺 Giỏ nhỏ',text:'Giỏ chỉ mang được 3 món. Về quầy gửi tạm hàng đúng rồi đi tiếp. Hàng đã gửi được giữ cho hóa đơn cuối.'},
  team:{name:'🤝 Siêu thị đồng đội',text:'4 bé chia hai đội, hoặc 2 bé đấu đơn. Dùng chung giỏ và ví trong đội. Chia khu để đi, chỉ cần một bé thanh toán. Tính tổng đường đi của đội.'},
  flux:{name:'📈 Chợ biến động',text:'Mỗi món đã lấy làm đổi giá các khu. Bé chọn thứ tự mua để còn đủ tiền. Trả lại sẽ hoàn giá đã mua. Mỗi 1.000đ còn lại thêm 1 điểm.'},
  secret:{name:'💌 Đơn hàng bí mật',text:'Mỗi bé nhận một yêu cầu riêng của Mochi. Lấy đúng món bí mật đầu tiên để thêm 30 điểm.'},
  night:{name:'🌙 Chợ đêm',text:'Mỗi 12 giây đèn lồng ghé một khu. Mỗi món đúng mua tại khu sáng đèn thêm 4 điểm. Trả món sẽ mất thưởng.'}
}
export type Challenge=keyof typeof challenges
export const challenge=(r?:string):r is Challenge=>!!r&&Object.hasOwn(challenges,r)
export interface Mission {
  rule:Challenge
  chilledAt?:number
  coldBonus?:number
  team?:number
  secret?:string
  first?:string
  stored:Cart
  prices:Record<string,number[]>
  lights:Record<string,boolean[]>
  mistakes:number
  voucher?:number
  points?:number
}
export const recipes=[
  {title:'Ly sữa chua dâu giòn',ingredients:['dautay','suachua','banhquy'],steps:['Rửa và cắt dâu','Xếp dâu và sữa chua','Rắc bánh quy']},
  {title:'Bánh chuối kem sữa',ingredients:['chuoi','suachua','bonglan'],steps:['Bóc và thái chuối','Phủ sữa chua lên bánh','Xếp chuối lên kem']},
  {title:'Bánh táo phô mai',ingredients:['tao','phomai','banhquy'],steps:['Rửa và thái táo','Đặt phô mai lên bánh','Thêm lát táo lên trên']}
]
export const dish=(f:Fair)=>recipes[f.seed%recipes.length]
export function prepare(f:Fair,r:Challenge){
  if(r==='flux')f.budget=Math.ceil(f.budget*1.1)
  if(r==='meal'){
    f.zones=ZONE_ORDER.slice(0,5)
    for(const z of f.zones)f.shelves[z]??=PRODUCTS.filter(p=>p.zone===z&&p.step!==2).slice(0,4).map(p=>p.id)
    f.list=[]
    f.budget=allowance({...f,zones:mealZones(f)})
  }
  if(r==='recipe'||r==='weigh'){
    const families=r==='recipe'?dish(f).ingredients:['tao','cam','dautay',...(f.zones.includes('rau-cu')?['carot','khoai']:[])]
    f.list=families.map((family,i)=>({sku:family+'-'+((f.seed+f.level+i)%3),qty:r==='recipe'?1+Math.floor((f.level-1)/10):1}))
    for(const z of f.zones){
      const need=f.list.map(l=>l.sku).filter(k=>PRODUCT.get(k)!.zone===z)
      const shelf=f.shelves[z]!
      const all=[...new Set([...need,...shelf])].slice(0,shelf.length)
      const split=f.seed%all.length
      f.shelves[z]=[...all.slice(split),...all.slice(0,split)]
    }
    f.budget=f.list.reduce((n,l)=>n+PRODUCT.get(l.sku)!.price*l.qty,0)
  }
}
export const mealZones=(f:Fair)=>f.zones.filter(z=>z!=='nuoc'&&z!=='do-dung')
export const mass=(sku:string)=>{
  const p=PRODUCT.get(sku)!
  if(!['trai-cay','rau-cu'].includes(p.zone))return 0
  const m=p.size.match(/(\d+) (kg|g)$/)
  return m?Number(m[1])*(m[2]==='kg'?1000:1):0
}
export function eventZone(f:Fair,r:Challenge,elapsed:number){
  const period=r==='night'?12000:15000, ms=Math.max(0,elapsed)
  const zones=f.zones.filter(z=>f.list.some(l=>PRODUCT.get(l.sku)!.zone===z))
  return {zone:zones[(f.seed+Math.floor(ms/period))%zones.length],seconds:Math.ceil((period-ms%period)/1000)}
}
export function quote(f:Fair,r:Challenge,sku:string,units:number,elapsed:number){
  const p=PRODUCT.get(sku)!
  if(r==='sale'&&eventZone(f,r,elapsed).zone===p.zone)return Math.floor(p.price*.7)
  if(r==='flux'){
    const phase=(units+f.seed+f.zones.indexOf(p.zone))%4
    return Math.floor(p.price*[.7,1,.85,1.1][phase])
  }
  return p.price
}
export const subtotal=(v:Mission,k:string)=>(v.prices[k]??[]).reduce((n,x)=>n+x,0)
export const spent=(v:Mission)=>Object.keys(v.prices).reduce((n,k)=>n+subtotal(v,k),0)
export function coupons(v:Mission){
  const sum=spent(v)
  return [
    {title:'Mây · 10% tối đa 20.000đ',value:Math.min(20000,Math.floor(sum/10))},
    {title:'Mochi · 15.000đ từ 100.000đ',value:sum>=100000?15000:0},
    {title:'Nơ · 5.000đ mỗi khu, cần 3 khu',value:((n:number)=>n>=3?n*5000:0)(new Set(Object.keys(v.prices).filter(k=>v.prices[k].length).map(k=>PRODUCT.get(k)!.zone)).size)}
  ]
}
export function saving(v:Mission){return v.voucher===undefined?0:coupons(v)[v.voucher]?.value??0}
export function reward(f:Fair,v:Mission){
  const moneyBack=['sale','flux','voucher'].includes(v.rule)?Math.floor((f.budget-spent(v)+saving(v))/1000):0
  return (v.coldBonus??0)+moneyBack+Object.values(v.lights).flat().filter(Boolean).length*4+(v.secret&&v.first===v.secret?30:0)-5*v.mistakes
}

export function coldItem(f:Fair){
 const list=f.list.filter(l=>PRODUCT.get(l.sku)?.zone==='sua')
 const options=list.length?list:f.list
 return options[f.seed%options.length]?.sku
}
