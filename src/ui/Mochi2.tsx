import { useImperativeHandle, useLayoutEffect, useRef, type Ref } from 'react'
import { INK } from '../art/base'
import { Cat, faceZone, PATCHES, type Touch } from '../engine/cat'

/** Mochi vẽ 2D: cùng màu lông và cùng bộ hành vi với bản 3D, chỉ khác cách vẽ. Gốc ở giữa bàn chân, đơn vị cảnh, y hướng xuống. */
export interface Figure {
  draw: (c: Cat, calm: boolean) => void
  root: () => SVGGElement | null
  /** Điểm chạm trong hệ của Mochi trả về vùng lông. */
  feel: (c: Cat, x: number, y: number, brush: boolean) => Touch | null
}
const CREAM = '#fff2dc', ORANGE = '#ffbd65', ROSE = '#ed839f', EAR = '#ffadad', line = { stroke: INK, strokeWidth: 0.034, strokeLinejoin: 'round', strokeLinecap: 'round' } as const
const mix = (c: Cat, sit: number, lie: number, stand: number, crouch: number) => { const p = c.pose, s = Math.max(0, 1 - p.sit - p.lie - p.crouch), n = p.sit + p.lie + p.crouch + s || 1; return (sit * p.sit + lie * p.lie + crouch * p.crouch + stand * s) / n }
/** Thân quay sang bên nào: đầu luôn đi trước. */
const way = (c: Cat) => (Math.sin(c.yaw) > 0.25 ? -1 : 1)
const n = (v: number) => v.toFixed(3)
const deg = (v: number) => (v * 180) / Math.PI
const headAt = (c: Cat) => ({ x: c.pose.lean * 0.16, y: mix(c, -1.24, -0.7, -1.12, -0.78) })

