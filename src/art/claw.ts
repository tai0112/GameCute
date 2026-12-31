import * as T from 'three'
import { toys } from '../../shared/duo'
export function machine(canvas: HTMLCanvasElement) {
  const r = new T.WebGLRenderer({ canvas, antialias: true, alpha: true })
  const scene = new T.Scene(),
    cam = new T.OrthographicCamera(-2.1, 2.1, 1.575, -1.575, 0.1, 20)
  cam.position.set(0, 0, 8)
  const light = new T.DirectionalLight(0xfff3e5, 2)
  light.position.set(-4, 6, 5)
  scene.add(light, new T.HemisphereLight(0xfffaff, 0xffd7d1, 2))
  const ball = new T.SphereGeometry(1, 16, 12),
    ring = new T.TorusGeometry(0.45, 0.042, 8, 32)
  const mats = new Map<string, T.MeshStandardMaterial>(),
    maps: T.CanvasTexture[] = []
  function paint(c: string) {
    let m = mats.get(c)
    if (!m) {
      m = new T.MeshStandardMaterial({ color: c, roughness: 0.45 })
      mats.set(c, m)
    }
    return m
  }
  function bead(x: number, y: number, z: number, w: number, h: number, c: string) {
    const o = new T.Mesh(ball, paint(c))
    o.position.set(x, y, z)
    o.scale.set(w, h, w)
    scene.add(o)
  }
  toys.forEach((icon, k) => {
    const x = ((k % 4) - 1.5) * 1.05,
      y = (1 - Math.floor(k / 4)) * 1.05
    const tint = ['#ff92a9', '#9ce0de', '#efbaf9', '#ffe295', '#a5d6ff'][k % 5]
    bead(x, y - 0.045, 0, 0.42, 0.4, tint)
    for (const s of [-1, 1]) {
      bead(x + 0.28 * s, y + 0.24, 0, 0.15, 0.17, tint)
      bead(x + 0.23 * s, y - 0.32, 0.23, 0.115, 0.115, '#fff3d7')
    }
    const c = document.createElement('canvas')
    c.width = c.height = 128
    const ctx = c.getContext('2d')!
    ctx.font = '92px sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(icon, 64, 66)
    const map = new T.CanvasTexture(c)
    map.colorSpace = T.SRGBColorSpace
    maps.push(map)
    const s = new T.Sprite(new T.SpriteMaterial({ map }))
    s.position.set(x, y, 0.45)
    s.scale.setScalar(0.78)
    scene.add(s)
  })
  const claw = new T.Mesh(ring, paint('#a03168'))
  scene.add(claw)
  const shadow = new T.Mesh(ring, paint('#ffcd63'))
  scene.add(shadow)
  let prev = -1
  const resize = new ResizeObserver(() => {
    r.setSize(Math.max(1, canvas.clientWidth * 1.5), Math.max(1, canvas.clientHeight * 1.5), false)
    prev = -1
  })
  resize.observe(canvas)
  return {
    draw(x: number, y: number) {
      const n = x + 4 * y
      if (prev === n) return
      prev = n
      claw.position.set((x - 1.5) * 1.05, (1 - y) * 1.05, 0.8)
      shadow.position.copy(claw.position)
      shadow.position.y -= 0.05
      r.render(scene, cam)
    },
    dispose() {
      resize.disconnect()
      ball.dispose()
      ring.dispose()
      mats.forEach((m) => m.dispose())
      maps.forEach((m) => m.dispose())
      scene.traverse((o) => {
        if (o instanceof T.Sprite) o.material.dispose()
      })
      r.dispose()
      r.forceContextLoss?.()
    },
  }
}
