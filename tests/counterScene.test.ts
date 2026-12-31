import { afterEach, expect, it, vi } from 'vitest'
import type { Scene, Mesh } from 'three'
import { order, shops, type ShopMode } from '../shared/shops'
import { counterScene } from '../src/art/counterScene'

const checks=vi.hoisted(()=>({renders:0,disposed:0}))
vi.mock('three',async importOriginal=>({
  ...await importOriginal<typeof import('three')>(),
  WebGLRenderer:class {
    setSize(){} setPixelRatio(){}
    render(scene:Scene){
      scene.updateMatrixWorld()
      let count=0
      scene.traverse(node=>{
        if((node as Mesh).isMesh){
          count++
          if(!node.matrixWorld.elements.every(Number.isFinite))throw Error('Invalid model transform')
        }
      })
      expect(count).toBeGreaterThan(2)
      checks.renders++
    }
    dispose(){checks.disposed++}
  }
}))
afterEach(()=>vi.unstubAllGlobals())
it.each(Object.keys(shops) as ShopMode[])('3D %s giữ đơn, dừng vẽ khi nghỉ và giải phóng sau đổi cảnh',mode=>{
  let draw:FrameRequestCallback|undefined
  vi.stubGlobal('devicePixelRatio',3)
  vi.stubGlobal('ResizeObserver',class { observe(){} disconnect(){} })
  vi.stubGlobal('matchMedia',()=>({matches:false}))
  vi.stubGlobal('requestAnimationFrame',(fn:FrameRequestCallback)=>{draw=fn;return 1})
  vi.stubGlobal('cancelAnimationFrame',()=>{draw=undefined})
  const canvas={clientWidth:340,clientHeight:160,addEventListener(){},removeEventListener(){},setPointerCapture(){}} as unknown as HTMLCanvasElement
  const stage=counterScene(canvas,()=>{throw Error('unexpected fallback')})
  const before=checks.disposed
  for(const level of [1,6,12]){
    const o=order(mode,'test',level,1)
    const actions=mode==='till'?[...o.items.map(x=>x.icon),'1']:mode==='echo'||mode==='bloom'?o.pattern:o.recipe
    for(let i=0;i<=actions.length;i++){
      const a=actions.slice(0,i), copy=[...a]
      stage.update({mode, a, options:o.options,items:o.items,baked:i>0,mix:i===actions.length?2:0,calm:level===6})
      const frame=draw!
      draw=undefined
      frame(performance.now()+1000)
      expect(draw).toBeUndefined()
      expect(a).toEqual(copy)
    }
  }
  stage.dispose()
  expect(checks.disposed).toBe(before+1)
})
