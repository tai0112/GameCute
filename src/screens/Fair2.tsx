import { useEffect, useImperativeHandle, useLayoutEffect, useMemo, useRef, type PointerEvent as RPE, type Ref } from 'react'
import { fairOf, NODES, walkAt, ZONES, type Fair, type Place, type ZoneId } from '../../shared/market'
import { INK } from '../art/base'
import { draft } from '../art/draft'
import { drawFair, LANE, spread, stand, STAND_W, TILT } from '../art/fair'
import type { Pick, Walker } from '../art/Market3D'
import { Princess } from '../art/Princess'
import { clamp } from '../engine/orbit'
import { MochiLive, sitCat } from '../ui/Mochi2'
import { COLORS } from '../../shared/protocol'

/** Bản đồ chợ 2D nhìn hơi chéo từ trên. Người đi theo đúng hành trình và thời gian của máy chủ. */
export interface Fair2 { reach: (seat: number, sku?: string) => void; puzzled: (seat: number) => void; cheer: () => void }
const S = Math.sin(TILT), C = Math.cos(TILT), TALL2 = 1.95
/** Điểm trên mặt đất và độ cao đổi ra tọa độ tranh. */
const Y = (z: number, y = 0) => z * S - y * C
const maps = new Map<string, { svg: string; goods: ReturnType<typeof drawFair>['goods']; depth: number; back: number; sky: string }>()
function mapOf(f: Fair) {
  const key = `${f.level}:${f.seed}:${JSON.stringify(f.shelves)}`
  let m = maps.get(key)
  if (!m) {
    let under = '', made!: ReturnType<typeof drawFair>
    // Cao độ của khối nhìn chéo nằm trong phép chiếu, nên bóng đất vẽ riêng ngay trên nền.
    const all: Parameters<Parameters<typeof drawFair>[1]>[] = []
    made = drawFair(f, (...a) => { all.push(a) }, (kind, x, _y, z, w, h, c, k) => { under += kind === 'blob' ? `<ellipse cx="${x.toFixed(2)}" cy="${Y(z).toFixed(2)}" rx="${(w * 0.4).toFixed(2)}" ry="${(h * 0.4 * S).toFixed(2)}" fill="${c}" opacity="${k * 0.6}"/>` : `<rect x="${(x - w / 2).toFixed(2)}" y="${(Y(z) - (h * S) / 2).toFixed(2)}" width="${w}" height="${(h * S).toFixed(2)}" rx=".2" fill="${c}" opacity="${k}"/>` })
    const flat = (a: (typeof all)[number]) => a[3] + a[6] / 2 < 0.05, part = (l: typeof all) => draft((put) => l.forEach((a) => put(...a)), 0, TILT, (z) => Math.floor((z + 0.25) / 2.8))
    m = { svg: `<g stroke-opacity=".22">${all.filter((a) => flat(a) && a[5] < 80).sort((a, b) => a[3] + a[6] / 2 - b[3] - b[6] / 2).map((a) => part([a])).join('')}</g>` + under + part(all.filter((a) => !flat(a))), goods: made.goods, depth: made.depth, back: made.back, sky: made.sky }
    if (maps.size > 4) maps.delete(maps.keys().next().value!)
    maps.set(key, m)
  }
  return m
}