export function Mochi2({ api }: { api: Ref<Figure> }) {
  const g = useRef<SVGGElement>(null)
  useImperativeHandle(api, (): Figure => ({
    root: () => g.current,
    draw(c, calm) {
      const at = (k: string) => g.current!.querySelector<SVGElement>(`[data-k="${k}"]`)!, p = c.pose, w = way(c), walk = Math.min(1, c.speed / 1.2), st = Math.sin(c.phase * 9.5) * walk
      const breathe = calm ? 0 : Math.sin(c.phase * 2.1) * 0.012, lift = mix(c, 0, 0, 0.3, 0.12), chest = mix(c, 0.98, 0.6, 0.86, 0.56) + breathe, hip = mix(c, 0.72, 0.6, 0.84, 0.8), a1 = p.arch * 0.3 * (1 - p.archAt), a2 = p.arch * 0.34 * p.archAt
      const back = `M-.44 ${n(-lift)}Q-.54 ${n(-chest)} .02 ${n(-chest)}C.3 ${n(-chest - a1)} .5 ${n(-hip - a1 - a2)} .92 ${n(-hip - a2)}Q1.46 ${n(-hip - a2 * 0.5)} 1.38 ${n(-lift)}Z`
      at('body').setAttribute('transform', `scale(${w} 1)`)
      at('fur').setAttribute('d', back)
      at('patch').setAttribute('d', `M.36 ${n(-chest * 0.5 - hip * 0.5 - a1 * 0.7 - a2 * 0.5 + 0.03)}Q.62 ${n(-hip - a1 - a2 + 0.02)} .92 ${n(-hip - a2 + 0.02)}Q1.4 ${n(-hip - a2 * 0.5 + 0.02)} 1.36 ${n(-lift - 0.26)}Q.8 ${n(-lift - 0.42)} .36 ${n(-chest * 0.5 - hip * 0.5 + 0.03)}Z`)
      const wag = (calm ? 0 : Math.sin(c.phase * (2 + p.wag * 5))) * p.wag * 0.26, tail = `M1.28 ${n(-lift - 0.2)}C1.75 ${n(-lift - 0.05)} ${n(1.95 + wag)} ${n(-0.45 - p.curl * 0.1)} ${n(1.62 + wag * 1.5 - p.curl * 0.12)} ${n(-0.78 - p.curl * 0.32)}`
      at('tail1').setAttribute('d', tail); at('tail2').setAttribute('d', tail)
      // Chân chỉ lộ khi đứng hoặc đi; ngồi nằm thì thấy hai bàn chân trước.
      for (let i = 0; i < 4; i++) { const el = at('leg' + i), x = [-0.24, 0.16, 0.86, 1.2][i], q = (i % 2 ? st : -st) * 0.16; el.setAttribute('d', `M${n(x)} ${n(-lift - 0.12)}L${n(x + q)} -.09`); at('legc' + i).setAttribute('d', `M${n(x)} ${n(-lift - 0.12)}L${n(x + q)} -.09`); el.style.opacity = at('legc' + i).style.opacity = lift > 0.05 ? '1' : '0' }
      at('paws').style.display = lift > 0.05 ? 'none' : ''
      at('paw').setAttribute('transform', `translate(${n(-0.2 + p.paw * -0.1)} ${n(-0.07 - p.paw * 0.75)}) scale(${n(1 + p.paw * 0.25)})`)
      for (let i = 0; i < PATCHES; i++) { const s = i / (PATCHES - 1), x = 0.34 + s * 0.9, y = -(chest + (hip - chest) * Math.min(1, s * 1.4)) - a1 * (1 - s) - a2 * s + 0.14, el = at('tuft' + i); el.setAttribute('transform', `translate(${n(x)} ${n(y)})`); el.style.opacity = String(Math.min(1, Math.max(0, (1 - c.tidy[i]) * 1.35))) }
      const h = headAt(c)
      // Đầu nghiêng quanh cổ, nên má được chạm áp vào tay.
      at('head').setAttribute('transform', `translate(${n(h.x)} ${n(h.y + p.pitch * 0.14)}) rotate(${n(deg(-p.roll))} 0 .34)`)
      at('flecks').style.opacity = String(1 - c.clean)
      at('face').setAttribute('transform', `translate(${n(Math.max(-0.2, Math.min(0.2, p.yaw * 0.24)))} ${n(p.pitch * 0.24)})`)
      at('earL').setAttribute('transform', `translate(.36 -.3) rotate(${n(20 + deg(p.earL * 0.75))})`); at('earR').setAttribute('transform', `translate(-.36 -.3) rotate(${n(-20 - deg(p.earR * 0.75))})`)
      const shut = p.lid > 0.62; at('open').style.display = shut ? 'none' : ''; at('shut').style.display = shut ? '' : 'none'; at('open').setAttribute('transform', `scale(1 ${n(1 - p.lid * 0.8)})`)
      at('jaw').setAttribute('transform', `translate(0 ${n(p.chew ? Math.abs(Math.sin(c.phase * 16)) * 0.07 * p.chew : 0)})`)
    },
    feel(c, x, y, brush) {
      const h = headAt(c), r = c.pose.roll, dx = x - h.x, dy = y - (h.y + 0.34), lx = dx * Math.cos(r) - dy * Math.sin(r), ly = dx * Math.sin(r) + dy * Math.cos(r) + 0.34, u = lx / 0.575, v = -ly / 0.455
      const w = way(c), bx = x * w, onHead = u * u + v * v < 1.25 || (v > 0.4 && v < 1.9 && Math.abs(Math.abs(u) - 0.62) < 0.4)
      const top = -mix(c, 0.98, 0.6, 0.86, 0.8) - 0.4
      if (bx > 1.58 && bx < 2.05 && y > -1.35 && y < 0) return { zone: 'duoi', p: [x, -y, 0], s: 1, brush }
      if ((!onHead || brush) && bx > 0.1 && bx <= 1.58 && y > top && y < 0.05) return { zone: 'lung', p: [x, -y, 0], s: Math.max(0, Math.min(1, (bx - 0.3) / 0.95)), brush }
      if (onHead) return { zone: faceZone(u, v, 0.4, c.touching?.zone), p: [lx, -ly, 0.4], s: 0, brush }
      return bx > -0.55 && bx < 0.2 && y > -0.75 && y < 0.05 ? { zone: 'lung', p: [x, -y, 0], s: 0, brush } : null
    },
  }), [])
  return (
    <g ref={g}>
      <g data-k="body">
        <path data-k="tail1" fill="none" stroke={INK} strokeWidth=".26" strokeLinecap="round" /><path data-k="tail2" fill="none" stroke={ORANGE} strokeWidth=".195" strokeLinecap="round" />
        {[1, 3].map((i) => <g key={i}><path data-k={'leg' + i} fill="none" stroke={INK} strokeWidth=".24" strokeLinecap="round" /><path data-k={'legc' + i} fill="none" stroke="#f7e2c4" strokeWidth=".175" strokeLinecap="round" /></g>)}
        <path data-k="fur" fill={CREAM} {...line} /><path data-k="patch" fill={ORANGE} />
        {[0, 2].map((i) => <g key={i}><path data-k={'leg' + i} fill="none" stroke={INK} strokeWidth=".24" strokeLinecap="round" /><path data-k={'legc' + i} fill="none" stroke={CREAM} strokeWidth=".175" strokeLinecap="round" /></g>)}
        {Array.from({ length: PATCHES }, (_, i) => <path key={i} data-k={'tuft' + i} d="M-.07 .03L-.03 -.09L.02 .02L.07 -.07" fill="none" stroke="#c98a45" strokeWidth=".026" strokeLinecap="round" strokeLinejoin="round" />)}
        <g data-k="paws"><ellipse cx=".16" cy="-.07" rx=".17" ry=".1" fill={CREAM} {...line} /><path d="M1.02 -.02Q.8 -.42 1.12 -.42Q1.46 -.4 1.38 0H.98Q.9 -.1 1.02 -.02" fill={ORANGE} {...line} /></g><g data-k="paw"><ellipse rx=".17" ry=".1" fill={CREAM} {...line} /></g>
      </g>
      <g data-k="head">
        {(['earL', 'earR'] as const).map((k) => <g key={k} data-k={k}><path d="M-.23 .1Q-.12 -.34 0 -.4Q.12 -.34 .23 .1Z" fill={ORANGE} {...line} /><path d="M-.11 .06Q-.06 -.2 0 -.24Q.06 -.2 .11 .06Z" fill={EAR} /></g>)}
        <ellipse rx=".575" ry=".455" fill={CREAM} {...line} /><path d="M-.5 -.17Q-.4 -.44 0 -.44Q.4 -.44 .5 -.17Q.3 -.24 .16 -.1Q0 -.02 -.16 -.1Q-.3 -.24 -.5 -.17Z" fill={ORANGE} /><path d="M-.13 -.36v.12M0 -.39v.15M.13 -.36v.12" stroke="#f09a3e" strokeWidth=".045" strokeLinecap="round" />
        <g data-k="face"><g data-k="flecks" fill="#b98358"><circle cx="-.33" cy=".17" r=".042" /><circle cx=".34" cy=".17" r=".038" /></g>
          <g data-k="open">{[-1, 1].map((s) => <g key={s}><ellipse cx={s * 0.21} rx=".06" ry=".082" fill={INK} /><circle cx={s * 0.21 + 0.018} cy="-.03" r=".022" fill="#fff" /></g>)}</g>
          <g data-k="shut">{[-1, 1].map((s) => <path key={s} d={`M${s * 0.21 - 0.075} .0Q${s * 0.21} .075 ${s * 0.21 + 0.075} 0`} fill="none" {...line} strokeWidth={0.036} />)}</g>
          {[-1, 1].map((s) => <g key={s}><ellipse cx={s * 0.36} cy=".12" rx=".09" ry=".05" fill={ROSE} opacity=".75" /><path d={`M${s * 0.43} .1L${s * 0.66} .06M${s * 0.43} .15L${s * 0.65} .17`} stroke="#b99a86" strokeWidth=".016" strokeLinecap="round" /></g>)}
          <path d="M-.045 .06Q0 .04 .045 .06Q.03 .11 0 .115Q-.03 .11 -.045 .06Z" fill={INK} /><g data-k="jaw"><path d="M-.09 .15Q-.045 .2 0 .145Q.045 .2 .09 .15" fill="none" {...line} strokeWidth={0.028} /></g>
        </g>
      </g>
    </g>
  )
}

/** Một chú Mochi ngồi yên tại chỗ, tự thở và chớp mắt. */
export function sitCat() { const c = new Cat({ spots: { tham: { x: 0, z: 0, y: 0, lie: false } }, hub: { x: 0, z: 0 }, bounds: { x0: 0, x1: 0, z0: 0, z1: 0 }, posts: [] }); c.put(c.world.spots.tham, 0); c.still = true; return c }
/** Mochi trong tranh. `live` cho cử động nhẹ; không có thì là một dáng tĩnh để chụp ảnh. */
export function MochiLive({ live, calm, cat }: { live?: boolean; calm?: boolean; cat?: Cat }) {
  const fig = useRef<Figure>(null), own = useRef<Cat>(null)
  useLayoutEffect(() => {
    const c = cat ?? (own.current ??= sitCat()), draw = () => fig.current?.draw(c, !!calm || !live)
    c.tick(0.1); draw()
    if (!live) return
    const t = setInterval(() => { if (document.hidden) return; c.tick(0.1); c.events.length = 0; draw() }, calm ? 400 : 100)
    return () => clearInterval(t)
  }, [live, calm, cat])
  return <Mochi2 api={fig} />
}
