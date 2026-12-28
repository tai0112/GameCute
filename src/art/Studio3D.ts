import * as T from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { COSMETIC, TONES } from '../data/cosmetics'
import { CAP, type Board } from '../engine/studio'

export interface View {
  board: Board
  focus: number
  angle: number
  calm: boolean
  hint: number[]
  pet: number
  look: number
}
export function createRoom(canvas: HTMLCanvasElement, size: number, chapter: number) {
  const renderer = new T.WebGLRenderer({ canvas, antialias: true })
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75))
  const scene = new T.Scene(),
    camera = new T.OrthographicCamera(-5, 5, 5, -5, 0.1, 100)
  const palette = [
    '#ffd5d6',
    '#e0ceff',
    '#ffe0bf',
    '#ffc4d7',
    '#b6ece4',
    '#ffbed0',
    '#c3ddf7',
    '#ffdfac',
    '#d2caff',
    '#d2b9eb',
  ]
  const accent = palette[chapter]
  scene.background = new T.Color(accent)
  scene.add(new T.HemisphereLight(0xfffaff, 0xffdddd, 1.75))
  const sun = new T.DirectionalLight(0xfff6f0, 2.05)
  sun.position.set(-5, 8, 6)
  scene.add(sun)
  const ball = new T.SphereGeometry(0.5, 20, 14),
    box = new RoundedBoxGeometry(1, 1, 1, 2, 0.09),
    tube = new T.CylinderGeometry(0.5, 0.5, 1, 24)
  const materials = new Map<string, T.MeshStandardMaterial>()
  function mat(color: string) {
    if (!materials.has(color)) materials.set(color, new T.MeshStandardMaterial({ color, roughness: 0.38 }))
    return materials.get(color)!
  }
  function part(
    parent: T.Object3D,
    color: string,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    geo: T.BufferGeometry = ball,
  ) {
    const m = new T.Mesh(geo, mat(color))
    m.position.set(x, y, z)
    m.scale.set(w, h, d)
    parent.add(m)
    return m
  }
  const cream = '#fff2dc',
    rose = '#ed839f',
    gold = '#ffbd65',
    ink = '#512e45',
    white = '#fffff7'
  const width = size * 6.6 + 3
  part(scene, accent, 0, 4, -1.3, width, 12, 0.25, box)
  for (let x = -width / 2; x < width / 2; x += 0.65) part(scene, '#fff2ed', x, 4, -1.16, 0.08, 12, 0.04, box)
  for (const sign of [-1, 1]) {
    part(scene, cream, (sign * width) / 2, 3, 2, 0.22, 10, 6.7, box)
    for (let j = 0; j < 6; j++)
      part(
        scene,
        j % 2 ? gold : white,
        sign * (width / 2 - 0.65),
        1 + j,
        -0.98,
        0.31,
        0.31,
        0.13,
        box,
      ).rotation.z = 0.78
  }
  for (let i = 0; i < 14; i++)
    part(scene, i % 2 ? '#ffcfae' : '#ffdbbf', 0, -0.15, i * 0.72 - 1, width, 0.25, 0.72, box)
  const targets: T.Mesh[] = [],
    pads: T.Mesh[] = [],
    goods = new Map<number, T.Group>()
  const center = (i: number) => (i - (size - 1) / 2) * 6.6
  for (let k = 0; k < size; k++) {
    const x = center(k)
    part(scene, '#cb859c', x, 2.87, -0.77, 6.38, 5.68, 0.46, box)
    for (let i = -4; i <= 4; i++) part(scene, cream, x + i * 0.69, 5.64, -0.23, 0.86, 0.74, 1.24)
    for (const dx of [-3.05, 3.05]) part(scene, cream, x + dx, 2.93, 0, 0.23, 5.65, 1.16, box)
    for (let j = 0; j < 5; j++) part(scene, cream, x, 0.25 + j * 1.32, 0, 6.23, 0.16, 1.28, box)
    for (let j = 0; j < CAP; j++) {
      const i = k * CAP + j,
        X = x + ((j % 6) - 2.5) * 0.96,
        Y = 4.3 - Math.floor(j / 6) * 1.32
      const p = part(scene, '#ffe0dc', X, Y + 0.57, -0.49, 0.91, 1.14, 0.1, box)
      pads.push(p)
      const hit = part(scene, white, X, Y + 0.56, 0.03, 0.96, 1.29, 0.05, box)
      hit.visible = false
      hit.userData.index = i
      targets.push(hit)
    }
  }
  function bottle(id: string) {
    const m = COSMETIC.get(id)!,
      c = TONES[m.tone].hex,
      g = new T.Group()
    const w = m.w / 78 + 0.08,
      h = m.h / 110
    part(g, '#d89c91', 0, 0.015, 0, w + 0.12, 0.035, 0.54)
    if (m.kind === 'mat' || m.kind === 'phan') {
      part(g, c, 0, 0.34, 0, w, 0.66, 0.22, m.kind === 'mat' ? box : tube).rotation.x =
        m.kind === 'mat' ? 0 : Math.PI / 2
      if (m.kind === 'phan') {
        g.children[1].scale.set(w, 0.22, 0.66)
        part(g, cream, 0, 0.34, 0.12, 0.55, 0.04, 0.55, tube).rotation.x = Math.PI / 2
        part(g, c, 0, 0.34, 0.15, 0.47, 0.04, 0.47, tube).rotation.x = Math.PI / 2
      } else {
        for (let row = 0; row < 2; row++)
          for (let col = 0; col < 3; col++)
            part(
              g,
              [rose, cream, gold, '#dfbaff', '#ffeded', '#995b66'][row * 3 + col],
              (col - 1) * 0.22,
              0.25 + row * 0.23,
              0.12,
              0.18,
              0.18,
              0.04,
              box,
            )
      }
      part(g, gold, 0, 0.68, 0, 0.24, 0.08, 0.16, box)
      return g
    }
    if (m.kind === 'son') {
      part(g, c, 0, 0.26, 0, 0.42, 0.49, 0.42, tube)
      part(g, gold, 0, 0.52, 0, 0.43, 0.08, 0.43, tube)
      part(g, cream, 0, 0.63, 0, 0.32, 0.18, 0.32, tube)
      part(g, m.tone === 'do' ? '#c62d4a' : '#f1517b', 0, 0.82, 0, 0.26, 0.37, 0.26, tube)
      part(g, rose, 0, 0.99, 0, 0.27, 0.12, 0.27).rotation.z = 0.42
      part(g, white, 0, 0.26, 0.21, 0.14, 0.14, 0.04, box).rotation.z = 0.78
      return g
    }
    const body = m.kind === 'nuochoa' ? ball : tube
    part(g, c, 0, h / 2 + 0.02, 0, w, h, 0.42, body)
    part(g, gold, 0, h + 0.02, 0, w * 0.83, 0.07, 0.38, tube)
    part(g, cream, 0, h + 0.13, 0, w * 0.76, 0.18, 0.34, box)
    part(g, white, 0, h * 0.51, 0.2, w * 0.72, h * 0.38, 0.04, box)
    part(g, rose, 0, h * 0.51, 0.23, 0.11, 0.11, 0.03, box).rotation.z = 0.78
    if (m.topper === 'tho' || m.topper === 'no' || m.topper === 'tim') {
      for (const sign of [-1, 1])
        part(g, c, sign * 0.084, h + 0.26, 0, 0.15, m.topper === 'tho' ? 0.29 : 0.18, 0.14).rotation.z =
          -sign * 0.42
    } else part(g, c, 0, h + 0.24, 0, 0.19, 0.16, 0.17, m.topper === 'tron' ? ball : box).rotation.z = 0.78
    return g
  }
  // Combine repeated bottle parts by geometry. Rebuild only while a piece is moving.
  const batches = new Map(
    [ball, box, tube].map((geometry) => {
      const batch = new T.InstancedMesh(geometry, mat(white), CAP * size * 10)
      batch.count = 0
      batch.frustumCulled = false
      scene.add(batch)
      return [geometry as T.BufferGeometry, batch] as const
    }),
  )
  let dirty = true
  function syncBottles() {
    for (const batch of batches.values()) batch.count = 0
    for (const g of goods.values()) {
      g.updateMatrixWorld()
      for (const piece of g.children) {
        if (!(piece instanceof T.Mesh)) continue
        const batch = batches.get(piece.geometry)!
        batch.setMatrixAt(batch.count, piece.matrixWorld)
        batch.setColorAt(batch.count++, piece.material.color)
      }
    }
    for (const batch of batches.values()) {
      batch.instanceMatrix.needsUpdate = true
      if (batch.instanceColor) batch.instanceColor.needsUpdate = true
    }
    dirty = false
  }
  const cat = new T.Group(),
    head = new T.Group(),
    tail = new T.Group()
  scene.add(cat)
  cat.add(head, tail)
  head.position.set(0, 0.86, 0)
  tail.position.set(0.23, 0.18, -0.12)
  part(cat, accent, 0, 0.01, 0, 3.1, 0.08, 1.75)
  part(cat, cream, 0, 0.38, 0, 0.77, 0.77, 0.63)
  part(cat, rose, 0, 0.58, 0, 0.77, 0.15, 0.66)
  part(cat, gold, 0, 0.5, 0.35, 0.17, 0.17, 0.15)
  part(head, cream, 0, 0, 0, 1.15, 0.91, 0.89)
  for (const s of [-1, 1]) {
    part(
      tail,
      s === 1 ? gold : cream,
      s === 1 ? 0.6 : 0.3,
      s === 1 ? 0.32 : 0.1,
      0,
      0.24,
      0.56,
      0.25,
    ).rotation.z = s === 1 ? -0.32 : -1.32
    part(head, gold, s * 0.37, 0.32, 0, 0.38, 0.61, 0.36, box).rotation.z = s * 0.55
    part(head, '#ffadad', s * 0.38, 0.38, 0.18, 0.19, 0.29, 0.09, box).rotation.z = s * 0.55
    part(head, ink, s * 0.204, 0, 0.419, 0.106, 0.142, 0.076)
    part(head, white, s * 0.19, 0.03, 0.454, 0.038, 0.04, 0.03)
    part(head, rose, s * 0.309, -0.095, 0.365, 0.15, 0.065, 0.06)
    part(head, white, s * 0.076, -0.12, 0.43, 0.19, 0.14, 0.08)
    part(cat, cream, s * 0.23, 0.14, 0.22, 0.33, 0.26, 0.35)
  }
  part(head, ink, 0, -0.079, 0.485, 0.09, 0.065, 0.044)
  const petHit = part(cat, white, 0, 0.7, 0, 1.55, 1.55, 1.15, box)
  petHit.visible = false
  petHit.userData.index = -1
  targets.push(petHit)
  const ray = new T.Raycaster()
  function pick(x: number, y: number) {
    const r = canvas.getBoundingClientRect()
    ray.setFromCamera(
      new T.Vector2(((x - r.left) * 2) / r.width - 1, 1 - ((y - r.top) * 2) / r.height),
      camera,
    )
    return ray.intersectObjects(targets, false)[0]?.object.userData.index as number | undefined
  }
  let state: View,
    aspect = 1,
    frame = 0,
    prev = 0,
    focus = 0,
    yaw = 0,
    span = 8,
    petAt = -5000
  const observer = new ResizeObserver(() => {
    const w = canvas.clientWidth,
      h = canvas.clientHeight
    if (!w || !h) return
    renderer.setSize(w, h, false)
    aspect = w / h
    request()
  })
  observer.observe(canvas)
  function request() {
    if (!frame) frame = requestAnimationFrame(draw)
  }
  function draw(t: number) {
    frame = 0
    if (!state) return
    const dt = Math.min(64, t - prev)
    prev = t
    const smooth = state.calm ? 1 : 1 - Math.exp(-dt / 95)
    const x = state.focus < 0 ? 0 : center(state.focus)
    const height = Math.max(8.25, (state.focus < 0 ? width : 7.15) / aspect)
    focus += (x - focus) * smooth
    span += (height - span) * smooth
    yaw += (state.angle - yaw) * smooth
    camera.left = (-span * aspect) / 2
    camera.right = -camera.left
    camera.top = span / 2
    camera.bottom = -span / 2
    camera.position.set(focus + Math.sin(yaw) * 20, 8.55, Math.cos(yaw) * 20)
    camera.lookAt(focus, 2.12, 0)
    camera.updateProjectionMatrix()
    const a = state.calm ? 0 : Math.sin(t * 0.003)
    const jump = state.calm ? 0 : Math.sin(Math.PI * Math.min(1, (t - petAt) / 560))
    cat.scale.setScalar(0.79)
    cat.position.set(focus + Math.sin(yaw) * 4.65, -0.02 + jump * 0.32, Math.cos(yaw) * 4.65)
    cat.rotation.y = yaw
    head.rotation.set(-0.12 - a * 0.05, state.look * 0.5, a * 0.06 + jump * 0.25)
    tail.rotation.z = 0.22 + a * 0.34
    for (const g of goods.values())
      if (g.scale.y < 1) {
        dirty = true
        const f = state.calm ? 1 : T.MathUtils.clamp((t - g.userData.start) / 290, 0, 1)
        g.scale.setScalar(0.55 + 0.45 * (1 - (1 - f) ** 3))
        g.position.y = g.userData.base + 0.16 * Math.sin(Math.PI * f)
      }
    if (dirty) syncBottles()
    renderer.render(scene, camera)
    if (!state.calm) request()
  }
  return {
    pick,
    refresh(v: View) {
      if (state && v.pet !== state.pet) petAt = performance.now()
      state = v
      pads.forEach((p, i) => {
        p.material = mat(i >= v.board.length ? '#bd8195' : v.hint.includes(i) ? '#8bf5cf' : '#ffd9dc')
        const old = goods.get(i),
          id = v.board[i]
        if (old?.name === id) return
        if (old) {
          dirty = true
          goods.delete(i)
        }
        if (!id) return
        const g = bottle(id)
        g.name = id
        g.userData.start = performance.now()
        g.userData.base = p.position.y - 0.57
        g.position.set(p.position.x, g.userData.base, 0.15)
        g.scale.setScalar(0.55)
        dirty = true
        goods.set(i, g)
      })
      request()
    },
    dispose() {
      observer.disconnect()
      cancelAnimationFrame(frame)
      for (const resource of [box, ball, tube, ...materials.values()]) resource.dispose()
      for (const batch of batches.values()) batch.dispose()
      renderer.dispose()
    },
  }
}
