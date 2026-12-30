import { useEffect, useRef, useState } from 'react'
import { Cat, type Tool, type Zone } from '../engine/cat'
import { clamp } from '../engine/orbit'
import { play, purr } from './audio'
import { Mochi2, type Figure } from './Mochi2'
import { update } from './store'

export const TOOLS: [Tool, string, string][] = [['tay', 'Vuốt ve', '🐾'], ['luoc', 'Chải lông', '🪮'], ['khan', 'Lau mặt', '💧'], ['can-cau', 'Cần câu', '🎣'], ['banh', 'Cho ăn', '🍪']]
export const HELP: Record<Tool, string> = { tay: 'Bé vuốt trán hoặc gãi nhẹ dưới cằm Mochi nhé.', luoc: 'Kéo lược từ vai về phía đuôi nhé.', khan: 'Vuốt khăn nhẹ trên trán hoặc má để lau mặt.', 'can-cau': 'Kéo cần câu quanh Mochi.', banh: 'Chạm miệng Mochi hoặc kéo bánh tới miệng nhé.' }
export const FEEL: Record<Zone, string> = { tran: 'Mochi lim dim mắt.', 'ma-trai': 'Mochi nghiêng má trái vào tay bé.', 'ma-phai': 'Mochi nghiêng má phải vào tay bé.', cam: 'Mochi ngẩng cằm lên.', lung: 'Mochi cong lưng theo tay bé.', duoi: 'Mochi ve vẩy đuôi.' }
export function careStatus(c: Cat, tool: Tool): string {
  if (tool === 'banh') return c.mode === 'an' ? 'Mochi đang nhai bánh…' : c.treat ? 'Mochi đang ngửi bánh…' : HELP.banh
  if (tool === 'khan') return c.clean >= 1 ? 'Mặt sạch 100%. Mochi thơm tho rồi!' : `Mặt sạch ${Math.floor(c.clean * 100)}%. ${HELP.khan}`
  if (tool === 'luoc') {
    const percent = Math.floor(c.tidy.reduce((a, b) => a + b) / c.tidy.length * 100)
    return `Lông gọn ${percent}%. ${percent === 100 ? 'Chải xong rồi!' : HELP.luoc}`
  }
  return c.touching && c.stroke > 0.2 ? FEEL[c.touching.zone] : HELP[tool]
}

/** Phản hồi tại ngón tay cho cả cảnh 2D và 3D. */
export function careMark(el: HTMLSpanElement | null, tool: Tool, point?: { clientX: number; clientY: number }, zone?: Zone | null) {
  if (!el) return
  el.hidden = !point || !zone
  if (!point || !zone) return
  const box = el.parentElement!.getBoundingClientRect()
  el.style.transform = `translate3d(${point.clientX - box.left}px,${point.clientY - box.top}px,0)`
  el.dataset.tool = tool
  const icon = tool === 'luoc' ? '🪮' : tool === 'khan' ? '🫧' : '♡'
  if (el.textContent !== icon) el.textContent = icon
  const now = performance.now()
  if (now - Number(el.dataset.last ?? 0) < 100 || el.closest('.calm') || matchMedia('(prefers-reduced-motion: reduce)').matches) return
  el.dataset.last = String(now)
  const trail = document.createElement('i')
  trail.className = 'careTrail'
  trail.textContent = tool === 'luoc' ? '✦' : tool === 'khan' ? '○' : '♥'
  trail.style.left = point.clientX - box.left + 'px'
  trail.style.top = point.clientY - box.top + 'px'
  trail.style.color = tool === 'luoc' ? '#ffa332' : tool === 'khan' ? '#48bded' : '#fa6b99'
  el.parentElement!.append(trail)
  const fade = trail.animate([{transform:'translate(-50%,-30%) scale(.5)'}, {transform:`translate(${Math.sin(now / 110) * 24}px,-54px) scale(1.2)`,opacity:0}], {duration:560,easing:'ease-out'})
  fade.onfinish = fade.oncancel = () => trail.remove()
}
/** Bộ lông giữ nguyên giữa các lần ghé chơi. */
let faceClean = 0
let fur = [0.45, 0.25, 0.5, 0.3, 0.55, 0.35]
/** Độ lệch dọc của mỗi đơn vị chiều sâu trên mặt sàn. */
const DEEP = 0.42

