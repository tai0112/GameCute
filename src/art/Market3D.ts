import * as T from 'three'
import { NODES, walkAt, ZONES, type Fair, type Place, type Trip } from '../../shared/market'
import { GOODS } from './goods'
import { makeMochi } from './mochi'
import type { Finish, Geo } from './models'
import { makeKit, Pace, Pile, Soft } from './three'

export interface Walker { seat: number; color: string; trip: Trip; me: boolean }
const TILT = 0.92, STAND_W = 2.5
/** Tâm quầy hàng, nằm sát chỗ đứng của khu. */
const stand = (z: Place) => { const [x, y] = NODES[z]; return { x: Math.sign(x) * (Math.abs(x) + 1.65), z: y - 0.25 } }

/** Chợ nhìn từ trên cao, máy quay cố định. Người đi được nội suy ngay trên máy từ hành trình của máy chủ. */
export function createMarket(canvas: HTMLCanvasElement, now: () => number, events: { onDraw: () => void; onLost: () => void; onLayout: () => void }) {
  const renderer = new T.WebGLRenderer({ canvas, antialias: true })
  renderer.toneMapping = T.NoToneMapping
  const pace = new Pace(() => renderer.setPixelRatio(pace.dpr))
  renderer.setPixelRatio(pace.dpr)
  const kit = makeKit(), scene = new T.Scene(), camera = new T.OrthographicCamera(-5, 5, 5, -5, 0.1, 80)
  scene.background = new T.Color('#e4f5e6')
  const M = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler(), P = new T.Vector3(), S = new T.Vector3(), B = new T.Matrix4(), L = new T.Matrix4()
  const mat = (x: number, y: number, z: number, w: number, h: number, d: number, rx = 0, rz = 0) => M.compose(P.set(x, y, z), Q.setFromEuler(E.set(rx, 0, rz)), S.set(w, h, d))
  const room = { ball: 260, bead: 160, slab: 60, box: 260, tube: 260, cone: 90, heart: 160, star: 130, slant: 0 }
  // Hàng và quầy chỉ ghi một lần cho mỗi sơ đồ; người đi ghi mỗi khung.
  const still = new Pile(kit, scene, room), busy = new Pile(kit, scene, { ball: 24, tube: 12, cone: 8, heart: 8, bead: 24 })
  const ground = new Soft(scene, 90, 0), shade = new Soft(scene, 8, 1)
  const mochi = makeMochi(kit, scene)
  let zones: Place[] = [], walkers: Walker[] = [], calm = false, light = false, cheer = -5000, frame = 0, last = 0, prev = 0, lost = false, drawn = false, W = 1, H = 1, depth = 11, mid = 0.8

  function lay(f: Fair) {
    zones = [...f.zones]
    const rows = zones.length / 2, back = Math.min(...zones.map((z) => NODES[z][1])) - 2.2
    depth = 6.6 - back; mid = (6.6 + back) / 2
    still.begin(); ground.begin()
    const put = (g: Geo, c: string, x: number, y: number, z: number, w: number, h: number, d: number, fin: Finish = 'gloss', rx = 0, rz = 0) => still.add(g, mat(x, y, z, w, h, d, rx, rz), c, fin)
    put('slab', '#dff0d8', 0, -0.35, mid, 60, 0.2, 60, 'matte')
    put('box', '#fff3e4', 0, -0.2, mid + 0.1, 9.6, 0.36, depth + 0.6, 'matte')
    // Lối đi giữa thông thoáng và các nhánh vào khu.
    put('slab', '#ffe0cf', 0, -0.01, (back + 7.4) / 2, 1.5, 0.05, 7.2 - back, 'matte')
    for (const z of zones) { const [x, y] = NODES[z]; put('slab', '#ffe9dc', x / 2 + Math.sign(x) * 0.3, -0.01, y, 1.6, 0.045, 1.2, 'matte') }
    put('slab', '#ffe9dc', -1.6, -0.01, 4.5, 3.2, 0.045, 1.2, 'matte')
    for (const zone of f.zones) {
      const { x, z } = stand(zone), color = ZONES[zone].color, goods = f.shelves[zone]!, cols = goods.length > 4 ? 3 : 2
      ground.add('blob', mat(x, 0.02, z + 0.1, STAND_W * 1.35, 2.7, 1, -Math.PI / 2), '#8a5a4e', 0.35)
      put('box', '#ffeedd', x, 0.36, z, STAND_W, 0.72, 1.5); put('box', color, x, 0.36, z + 0.76, STAND_W - 0.2, 0.5, 0.08)
      put('box', '#fff8ef', x, 0.74, z + 0.3, STAND_W + 0.06, 0.08, 0.95); put('box', '#ffeedd', x, 0.95, z - 0.45, STAND_W, 0.6, 0.62); put('box', '#fff8ef', x, 1.27, z - 0.45, STAND_W + 0.06, 0.08, 0.7)
      // Mái sọc thấp phía sau, không che hàng.
      for (let i = 0; i < 6; i++) put('ball', i % 2 ? '#fffaf4' : color, x + (i - 2.5) * 0.42, 1.52, z - 0.95, 0.46, 0.34, 0.6)
      for (const q of [-1, 1]) put('tube', '#f3c069', x + q * 1.16, 0.8, z - 0.95, 0.08, 1.6, 0.08, 'metal')
      goods.forEach((sku, i) => {
        const g = GOODS.get(sku)!, row = Math.floor(i / cols), k = 0.68 / Math.max(0.8, g.w)
        B.compose(P.set(x + (i % cols - (cols - 1) / 2) * (STAND_W / cols), row ? 0.79 : 1.31, row ? z + 0.36 : z - 0.42), Q.identity(), S.setScalar(k))
        for (const p of g.parts) still.add(p.geo, L.multiplyMatrices(B, mat(p.at[0], p.at[1], p.at[2], ...p.size, p.rx, p.rz)), p.color, p.finish)
      })
    }
    // Quầy thu ngân ở dưới giữa, cửa vào bên trái.
    ground.add('blob', mat(0, 0.02, 6, 4, 1.9, 1, -Math.PI / 2), '#8a5a4e', 0.35)
    put('box', '#ffd3de', 0, 0.42, 6, 3, 0.84, 0.95); put('box', '#fff8ef', 0, 0.88, 6, 3.16, 0.12, 1.1); put('heart', '#ff7fa5', 0, 0.4, 6.5, 0.5, 0.5, 0.1); put('box', '#c9b3f5', -0.95, 1.14, 5.95, 0.6, 0.44, 0.5); put('box', '#fffaf4', -0.95, 1.42, 5.9, 0.5, 0.3, 0.1); put('tube', '#f3c069', 1.2, 1.0, 6.1, 0.3, 0.14, 0.3, 'metal')
    put('box', '#ffc77a', -4.1, 0.7, 5.4, 0.2, 1.5, 1.7); put('box', '#fff6e8', -3.98, 0.62, 5.4, 0.08, 1.1, 1.2)
    ground.add('panel', mat(-3.2, 0.03, 5.4, 1.3, 1.3, 1, -Math.PI / 2), '#ff9dbb', 0.5)
    for (let i = 0; i <= rows; i++) for (const s of [-1, 1]) { const z = back + 0.6 + i * 2.8, x = s * 4.55; put('tube', '#f3dcb8', x, 0.16, z, 0.42, 0.32, 0.42); put('ball', '#8fd0a0', x, 0.55, z, 0.62, 0.66, 0.62); put('bead', '#ff9dbb', x + 0.1, 0.8, z + 0.2, 0.14, 0.14, 0.14) }
    still.end(); ground.end()
    mochi.group.position.set(0.35, 0.94, 5.95); mochi.group.scale.setScalar(0.72)
    resize(); request()
  }
  function resize() {
    W = canvas.clientWidth; H = canvas.clientHeight
    if (!W || !H) return
    renderer.setSize(W, H, false)
    const tall = depth * Math.sin(TILT) + 1.6, wide = 9.9, span = Math.max(tall, wide / (W / H))
    camera.top = span / 2; camera.bottom = -span / 2; camera.right = (span * W) / H / 2; camera.left = -camera.right
    camera.position.set(0, Math.sin(TILT) * 30, mid + Math.cos(TILT) * 30); camera.lookAt(0, 0.45, mid); camera.updateProjectionMatrix(); camera.updateMatrixWorld()
    events.onLayout()
    if (!lost) { cancelAnimationFrame(frame); frame = 0; draw(performance.now()) }
  }
  const observer = new ResizeObserver(resize)
  observer.observe(canvas)
  const request = () => { if (!frame && !document.hidden && !lost) frame = requestAnimationFrame(draw) }
  const wake = () => { last = 0; if (document.hidden) { cancelAnimationFrame(frame); frame = 0 } else request() }
  const onLost = (e: Event) => { e.preventDefault(); lost = true; events.onLost() }, onBack = () => { lost = false; request() }
  document.addEventListener('visibilitychange', wake); canvas.addEventListener('webglcontextlost', onLost); canvas.addEventListener('webglcontextrestored', onBack)

  function draw(t: number) {
    frame = 0
    if (lost || !zones.length) return
    if (last) pace.add(t - last)
    last = t
    const at = now(), local = performance.now(), going = walkers.some((w) => w.trip.end > at)
    if ((light || pace.level === 3 || (!going && local - cheer > 900)) && t - prev < 30) { request(); return }
    prev = t
    busy.begin(); shade.begin()
    walkers.forEach((w, i) => {
      const { at: [x, z] } = walkAt(w.trip, at), moving = w.trip.end > at, hop = moving && !calm ? Math.abs(Math.sin(local * 0.012 + i)) * 0.12 : 0
      // Đứng cùng chỗ thì xếp lệch nhau một chút, không ai chắn ai.
      const o = moving ? 0 : (i - (walkers.length - 1) / 2) * 0.42, k = w.me ? 1 : 0.72, X = x + o, Z = z + (w.me ? 0.15 : -0.05)
      shade.add('blob', mat(X, 0.05, Z, 0.75 * k, 0.6 * k, 1, -Math.PI / 2), '#6b3f58', 0.45)
      if (w.me) shade.add('ring', mat(X, 0.05, Z, 0.95, 0.95, 1, -Math.PI / 2), w.color, 0.9)
      const put = (g: Geo, c: string, dx: number, y: number, dz: number, a: number, b: number, d: number) => busy.add(g, mat(X + dx * k, hop + y * k, Z + dz * k, a * k, b * k, d * k), c, 'gloss')
      put('cone', w.color, 0, 0.32, 0, 0.56, 0.62, 0.5); put('ball', '#fff0dc', 0, 0.78, 0, 0.56, 0.5, 0.5); for (const s of [-1, 1]) { put('ball', w.color, s * 0.17, 1.02, 0, 0.17, 0.26, 0.12); put('bead', '#4d2f45', s * 0.11, 0.8, 0.24, 0.07, 0.09, 0.05) }
      put('heart', '#ffffff', 0, 0.36, 0.24, 0.2, 0.2, 0.07)
    })
    busy.end(); shade.end()
    const jump = mochi.live(local, calm, 0, cheer)
    mochi.group.position.y = 0.94 + jump * 0.45
    renderer.render(scene, camera)
    if (!drawn) { drawn = true; events.onDraw() }
    if (!calm || going) request(); else last = 0
  }
  return {
    lay,
    set(w: Walker[], c: boolean, l: boolean) { walkers = w; calm = c; light = l; request() },
    cheer() { cheer = performance.now(); request() },
    /** Chỗ đặt biển tên của một khu trên khung vẽ. */
    locate(z: Place) { const p = z === 'quay' ? P.set(0, 0.2, 6.75) : z === 'cua' ? P.set(-3.4, 1.5, 5.2) : P.set(stand(z).x, 0.2, stand(z).z + 1.08); p.project(camera); return { x: ((p.x + 1) / 2) * W, y: ((1 - p.y) / 2) * H } },
    stats: () => pace.stats(renderer),
    dispose() {
      observer.disconnect(); cancelAnimationFrame(frame); lost = true
      document.removeEventListener('visibilitychange', wake); canvas.removeEventListener('webglcontextlost', onLost); canvas.removeEventListener('webglcontextrestored', onBack)
      still.dispose(); busy.dispose(); ground.dispose(); shade.dispose(); mochi.dispose(); kit.dispose(); renderer.dispose()
      setTimeout(() => { if (!canvas.isConnected) renderer.forceContextLoss() })
    },
  }
}
export type Market = ReturnType<typeof createMarket>