export function FairMap({ api, fair, walkers, now, calm, target, onPick }: { api: Ref<Fair2>; fair: Fair; walkers: Walker[]; now: () => number; calm: boolean; target: Place; onPick: (p: Pick) => void }) {
  const svg = useRef<SVGSVGElement>(null), folk = useRef<SVGGElement>(null), signs = useRef<HTMLDivElement>(null), live = useRef(walkers), view = useRef({ x: 0, y: 0, k: 1 }), wake = useRef(() => {}), flash = useRef<SVGCircleElement>(null)
  const m = useMemo(() => mapOf(fair), [fair]), top = Y(m.back) - 1.1, h = Y(6.6) + 0.9 - top, w = 10.2, look = fairOf(fair.level)
  live.current = walkers
  const mochi = useMemo(sitCat, [])
  const people = useRef(new Map<number, { x: number; z: number; ox: number; oz: number; dist: number; pickAt: number; sadAt: number; way: number; fresh: boolean }>()).current
  const who = (seat: number) => { let p = people.get(seat); if (!p) people.set(seat, (p = { x: 0, z: 0, ox: 0, oz: 0, dist: 0, pickAt: -1e4, sadAt: -1e4, way: 1, fresh: true })); return p }
  /** Biển tên nằm ngoài tranh để chữ luôn đủ lớn khi thu nhỏ bản đồ. */
  const placeSigns = () => {
    const box = signs.current, c = svg.current?.getScreenCTM()
    if (!box || !c) return
    const o = box.getBoundingClientRect(), done: { x: number; y: number }[] = []
    for (const el of box.children as unknown as HTMLElement[]) { const z = el.dataset.zone as Place, s = z === 'quay' ? { x: 0, z: 6 } : stand(z); let y = c.d * Y(s.z + (z === 'quay' ? 0.6 : 0.95)) + c.f - o.top + 9; const x = clamp(c.a * s.x + c.e - o.left, 46, o.width - 46); y = clamp(y, 14, o.height - 14); while (done.some((d) => Math.abs(d.x - x) < 84 && Math.abs(d.y - y) < 26)) y -= 27; done.push({ x, y }); el.style.left = `${x}px`; el.style.top = `${y}px` }
  }
  const pan = () => { const v = view.current; v.k = clamp(v.k, 1, 3); const mx = (w * (v.k - 1)) / v.k / 2, my = (h * (v.k - 1)) / v.k / 2; v.x = clamp(v.x, -mx, mx); v.y = clamp(v.y, -my, my); svg.current?.setAttribute('viewBox', `${(v.x - w / v.k / 2).toFixed(3)} ${(top + h / 2 + v.y - h / v.k / 2).toFixed(3)} ${(w / v.k).toFixed(3)} ${(h / v.k).toFixed(3)}`); placeSigns() }
  useImperativeHandle(api, (): Fair2 => ({
    reach(seat, sku) { who(seat).pickAt = performance.now(); const g = m.goods.find((x) => x.sku === sku); if (g && flash.current) { flash.current.setAttribute('cx', String((g.lo[0] + g.hi[0]) / 2)); flash.current.setAttribute('cy', String(Y((g.lo[2] + g.hi[2]) / 2, (g.lo[1] + g.hi[1]) / 2))); if (!calm) flash.current.animate([{ opacity: 1, r: 0.3 }, { opacity: 0, r: 0.6 }] as unknown as Keyframe[], 420) } wake.current() },
    puzzled(seat) { who(seat).sadAt = performance.now(); wake.current() }, cheer() { mochi.cheer(); wake.current() },
  }))
  useLayoutEffect(() => { view.current = { x: 0, y: 0, k: 1 }; pan(); const ro = new ResizeObserver(placeSigns); ro.observe(svg.current!); return () => ro.disconnect() }, [m])
  useEffect(() => {
    let raf = 0, prev = 0
    const step = (t: number) => {
      raf = 0
      const at = now(), local = performance.now(), dt = Math.min(0.064, (t - prev || 16) / 1000), stay = new Map<string, number[]>()
      prev = t
      let run = false
      for (const v of live.current) if (v.trip.end <= at) stay.set(v.trip.to, [...(stay.get(v.trip.to) ?? []), v.seat])
      const order: { z: number; el: SVGGElement }[] = []
      for (const v of live.current) {
        const p = who(v.seat), el = folk.current?.querySelector<SVGGElement>(`[data-seat="${v.seat}"]`), moving = v.trip.end > at
        if (!el) continue
        const a = walkAt(v.trip, at).at, ahead = walkAt(v.trip, at + 150).at, row = stay.get(v.trip.to) ?? [], [sx, sz] = v.trip.manual ? [0,0] : moving ? LANE[v.seat % 4] : spread(v.trip.to, row.indexOf(v.seat), row.length), k = calm || p.fresh ? 1 : 1 - Math.exp(-dt * 6)
        p.ox += (sx - p.ox) * k; p.oz += (sz - p.oz) * k; p.fresh = false
        const x = a[0] + p.ox, z = a[1] + p.oz, d = Math.hypot(x - p.x, z - p.z); if (d < 1.5) p.dist += d; p.x = x; p.z = z
        if (Math.abs(ahead[0] - a[0]) > 0.02) p.way = ahead[0] > a[0] ? 1 : -1
        const beat = calm ? 0 : Math.sin(p.dist * 7), up = moving ? Math.abs(beat) * 0.09 : 0, got = clamp(1 - Math.abs((local - p.pickAt) / 220 - 1), 0, 1), sad = local - p.sadAt < 2600, joy = v.wave && !moving && !calm ? Math.abs(Math.sin(local / 230)) * 0.12 : 0
        el.setAttribute('transform', `translate(${x.toFixed(3)} ${Y(z).toFixed(3)})`)
        ;(el.querySelector('[data-k=body]') as SVGElement).setAttribute('transform', `translate(0 ${(-up - joy).toFixed(3)}) rotate(${(moving ? beat * 3 + p.way * 3 : got * p.way * 7 + (sad ? Math.sin(local / 90) * 3 : 0)).toFixed(2)}) scale(${(TALL2 / 366).toFixed(5)})`)
        ;(el.querySelector('[data-k=sad]') as SVGElement).style.display = sad ? '' : 'none'
        order.push({ z, el }); if (moving || got || sad || joy || (k < 1 && Math.abs(sx - p.ox) + Math.abs(sz - p.oz) > 0.004)) run = true
      }
      order.sort((a, b) => a.z - b.z).forEach(({ el }, i) => { if (folk.current!.children[i] !== el) folk.current!.insertBefore(el, folk.current!.children[i]) })
      if (run) ask()
    }
    const ask = () => { if (!raf && !document.hidden) raf = requestAnimationFrame(step) }
    wake.current = ask; step(performance.now())
    // Hành trình đổi theo gói mạng hoặc tới giờ đi; nhịp thưa này chỉ để không lỡ lúc bắt đầu.
    const pulse = setInterval(() => { ask(); }, 100)
    return () => { cancelAnimationFrame(raf); clearInterval(pulse); wake.current = () => {} }
  }, [m, calm, now])
  useEffect(() => { wake.current() })

  function tap(e: { clientX: number; clientY: number }) {
    const c = svg.current!.getScreenCTM()!, x = (e.clientX - c.e) / c.a, y = (e.clientY - c.f) / c.d, inside = (lo: readonly number[], hi: readonly number[]) => x >= lo[0] && x <= hi[0] && y >= Y(lo[2], hi[1]) && y <= Y(hi[2], lo[1])
    if (Math.hypot(x - 0.42, y - Y(6, 1.35)) < 0.45) return onPick({ t: 'meo' })
    const g = [...m.goods].sort((a, b) => b.hi[2] - a.hi[2]).find((q) => inside(q.lo, q.hi))
    if (g) return onPick({ t: 'mon', sku: g.sku, zone: g.zone })
    for (const z of fair.zones) { const s = stand(z); if (inside([s.x - STAND_W / 2, 0, s.z - 1.2], [s.x + STAND_W / 2, 1.7, s.z + 0.85])) return onPick({ t: 'khu', zone: z }) }
    if (inside([-1.6, 0, 5.4], [1.6, 0.94, 6.55])) return onPick({ t: 'khu', zone: 'quay' })
    const near = [...fair.zones, 'quay' as const].map((q) => ({ q, d: Math.hypot(NODES[q][0] - x, NODES[q][1] - y / S) })).sort((a, b) => a.d - b.d)[0]
    if (near.d < 1.1) onPick({ t: 'khu', zone: near.q })
  }
  const fingers = useRef(new Map<number, { x: number; y: number; x0: number; y0: number; moved: boolean }>()).current
  const move = (e: RPE) => {
    const f = fingers.get(e.pointerId), c = svg.current!.getScreenCTM()!, v = view.current
    if (!f) return
    const other = [...fingers].find(([id]) => id !== e.pointerId)?.[1], dx = e.clientX - f.x, dy = e.clientY - f.y
    if (Math.hypot(e.clientX - f.x0, e.clientY - f.y0) > 8) f.moved = true
    if (other) { other.moved = f.moved = true; v.k *= Math.max(20, Math.hypot(e.clientX - other.x, e.clientY - other.y)) / Math.max(20, Math.hypot(f.x - other.x, f.y - other.y)) }
    if (f.moved) { v.x -= dx / c.a / (other ? 2 : 1); v.y -= dy / c.d / (other ? 2 : 1); pan() }
    f.x = e.clientX; f.y = e.clientY
  }
  useEffect(() => { const el = svg.current!, f = (e: WheelEvent) => { e.preventDefault(); view.current.k *= Math.exp(-e.deltaY * 0.0016); pan() }; el.addEventListener('wheel', f, { passive: false }); return () => el.removeEventListener('wheel', f) }, [m])
  return (
    <div className="fair2" style={{ background: m.sky }}>
      <svg ref={svg} viewBox={`${-w / 2} ${top} ${w} ${h}`} role="application" aria-label={`Bản đồ ${look.title}. Chạm quầy để đi tới, chụm hai ngón để phóng.`}
        onPointerDown={(e) => { if (e.button) return; e.currentTarget.setPointerCapture(e.pointerId); fingers.set(e.pointerId, { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, moved: false }) }} onPointerMove={move}
        onPointerUp={(e) => { const f = fingers.get(e.pointerId); fingers.delete(e.pointerId); if (f && !f.moved) tap(e) }} onPointerCancel={(e) => fingers.delete(e.pointerId)}>
        <g dangerouslySetInnerHTML={{ __html: m.svg }} />
        <g transform={`translate(.42 ${Y(6, 0.94)}) scale(.5)`}><MochiLive live calm={calm} cat={mochi} /></g>
        <circle ref={flash} r=".4" fill="none" stroke="#a43e66" strokeWidth=".07" opacity="0" />
        <g ref={folk}>{walkers.map((v) => (
          <g key={v.seat} data-seat={v.seat}>
            <ellipse rx=".44" ry=".3" fill={v.color} fillOpacity=".45" stroke={v.color} strokeWidth={v.me ? 0.09 : 0.06} />
            <g data-k="body"><g transform="translate(-120 -366)"><Princess outfit={v.outfit} /><Trolley color={v.color} load={v.load} /></g></g>
            <text data-k="sad" y={-TALL2 - 0.06} textAnchor="middle" fontSize=".5" style={{ display: 'none' }}>?</text>
            {v.me ? <path d={`M-.17 ${-TALL2 - 0.42}H.17L0 ${-TALL2 - 0.14}Z`} fill={v.color} stroke={INK} strokeWidth=".035" strokeLinejoin="round" /> : <text y={-TALL2 - 0.08} textAnchor="middle" fontSize=".38" fontWeight="800" fill={INK}>{COLORS[v.seat].mark}</text>}
          </g>))}</g>
      </svg>
      <div className="signs2" ref={signs}>{[...fair.zones, 'quay' as const].map((z) => <button key={z} data-zone={z} className="sign" style={{ '--z': z === 'quay' ? '#ffabc4' : ZONES[z as ZoneId].color } as React.CSSProperties} aria-pressed={target === z} onClick={() => onPick({ t: 'khu', zone: z })}><span>{z === 'quay' ? '🐱' : ZONES[z as ZoneId].icon}<em>{z === 'quay' ? ' Quầy' : ` ${ZONES[z as ZoneId].name}`}</em></span></button>)}</div>
    </div>
  )
}
/** Giỏ xách trên tay, đầy dần theo số món đã được xác nhận. */
const Trolley = ({ color, load }: { color: string; load: Walker['load'] }) => (
  <g transform="translate(176 246)"><path d="M-30 6Q0 -48 30 6" fill="none" stroke={INK} strokeWidth="7" /><path d="M-30 6Q0 -48 30 6" fill="none" stroke={color} strokeWidth="3.5" />{load.map((l, i) => <circle key={i} cx={-22 + (i % 5) * 11 + (i > 4 ? 5 : 0)} cy={i > 4 ? -8 - (i > 8 ? 9 : 0) : 2} r="8" fill={l.color} stroke={INK} strokeWidth="2" />)}<path d="M-36 4H36L28 42H-28Z" fill={color} stroke={INK} strokeWidth="2.6" strokeLinejoin="round" /><path d="M-33 17H33M-30 30H30" stroke="#fff" strokeWidth="2.4" opacity=".65" /></g>
)
