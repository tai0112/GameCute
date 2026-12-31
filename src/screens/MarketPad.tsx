import { useEffect, useRef } from 'react'
import type { Net } from '../net/client'

const keys: Record<string, [number,number]> = {
  ArrowUp:[0,-1], KeyW:[0,-1], ArrowDown:[0,1], KeyS:[0,1],
  ArrowLeft:[-1,0], KeyA:[-1,0], ArrowRight:[1,0], KeyD:[1,0],
}

export function MarketPad({net,id,yaw}:{net:Net; id:string; yaw:()=>number}) {
  const pad=useRef<HTMLDivElement>(null), angle=useRef(yaw)
  angle.current=yaw
  useEffect(()=>{
    const el=pad.current!, knob=el.firstElementChild as HTMLElement
    let pointer:number|null=null, cx=0, cy=0, x=0, y=0, timer=0
    const held=new Set<string>()
    const send=()=>{
      const a=angle.current(), c=Math.cos(a), s=Math.sin(a)
      net.steer(id,x*c+y*s,y*c-x*s)
    }
    const drive=(u:number,v:number)=>{
      const d=Math.hypot(u,v)
      x=d ? u/d : 0
      y=d ? v/d : 0
      knob.style.transform='translate('+x*el.clientWidth*.25+'px,'+y*el.clientWidth*.25+'px)'
      if(d && !timer) {
        send()
        timer=window.setInterval(send,85)
      } else if(!d && timer) {
        clearInterval(timer)
        timer=0
        send()
      }
    }
    const reset=()=>{
      held.clear()
      pointer=null
      drive(0,0)
    }
    const move=(e:PointerEvent)=>{
      if(pointer!==e.pointerId)return
      const dx=e.clientX-cx, dy=e.clientY-cy
      if(Math.hypot(dx,dy)<6)drive(0,0)
      else drive(dx,dy)
    }
    const down=(e:PointerEvent)=>{
      if(pointer!==null || e.button!==0)return
      e.preventDefault()
      held.clear()
      pointer=e.pointerId
      el.setPointerCapture(pointer)
      // Keep the starting centre even if the product tray closes mid-drag.
      const rect=el.getBoundingClientRect()
      cx=rect.x+rect.width/2
      cy=rect.y+rect.height/2
      move(e)
    }
    const up=(e:PointerEvent)=>{if(pointer===e.pointerId)reset()}
    const key=(e:KeyboardEvent)=>{
      if(!keys[e.code] || pointer!==null)return
      if(e.type==='keydown'){
        if(e.ctrlKey||e.altKey||e.metaKey||document.querySelector('[role=dialog],dialog[open]')||
           (e.target as HTMLElement)?.closest?.('input,textarea,select,[contenteditable=true]'))return
        held.add(e.code)
      }else if(!held.delete(e.code))return
      e.preventDefault()
      e.stopPropagation()
      if(e.repeat)return
      let u=0,v=0
      held.forEach(k=>{u+=keys[k][0];v+=keys[k][1]})
      drive(u,v)
    }
    const controller=new AbortController(), signal=controller.signal
    el.addEventListener('pointerdown',down,{signal})
    el.addEventListener('pointermove',move,{signal})
    for(const event of ['pointerup','pointercancel','lostpointercapture'] as const)
      el.addEventListener(event,up,{signal})
    window.addEventListener('keydown',key,{capture:true,signal})
    window.addEventListener('keyup',key,{capture:true,signal})
    window.addEventListener('blur',reset,{signal})
    document.addEventListener('visibilitychange',reset,{signal})
    return ()=>{controller.abort(); reset()}
  },[net,id])
  return <div className="marketPad" role="group" aria-label="Cần di chuyển" ref={pad}>
    <i>✿</i><span>▲</span><span>▶</span><span>▼</span><span>◀</span>
  </div>
}
