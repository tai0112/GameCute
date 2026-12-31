import * as T from 'three'
import type { ShopMode } from '../../shared/shops'
import { faces, flowers } from '../../shared/shops'
export interface Display {
  mode:ShopMode; a:string[]; mix:number; baked:boolean; calm:boolean; options:string[][]; items:{icon:string}[]
}
/** A small, on-demand orthographic stage. Keep geometry and materials across orders. */
export function counterScene(canvas:HTMLCanvasElement, fail:()=>void){
  const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true})
  const scene=new T.Scene(), camera=new T.OrthographicCamera(-2,2,1.75,-1.75,.1,40)
  const light=new T.DirectionalLight(0xfff6ed,2)
  light.position.set(3,6,4)
  scene.add(light,new T.HemisphereLight(0xfffaff,0xffdfdb,2))
  const group=new T.Group()
  scene.add(group)
  const shapes={
    ball:new T.SphereGeometry(.5,18,12),box:new T.BoxGeometry(),
    tube:new T.CylinderGeometry(.5,.5,1,28),cone:new T.CylinderGeometry(.5,.37,1,28),
    ear:new T.ConeGeometry(.5,1,14),ring:new T.TorusGeometry(.4,.1,10,28)
  }
  const paints=new Map<string,T.MeshStandardMaterial>()
  const cream='#fff0dc',pink='#ff88a9',ink='#522f44',mint='#66cdad',gold='#ffbc51',lilac='#b59aea'
  const hues=[pink,gold,'#ed4864','#ffae3d',lilac,'#fdb6db']
  function put(kind:keyof typeof shapes,color:string,x:number,y:number,z:number,w:number,h=w,d=w){
    let mat=paints.get(color)
    if(!mat){mat=new T.MeshStandardMaterial({color,roughness:.56});paints.set(color,mat)}
    const part=new T.Mesh(shapes[kind],mat)
    part.position.set(x,y,z);part.scale.set(w,h,d);group.add(part)
    return part
  }
  let yaw=0,pitch=.21,frame=0,start=0,span=0,last=0,slow=0,ratio=Math.min(1.65,devicePixelRatio),disposed=false
  let pointer=-1,x=0,y=0
  let animate: (t:number)=>void = ()=>{}
  function resize(){
    const w=canvas.clientWidth,h=canvas.clientHeight
    if(!w||!h)return
    renderer.setPixelRatio(ratio);renderer.setSize(w,h,false)
    camera.right=1.75*w/h;camera.left=-camera.right;camera.updateProjectionMatrix()
    wake()
  }
  function draw(now:number){
    frame=0
    if(disposed)return
    const t=span ? Math.min(1,Math.max(0,(now-start)/span)) : 1
    if(last && now-last>26 && now-last<100 && ++slow>=8 && ratio>1){
      ratio=Math.max(1,ratio-.25);slow=0;resize()
    }
    last=t<1?now:0
    group.rotation.set(pitch,yaw,0,'YXZ')
    group.position.y=Math.sin(Math.PI*t)*.08
    animate(t)
    camera.position.set(0,0,9)
    renderer.render(scene,camera)
    if(t<1) wake()
  }
  function wake(){if(!frame&&!disposed)frame=requestAnimationFrame(draw)}
  function down(e:PointerEvent){
    if(!e.isPrimary||e.button)return
    pointer=e.pointerId;x=e.clientX;y=e.clientY;canvas.setPointerCapture(pointer)
  }
  function move(e:PointerEvent){
    if(e.pointerId!==pointer)return
    yaw+=(e.clientX-x)*.012;pitch=Math.min(.8,Math.max(-.18,pitch+(e.clientY-y)*.009))
    x=e.clientX;y=e.clientY;wake()
  }
  function up(){pointer=-1}
  function center(){yaw=0;pitch=.21;wake()}
  canvas.onpointerdown=down;canvas.onpointermove=move;canvas.onlostpointercapture=up;canvas.ondblclick=center
  canvas.addEventListener('webglcontextlost',fail)
  const observer=new ResizeObserver(resize)
  observer.observe(canvas);resize()
  function update({mode,a,mix,baked,calm,options,items}:Display){
    group.clear()
    animate=()=>{}
    const n=a.length, value=(i:number)=>options[i]?.indexOf(a[i])??-1
    put('tube',cream,0,-1.36,0,3.2,.13,2.6)
    put('tube',pink,0,-1.45,0,3,.09,2.4)
    group.rotation.z=0
    if(mode==='tea'){
      const color=['#ff8aa6','#92c473','#ffa929','#95594c'][value(0)]??'#ffe4da'
      const cup=put('cone',color,0,-.23,0,1.65,2,1.65)
      put('tube',pink,0,.82,0,1.85,.18,1.85)
      put('tube',lilac,.26,1.11,0,.16,.77,.16).rotation.z=-.21
      for(let i=0;i<12 && n>=4;i++){
        const angle=i*2.4
        put('ball',[ink,gold,cream,'#95324a'][value(3)],.64*Math.cos(angle),-1+(i%3)*.17,.64*Math.sin(angle),.19)
      }
      for(let i=0;i<value(2)*3;i++) put('box','#e1f8ff',.76*Math.sin(i*2.6),.41+i%2*.16,.76*Math.cos(i*2.6),.22).rotation.z=i
      for(const s of [-1,1])put('ball',ink,s*.21,0,.75,.105,.16,.09)
      put('ball',cream,0,-.2,.75,.23,.12,.07)
      const pour=put('tube',color,-.44,1.27,.09,.11,.85,.11)
      animate=t=>{pour.visible=n>0&&!mix&&t<1;pour.scale.y=.9*(1-t);pour.position.y=.91+.45*(1-t);group.rotation.z=mix?Math.sin(t*4*Math.PI)*(1-t)*.36:0;cup.scale.y=2-.22*(1-t)}
    }else if(mode==='cake'){
      const base=['#9f594a','#ffce79','#88b565'][value(0)]??cream
      put('cone',pink,0,-.78,0,2,1,2)
      for(let i=0;i<18;i++)put('tube',cream,.86*Math.sin(i*.349),-.78,.86*Math.cos(i*.349),.07,.86,.07).rotation.set(.24*Math.cos(i*.349),0,-.24*Math.sin(i*.349))
      const dough=put('ball',base,0,-.26,0,2,.84,2)
      if(n>=2)for(let i=0;i<5;i++)put('ball',[pink,cream,lilac][value(1)],0,.04+.18*i,0,1.9-.31*i,.48,1.9-.31*i)
      if(n>=3)put('ball',['#d72c50','#bb733c',mint,gold][value(2)],0,1.05,0,.47)
      if(n>=4)put('ring',[gold,pink,lilac][value(3)],.46,.8,.25,.54)
      const steam=[-1,0,1].map(i=>put('ball',cream,i*.44,.4,0,.14))
      animate=t=>{dough.scale.y=baked?.48+.48*t:.48;steam.forEach((v,i)=>{v.visible=baked&&n===1&&t<1;v.position.y=.2+t*(.8+i*.18)})}
    }else if(mode==='till'){
      put('box',mint,0,-.87,0,2.4,.76,1.68)
      put('box',ink,0,.04,-.43,2.06,1.12,.33)
      put('box','#a8ffdf',0,.04,-.24,1.86,.9,.05)
      for(let i=0;i<Math.min(n,items.length);i++)put('box',ink,-.68+i*.4,0,-.2,.25,.42,.06)
      for(let i=0;i<12;i++)put('box',i%4===3?pink:cream,-.64+(i%4)*.43,-.44,.04+Math.floor(i/4)*.27,.31,.11,.19)
      const tray=put('box',ink,0,-.96,.87,2,.32,.82)
      const cash=put('box',gold,0,-.79,1.15,1.5,.08,.52)
      const box=put('box',hues[Math.max(0,n-1)%6],0,.05,.2,.55,.5,.44)
      const belt=put('box','#75607c',0,-.28,.22,2.64,.09,.5)
      belt.visible=n<items.length
      const beam=put('box','#fc466b',0,0,-.13,1.9,.07,.04)
      animate=t=>{box.visible=n<items.length||t<1;box.position.x=(t-.5)*2.6;const k=n>=items.length?t:0;tray.position.z=.46+k*.7;cash.position.z=.4+k*.92;beam.position.y=.47-t*.9;beam.visible=t<1}
    }else if(mode==='parcel'){
      const c=[pink,'#7eafff',gold][value(1)]??lilac
      put('box',c,0,-.46,0,1.94,1.6,1.85)
      const lid=put('box',c,0,.48,0,2.12,.36,2)
      if(n>=3){
        const ribbon=[cream,pink,mint][value(2)]
        put('box',ribbon,0,-.28,0,.27,1.97,2.03)
        put('box',ribbon,0,-.28,0,2.16,1.97,.24)
        for(const s of [-1,1])put('ring',ribbon,s*.32,.93,0,.83,.48,.72).rotation.z=s*.54
      }
      const toy=put('ball',[gold,pink,mint,lilac][value(0)]??cream,0,.46,0,.64)
      toy.visible=n===1
      animate=t=>{lid.position.x=n<2?-.63:0;lid.rotation.z=n<2?.28:0;lid.position.y=.48+(n<2?.5:.34*(1-t));group.rotation.y=yaw+mix*Math.PI*.5*t}
    }else if(mode==='bloom'){
      put('cone',mint,0,-.79,0,1.16,1,1.16)
      put('tube',pink,0,-.66,0,1.14,.16,1.14)
      for(const [i,f] of a.entries()){
        const index=group.children.length
        const angle=i*2.4,r=i?.78:0,x=r*Math.sin(angle),z=r*Math.cos(angle),y=i?.41:.92
        const stem=put('tube','#519657',x/2,(y-.51)/2,z/2,.075,Math.hypot(x,y+.51,z),.075)
        stem.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),new T.Vector3(x,y+.51,z).normalize())
        for(let j=0;j<5;j++)put('ball',hues[flowers.indexOf(f)],x+.23*Math.sin(j*1.257),y+.23*Math.cos(j*1.257),z,.36)
        put('ball',gold,x,y,z+.13,.28)
        if(i===n-1){
          const petals=group.children.slice(index).map(node=>({node,y:node.position.y}))
          animate=t=>{for(const p of petals)p.node.position.y=p.y+.7*(1-t)**2}
        }
      }
    }else{
      put('ball',cream,0,-.62,0,1.56,1.44,1.2)
      put('ball',cream,0,.36,0,2.1,1.6,1.68)
      for(const s of [-1,1]){
        put('ear',gold,s*.68,1,0,.71,.83,.61).rotation.z=-s*.19
        put('ball',ink,s*.39,.4,.76,.18,.24,.13)
        put('ball',pink,s*.6,.15,.68,.26,.13,.12)
        put('ball',cream,s*.72,-.65,.51,.49,.65,.52)
      }
      put('ball',pink,0,.17,.84,.21,.14,.11)
      const next=faces.indexOf(a[n-1])
      const tokens=faces.map((_,i)=>put('ball',hues[i],(i-2.5)*.48,-1.09,.82,.31))
      animate=t=>{tokens.forEach((token,i)=>{token.position.y=-1.09+(next===i?.42*Math.sin(Math.PI*t):0)})
        group.position.x=next<0?0:(next-2.5)*.23*Math.sin(Math.PI*t)
        group.rotation.z=(n%2?1:-1)*.18*Math.sin(t*Math.PI)}
    }
    start=performance.now();span=calm||matchMedia('(prefers-reduced-motion: reduce)').matches?0:mix?420:280
    wake()
  }
  return {update,dispose(){
    disposed=true;cancelAnimationFrame(frame);observer.disconnect()
    canvas.onpointerdown=canvas.onpointermove=canvas.onlostpointercapture=canvas.ondblclick=null
    canvas.removeEventListener('webglcontextlost',fail)
    Object.values(shapes).forEach(g=>g.dispose());paints.forEach(m=>m.dispose());renderer.dispose();renderer.forceContextLoss?.()
  }}
}