/** Góc chơi gần với Mochi trong tranh 2D: vuốt, chải, bóng, cần câu và bánh, dùng chung bộ hành vi với bản 3D. */
export function CatNook({ calm, onClose }: { calm: boolean; onClose: () => void }) {
  const svg = useRef<SVGSVGElement>(null), fig = useRef<Figure>(null), body = useRef<SVGGElement>(null), ball = useRef<SVGGElement>(null), toy = useRef<SVGGElement>(null), hearts = useRef<HTMLDivElement>(null)
  const [tool, setTool] = useState<Tool>('tay'), [say, setSay] = useState(''), toolRef = useRef(tool), held = useRef<{ id: number; what: 'cat' | 'ball' | 'toy'; x: number; y: number; t: number; vx: number; vz: number } | null>(null)
  const guide = useRef<SVGGElement>(null), cat = useRef<Cat>(null), mark = useRef<HTMLSpanElement>(null)
  if (!cat.current) { const c = new Cat({ spots: { tham: { x: -0.4, z: 0, y: 0, lie: false } }, hub: { x: 0, z: 0 }, bounds: { x0: -1.9, x1: 1.5, z0: -0.7, z1: 0.9 }, posts: [] }); c.put(c.world.spots.tham, 0); c.tidy = [...fur]; c.clean = faceClean; Object.assign(c.ball, { x: -1.75, z: 0.7 }); cat.current = c }
  toolRef.current = tool
  useEffect(() => { setSay(HELP[tool]); const c = cat.current!; c.feather = null; c.treat = null; if (toy.current) toy.current.style.display = 'none' }, [tool])
  useEffect(() => {
    let raf = 0, prev = performance.now()
    const c = cat.current!, loop = (t: number) => {
      raf = requestAnimationFrame(loop)
      const dt = Math.min(64, t - prev); prev = t
      if (document.hidden) return
      c.tick(dt / 1000); purr(c.purr)
      fig.current?.draw(c, calm); body.current?.setAttribute('transform', `translate(${c.x.toFixed(3)} ${(c.z * DEEP - c.y).toFixed(3)})`)
      if (guide.current) {
        const k = toolRef.current, side = Math.sin(c.yaw) > 0.25 ? -1 : 1
        guide.current.style.display = held.current || c.busy || c.treat || k === 'can-cau' ? 'none' : ''
        const [x, y] = k === 'luoc' ? [0.86 * side, -0.68] : k === 'banh' ? [0, -1.03] : k === 'khan' ? [0.35, -1.1] : [0, -1.56]
        guide.current.setAttribute('transform', `translate(${c.x + x} ${c.z * DEEP - c.y + y})`)
      }
      ball.current?.setAttribute('transform', `translate(${c.ball.x.toFixed(3)} ${(c.ball.z * DEEP - c.ball.y).toFixed(3)}) rotate(${((c.ball.spin * 60) % 360).toFixed(1)})`)
      for (const e of c.events.splice(0)) {
        if (e === 'tim') { update((s) => ({ studio: { ...s.studio, hearts: s.studio.hearts + 1 } })); setSay('Mochi thích lắm! ♥'); play('tap'); rise() }
        if (e === 'an') { setSay('Nhồm nhoàm… Ngon quá!'); play('tap'); rise(); if (toy.current) toy.current.style.display = 'none' }
        if (e === 'day') play('tap')
      }
      if (toolRef.current === 'banh' && toy.current) {
        const treat = c.treat
        toy.current.style.display = treat ? '' : 'none'
        if (treat && !held.current) toy.current.setAttribute('transform', `translate(${c.x} ${c.z * DEEP - c.y - 1})`)
      }
    }
    raf = requestAnimationFrame(loop)
    const say2 = setInterval(() => { if (['luoc','khan'].includes(toolRef.current) || held.current || c.treat || c.mode === 'an') setSay(careStatus(c, toolRef.current)) }, 250)
    return () => { cancelAnimationFrame(raf); clearInterval(say2); purr(0); fur = [...c.tidy]; faceClean = c.clean }
  }, [calm])
  function rise() {
    const c = cat.current!, box = hearts.current, m = svg.current?.getScreenCTM()
    if (!box || !m) return
    const o = box.getBoundingClientRect(), el = document.createElement('i')
    el.textContent = '♥'; el.style.cssText = `left:${m.a * c.x + m.e - o.left}px;top:${m.d * (c.z * DEEP - 1.9) + m.f - o.top}px;color:#ff6f97;font-size:34px`; box.append(el)
    const a = el.animate(calm ? [{ opacity: 1 }, { opacity: 0 }] : [{ transform: 'translate(-50%,0) scale(.4)', opacity: 1 }, { transform: 'translate(-30%,-90px) scale(1.2)', opacity: 0 }], { duration: 1200, easing: 'ease-out' }); a.onfinish = a.oncancel = () => el.remove()
  }
  const at = (e: { clientX: number; clientY: number }) => { const m = svg.current!.getScreenCTM()!; return { x: (e.clientX - m.e) / m.a, y: (e.clientY - m.f) / m.d } }
  function act(e: { clientX: number; clientY: number }) {
    const h = held.current!, c = cat.current!, q = at(e), now = performance.now(), b = c.world.bounds
    if (h.what === 'cat') {
      const mode = toolRef.current
      const hit = fig.current!.feel(c, q.x - c.x, q.y - (c.z * DEEP - c.y), mode === 'luoc')
      const contact = hit && (mode === 'luoc' && hit.zone !== 'lung' || mode === 'khan' && ['lung', 'duoi'].includes(hit.zone)) ? null : hit
      c.feel(contact ? { ...contact, wipe: mode === 'khan' } : null)
      careMark(mark.current, mode, e, contact?.zone)
    }
    else if (h.what === 'ball') { const k = 1000 / Math.max(6, now - h.t), x = clamp(q.x, b.x0, b.x1), z = clamp((q.y + 0.26) / DEEP, b.z0, b.z1); h.vx = h.vx * 0.5 + (x - c.ball.x) * k * 0.5; h.vz = h.vz * 0.5 + (z - c.ball.z) * k * 0.5; Object.assign(c.ball, { x, z, vx: 0, vz: 0, held: true }) }
    else {
      toy.current!.style.display = ''; toy.current!.setAttribute('transform', `translate(${q.x.toFixed(3)} ${q.y.toFixed(3)})`)
      if (toolRef.current === 'banh') { if (c.busy) { toy.current!.style.display = 'none'; return } const m = c.mouth(); c.treat = Math.hypot(q.x - c.x, q.y - c.z * DEEP + c.y + 1) < 0.46 ? m : [q.x, clamp(c.z * DEEP - q.y - 0.18, 0.15, 2.4), m[2]] } else c.feather = [clamp(q.x, b.x0, b.x1), clamp(0.6 - q.y, 0.3, 2), 0.9]
    }
    h.t = now
  }
  const end = (e: React.PointerEvent) => {
    const h = held.current, c = cat.current!
    if (!h || h.id !== e.pointerId) return
    held.current = null; careMark(mark.current, toolRef.current); c.feel(null); c.feather = null; c.releaseTreat(e.type === 'pointercancel'); if (toy.current && !c.treat) toy.current.style.display = 'none'
    if (h.what === 'ball') { const still = performance.now() - h.t > 120, moved = Math.hypot(h.vx, h.vz) > 0.1, a = Math.random() * 6.28, v = Math.hypot(h.vx, h.vz), k = v > 6 ? 6 / v : 1; c.ball.held = false; c.ball.vx = !moved ? Math.sin(a) * 1.6 : still ? 0 : h.vx * k; c.ball.vz = !moved ? Math.cos(a) * 1.6 : still ? 0 : h.vz * k }
  }
  return (
    <section className="nook2" aria-label="Chơi với Mochi">
      <svg ref={svg} viewBox="-2.7 -3.1 5.4 4.7" role="img" aria-label="Mochi vẽ 2D, vuốt trán, má, cằm hoặc lưng"
        onPointerDown={(e) => { if (held.current || e.button) return; const c = cat.current!, q = at(e), onBall = Math.hypot(q.x - c.ball.x, q.y - (c.ball.z * DEEP - c.ball.y)) < 0.42, what = tool === 'can-cau' || tool === 'banh' ? 'toy' : onBall ? 'ball' : 'cat'; e.currentTarget.setPointerCapture(e.pointerId); held.current = { id: e.pointerId, what, x: q.x, y: q.y, t: performance.now(), vx: 0, vz: 0 }; act(e) }}
        onPointerMove={(e) => { if (held.current?.id === e.pointerId) act(e) }} onPointerUp={end} onPointerCancel={end}>
        <rect x="-20" y="-20" width="40" height="19.4" fill="#ffeef0" /><rect x="-20" y="-.6" width="40" height="20" fill="#f7dfc6" /><rect x="-20" y="-.72" width="40" height=".16" fill="#fffaf2" stroke="#6B3F58" strokeWidth=".02" />
        {[-2.2, -0.9, 0.5, 1.9].map((x, i) => <path key={x} d="M0 .1C-.2 -.03 -.16 -.16 -.08 -.16 -.03 -.16 0 -.11 0 -.11S.03 -.16 .08 -.16C.16 -.16 .2 -.03 0 .1Z" transform={`translate(${x} ${i % 2 ? -2.5 : -1.7}) scale(1.5)`} fill="#ffd3dd" />)}
        <ellipse cx="0" cy=".12" rx="2.45" ry=".62" fill="#e4d8ff" stroke="#6B3F58" strokeWidth=".03" /><ellipse cx="0" cy=".12" rx="2.25" ry=".5" fill="none" stroke="#fff" strokeWidth=".04" strokeDasharray=".14 .14" />
        <g ref={body}><ellipse cx=".3" cy="0" rx="1.25" ry=".13" fill="#6b3f58" opacity=".18" /><Mochi2 api={fig} /></g>
        <g ref={guide} pointerEvents="none" aria-hidden="true"><circle className="careRing" r=".15" stroke="white" strokeWidth=".04" fill="#fc93b543" /><circle r=".045" fill="#b44572" stroke="white" strokeWidth=".018" /></g>
        <g ref={ball} data-ball><circle r=".26" fill="#ffcf7a" stroke="#6B3F58" strokeWidth=".03" /><path d="M-.25 -.05Q0 .1 .25 -.05M-.05 -.25Q.1 0 -.05 .25" fill="none" stroke="#ff8cae" strokeWidth=".06" /></g>
        <g ref={toy} style={{ display: 'none', pointerEvents: 'none' }}>{tool === 'banh' ? <><path d="M0 -.22L.07 -.08L.22 -.07L.1 .03L.14 .18L0 .1L-.14 .18L-.1 .03L-.22 -.07L-.07 -.08Z" fill="#e8a86a" stroke="#6B3F58" strokeWidth=".025" strokeLinejoin="round" /><circle r=".05" cy=".01" fill="#ff8cae" /></> : <><path d="M0 0L.9 -2.4" stroke="#c99b66" strokeWidth=".05" />{[['#ff8cae', -24], ['#ffcf7a', 0], ['#a8e5d3', 24]].map(([c, r]) => <ellipse key={c} rx=".08" ry=".27" cy=".22" fill={c as string} stroke="#6B3F58" strokeWidth=".02" transform={`rotate(${r})`} />)}<circle r=".11" fill="#fff0de" stroke="#6B3F58" strokeWidth=".025" /></>}</g>
      </svg>
      <span className="careMark" ref={mark} hidden aria-hidden="true" />
      <div className="party2" ref={hearts} aria-hidden="true" />
      <div className="catBar"><CareHint say={say} />{tool === 'banh' && <div><button onClick={() => { const c = cat.current!; if (c.offerTreat()) setSay(careStatus(c, 'banh')) }}>Đưa bánh</button></div>}<div>{TOOLS.map(([k, name, mark]) => <button key={k} aria-pressed={tool === k} onClick={() => setTool(k)}><i aria-hidden="true">{mark}</i>{name}</button>)}<button className="leave" onClick={onClose}>Xong</button></div></div>
    </section>
  )
}

export function CareHint({ say }: { say: string }) {
  const percent = say.match(/^(?:Lông gọn|Mặt sạch) (\d+)%/)
  return <p aria-live="polite">{say}
    {percent && <progress aria-label="Tiến độ chăm sóc" value={Number(percent[1])} max={100} />}
  </p>
}
