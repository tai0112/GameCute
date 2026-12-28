import * as T from 'three'
import { deg, Orbit } from '../engine/orbit'
import type { Outfit } from '../engine/outfit'
import { DOLL_CAPS, makeDoll, REST, type Doll, type Move } from './doll'
import { gl, mount } from './gl'
import { UNIT, type Geo } from './models'
import { bake, mat } from './rig'
import { Pile, Soft } from './three'

export interface Guest { seat: number; look: string; outfit: Outfit; color: string; ready: boolean; online: boolean }
const SPOT = [-3.75, -1.25, 1.25, 3.75], K = 0.46
/** Sảnh chờ: các bạn trong phòng đứng cạnh nhau bằng đúng dáng sẽ vào chơi. Kéo để xoay cả nhóm. */
export function createParty(host: HTMLElement, onTags: (x: number[], y: number) => void, onLost: () => void) {
  const { kit, renderer } = gl(), scene = new T.Scene(), camera = new T.OrthographicCamera(-5, 5, 5, -5, 0.1, 160), orbit = new Orbit()
  orbit.low = deg(5); orbit.high = deg(60); Object.assign(orbit.goal, { yaw: 0, pitch: 0.2, x: 0, y: 1.3, z: 0 }); orbit.snap()
  scene.background = new T.Color('#ffe4ec')
  const set = bake(kit, scene, (put) => {
    put('tube', '#ffd0dd', 0, -0.2, 0, 11.4, 0.3, 5.6, 'matte'); put('torus', '#fffaf4', 0, -0.04, 0, 11.2, 0.3, 5.4, 'cloth')
    for (const x of SPOT) { put('tube', '#fffaf4', x, -0.03, 0, 2.2, 0.1, 2.2); put('torus', '#f3c069', x, 0.01, 0, 2.2, 0.12, 2.2, 'metal') }
    for (let i = 0; i < 9; i++) { const x = (i - 4) * 1.35, z = -2.15 - Math.sin(i * 2.1) * 0.2; put('ball', i % 2 ? '#8fd0a0' : '#a5dcb2', x, 0.2, z, 1.3, 0.95, 1.0, 'matte'); put('bead', '#f0405f', x + 0.25, 0.6, z + 0.35, 0.2, 0.22, 0.2) }
  })
  const pile = new Pile(kit, scene, Object.fromEntries(Object.entries(DOLL_CAPS).map(([g, n]) => [g, n * 4])) as Partial<Record<Geo, number>>), soft = new Soft(scene, 12, 1)
  const dolls = SPOT.map(() => ({ doll: makeDoll() as Doll, worn: '', move: { ...REST } as Move }))
  let guests: Guest[] = [], calm = false, prev = 0
  const mounted = mount(host, {
    resize(w, h) { orbit.W = w; orbit.H = h; orbit.goal.span = Math.max(3.5, 10.6 / (w / h)); orbit.goal.y = 0.95 + (orbit.goal.span - 3.5) * 0.12; orbit.snap() },
    draw(t) {
      const dt = Math.min(64, t - prev || 16); prev = t
      const run = orbit.step(dt, calm), a = orbit.now, o = orbit.out(), h = a.span / 2, w = (h * orbit.W) / orbit.H
      camera.left = -w; camera.right = w; camera.top = h; camera.bottom = -h; camera.position.set(a.x + o[0] * 60, a.y + o[1] * 60, a.z + o[2] * 60); camera.lookAt(a.x, a.y, a.z); camera.updateProjectionMatrix()
      pile.begin(); soft.begin()
      for (const g of guests) {
        const d = dolls[g.seat], x = SPOT[g.seat]; if (d.worn !== g.look) { d.worn = g.look; d.doll.dress(g.outfit, null) }
        const r = d.doll.root; r.position.set(x, 0.05, 0); r.rotation.y = x * -0.05; r.scale.setScalar(UNIT * K)
        d.move.wave += ((g.ready ? 1 : 0) - d.move.wave) * (calm ? 1 : 0.12); d.move.mood = !g.online ? 3 : g.ready ? 1 : 0
        soft.add('ring', mat(x, 0.075, 0, 1.75, 1.75, 1, -Math.PI / 2), g.color, 0.95)
        d.doll.draw(pile, soft, t, 0, calm, d.move)
      }
      pile.end(); soft.end(); renderer.render(scene, camera)
      onTags(SPOT.map((x) => orbit.project([x, 0, 1.1]).x), orbit.project([0, -0.1, 1.2]).y)
      return !calm || run
    },
  }, { lost: onLost })
  const wake = () => mounted.request()
  return { canvas: mounted.canvas, orbit, wake, set(g: Guest[], c: boolean) { guests = g; calm = c; wake() }, dispose() { mounted.stop(); set.dispose(); pile.dispose(); soft.dispose() } }
}
