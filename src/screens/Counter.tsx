import {Craft} from './Craft'
import './refresh.css'
import { lazy, Suspense, useEffect, useRef, useState, useMemo } from 'react'
import { isDuo } from '../../shared/duo'
const DuoBoard = lazy(() => import('./Duo').then((m) => ({ default: m.DuoBoard })))
import { icingTarget,scanCode,tone,isShop, notes, order, shops, validOrder, type ShopMode } from '../../shared/shops'
import type { Net, NetState } from '../net/client'
import { play } from '../ui/audio'
import { Countdown, Results, Rivals, Timer, useBeat } from './MatchParts'
import { Views, ViewSwitch } from '../ui/Views'
import { CuteLoading } from '../ui/common'
import { useSave } from '../ui/store'
import type { Display, counterScene } from '../art/counterScene'
import './counter.css'

function Model({data,ready,fail}:{data:Display;ready:()=>void;fail:()=>void}){
  const ref=useRef<HTMLCanvasElement>(null)
  const scene=useRef<ReturnType<typeof counterScene>|null>(null)
  const latest=useRef({data,ready})
  latest.current={data,ready}
  useEffect(()=>{
    let active=true, frame=0
    void import('../art/counterScene').then(({counterScene})=>{
      if(!active||!ref.current)return
      scene.current=counterScene(ref.current,fail)
      scene.current.update(latest.current.data)
      frame=requestAnimationFrame(()=>latest.current.ready())
    }).catch(()=>{if(active)fail()})
    return ()=>{active=false;cancelAnimationFrame(frame);scene.current?.dispose();scene.current=null}
  },[fail])
  useEffect(()=>{scene.current?.update(data)},[data.a,data.baked,data.mix,data.calm])
  return <canvas ref={ref} aria-label="Mô hình quầy 3D. Kéo để xoay, chạm đúp để về chính diện."/>
}

export function Counter({net,s,onRest,onQuit}:{net:Net;s:NetState;onRest:()=>void;onQuit:()=>void}){
  const m=s.match!, room=s.room!
  useEffect(()=>{if(room.phase==='loading' && s.link==='on') net.loaded(m.id)},[room.phase,s.link,m.id,net])
  useBeat(100,room.phase==='countdown')
  if(!isShop(m.mode)) return null
  return <main className="studio net parlour" data-shop={m.mode}>
    <header><button onClick={onRest}>Về phòng</button>{(!m.pair||m.mode==='fashion'||m.mode==='claw'||m.pair.series[m.pair.stage]==='claw')&&<ViewSwitch/>}<Rivals s={s}/><Timer net={net} start={m.start} end={m.end} done={m.result?.time??null}/></header>
    <div className="shopScroll">
      {m.start!==null && net.now()>=m.start &&
        (isDuo(m.mode)?m.pair&&<Suspense fallback={<CuteLoading inline text="Đang mở trò chơi" />}><DuoBoard key={m.pair.stage} net={net} s={s}/></Suspense>:<Ticket mode={m.mode} net={net} s={s}/>)}
    </div>
    {m.start===null && <div className="count3">Đang mở tiệm…</div>}
    {m.start!==null && !m.result && <Countdown net={net} start={m.start} go="Mở tiệm!"/>}
    {m.result && <Results net={net} s={s} onQuit={onQuit}/>}
  </main>
}
function Cupcake({a,options}:{a:string[];options:string[][]}){
  const dough=['#98614d','#ffd985','#abd48d'][options[0].indexOf(a[0])]
  const cream=['#ff94b8','#fff6db','#b9a6ef'][options[1].indexOf(a[1])]
  return <svg viewBox="0 0 150 128" height="115" role="img" aria-label={a.join(', ')}>
    <g stroke="#815269" strokeWidth="3" strokeLinejoin="round">
      <ellipse cx="75" cy="116" rx="65" ry="9" fill="#fff"/>
      <rect x="28" y="46" width="94" height="55" rx="26" fill={dough}/>
      <path d="M28 75 Q75 85 122 75 L111 114 Q75 124 39 114Z" fill="#ffa6c6"/>
      <path d="M46 82L52 112M65 84L67 115M85 84L83 115M104 82L98 112" stroke="#ffe1e5" strokeWidth="6"/>
      {cream&&<path d="M32 59 Q20 45 46 38 Q37 28 62 22 Q71 20 69 6 Q94 11 95 25 Q116 26 109 41 Q135 56 114 64 Q101 73 90 62 Q72 77 60 63 Q41 73 32 59Z" fill={cream}/>}
    </g>
    <text x="44" y="47" fontSize="27">{a[2]}</text><text x="81" y="48" fontSize="23">{a[3]}</text>
  </svg>
}
function Oven({done,level}:{done:()=>void;level:number}){
  const [miss,setMiss]=useState(false)
  const marker=useRef<HTMLDivElement>(null)
  const [start]=useState(()=>performance.now())
  const position=()=>1-Math.abs(((performance.now()-start)/(1500-level*40))%2-1)
  useEffect(()=>{
    let frame=0
    const move=()=>{if(marker.current)marker.current.style.transform='translateX('+position()*100+'%)';frame=requestAnimationFrame(move)}
    move()
    return ()=>cancelAnimationFrame(frame)
  },[])
  return <div><div className="ovenTrack"><div ref={marker}>🔻</div></div>
    <button className="go" onClick={()=>{if(Math.abs(position()-.5)<=.18)done();else{setMiss(true);play('back')}}}>{miss?'Thử lại khi vào vùng xanh':'Lấy bánh khi vào vùng xanh'}</button></div>
}
function Ticket({mode,net,s}:{mode:ShopMode;net:Net;s:NetState}){
  const {id,level,round}=s.match!, o=useMemo(()=>order(mode,id,level,round),[mode,id,level,round])
  const [a,set]=useState<string[]>([]),[msg,say]=useState(''),[baked,bake]=useState(false)
  const [hidden,hide]=useState(false), [mix,shake]=useState(0)
  const origin=useRef([0,0]), moved=useRef(false)
  const {settings:{calm}}=useSave()
  useEffect(()=>{
    if(mode!=='echo'||hidden||s.match?.result)return
    const timer=setTimeout(()=>hide(true),Math.max(1800,4300-level*160))
    return ()=>clearTimeout(timer)
  },[mode,round,hidden,level,s.match?.result])
  const [proof,prove]=useState<string[]>([])
  const [ticket,change]=useState(round)
  if(ticket!==round){change(round);set([]);say('');bake(false);hide(false);shake(0);prove([])}
  const echo=mode==='echo', bloom=mode==='bloom', till=mode==='till', tea=mode==='tea'
  const [icing,pipe]=useState<number[][]>([])
  useEffect(()=>pipe([]),[round])
  const oven=mode==='cake' && a.length===1 && !baked
  const mixing=tea || mode==='parcel'
  const scanned=a.length>=o.items.length
  const full=till?scanned:(echo||bloom)?a.length===o.pattern.length:a.length===o.recipe.length
  const targets=icingTarget(level,round)
  const hits=targets.filter(([x,y])=>icing.some(([u,v])=>Math.hypot(x-u,y-v)<=16))
  const finishCake=mode==='cake'&&hits.length===targets.length
  const flow=tea?['←','→','←']:['↓','→','↑']
  const ready=(mode!=='cake'||finishCake)&&full && (!mixing||proof.length>0&&mix>=3)
  const values=till?scanned?notes.map(String):[1,2,3].map(String):echo||bloom?o.choices:o.options[a.length]??[]
  const recall=['Đọc xuôi →','Đọc ngược ←','Đổi từng cặp 1↔2, 3↔4…'][o.recall]
  const label=(v:string)=>o.tones?tone(v):v
  const prompt=till?scanned?'Chọn tiền thừa · mỗi nút tính theo nghìn đồng':'Quét đúng số lượng của món trên băng chuyền':echo?hidden?recall:'Nhớ dãy · '+recall:bloom?(o.tones?'Phối hoa theo màu trên phiếu':'Chọn đủ số hoa trên phiếu'):oven?'Canh lò nướng':full?mode==='cake'&&!finishCake?'Bắt kem qua tất cả chấm vàng':'Kiểm tra đơn trước khi giao':(tea?['Chọn vị trà','Chọn lượng đường','Chọn đá','Thêm topping','Chọn vị bổ sung']:mode==='cake'?['Chọn bột','Phủ kem','Trang trí','Thêm hình đường']:['Chọn quà','Chọn giấy','Cài nơ','Gắn thiệp'])[a.length]
  const cash=a.slice(o.items.length).reduce((n,v)=>n+Number(v),0)
  useEffect(()=>{if(round>0)play('win')},[round])
  const reset=()=>{pipe([]);set([]);say('');shake(0);prove([]);bake(false);hide(false)}
  const add=(v:string)=>{
    if(till&&!scanned){
      if(Number(v)!==o.items[a.length].qty){say('Đếm lại số món trên băng chuyền nhé');play('back');return}
      v=scanCode(o.items[a.length])
    }
    if(!till&&!echo&&!bloom&&v!==o.recipe[a.length]){say('Khách gọi '+o.recipe[a.length]+' · Thử lại nhé');play('back');return}
    if(bloom&&a.filter(x=>label(x)===label(v)).length>=o.pattern.filter(x=>label(x)===label(v)).length){say('Đã đủ loại này rồi');return}
    set([...a,v]);say('');play('place')
  }
  const submit=()=>{
    const answer=mode==='cake'?[...a,hits.map(p=>p[0]).join('-')]:[...a,...proof]
    if(!validOrder(mode,id,level,round,answer)){
      play('back')
      say(till?'Bé cộng giá × số lượng, trừ giảm giá rồi tính tiền thừa nhé!':'Chưa khớp mẫu. Bé thử lại nhé!')
      if(till)set(a.slice(0,o.items.length))
      else {set([]);bake(false);shake(0);prove([]);hide(false)}
      return
    }
    net.serve(answer)
  }
  const craftNeeded=full&&mixing&&!proof.length
  const work=useRef<HTMLFieldSetElement>(null)
  useEffect(()=>{if(craftNeeded)work.current?.scrollIntoView({block:'nearest'})},[craftNeeded])
  const stir=()=>{say('');shake(v=>Math.min(3,v+1));play('tap')}
  return <div className="boutique" data-crafting={mixing&&full&&!proof.length||undefined}>
    <div className="shopTitle">{shops[mode].name} · Màn {level}</div>
    <div className="slip"><strong>{['🐰','🐻','🐱','🐹'][round%4]} Đơn {round+1}</strong>
      {till?<>{o.items.map((v,i)=><span key={v.icon}>{i<a.length?'✓ ':''}{v.icon} {v.qty} × {v.price}.000đ</span>)}<b>Khách đưa {o.paid}.000đ {o.discount?' · Giảm '+o.discount+'.000đ':''}</b></>:
      echo||bloom?<div className="pattern">{hidden?'❔'.repeat(o.pattern.length):o.pattern.map(label).join(' · ')}</div>:
      o.recipe.map((v,i)=><span key={i} data-current={i===a.length}>{v}</span>)}
    </div>
    <div className="worktop">
      <div className="counterView">
      <Views calm={calm} solid={(ready,fail)=><Model data={{mode,a,mix,baked,calm,options:o.options,items:o.items}} ready={ready} fail={fail}/>} plane={()=>
      <div className="shopArt" data-effect={calm?'':mix?'shake':mode} key={round+'-'+a.length+'-'+mix+'-'+baked}>
        {tea?<div className="boba" style={{background:'linear-gradient(to top,'+(['#ff9fb5','#adcd91','#ffcc74','#c79074'][o.options[0].indexOf(a[0])]??'#fff')+' '+a.length/o.recipe.length*100+'%,#fff9 0)'}}>{a.length>=4?'● ● ●':'◕‿◕'}</div>:
        mode==='cake'?a.length===0?'🥣':oven?'♨️':<Cupcake a={a} options={o.options}/>:
        till?scanned?'💵':o.items[a.length].icon:mode==='parcel'?full?'🎁':a[0]??'🛍️':bloom?<div className="bouquet">{a.map((v,i)=><span key={i} style={{transform:'rotate('+((i-(a.length-1)/2)*18)+'deg)'}}>{v}</span>)}🎀</div>:'🐱'}
      </div>
      }/>
      </div>
      {till&&!scanned&&<div className="scanProduct" key={a.length}>{o.items[a.length].icon.repeat(o.items[a.length].qty)}</div>}
      <div className="picked">{till?scanned?'Đã trả '+(cash*1000).toLocaleString('vi-VN')+'đ':'Đã quét '+a.length+'/'+o.items.length:a.join(' · ')||'✦'}</div>
    </div>
    <div className="ticketSteps">
      <progress max={till?o.items.length:echo||bloom?o.pattern.length:o.recipe.length} value={till?Math.min(a.length,o.items.length):a.length} aria-label="Tiến độ đơn"/>
      {till&&!scanned&&<div className="belt">{o.items.slice(a.length).map(v=><span key={v.icon}>{v.icon} ×{v.qty}</span>)}</div>}
      {bloom&&<div className="stems">{Array.from(new Set(o.choices.map(label))).map(f=>{const left=o.pattern.filter(x=>label(x)===f).length-a.filter(x=>label(x)===f).length;return left!==0&&<span key={f}>{f} {left>0?'còn '+left:'dư '+(-left)}</span>})}</div>}
      {echo&&hidden&&<span>Đã nhớ {a.length}/{o.pattern.length} hình</span>}
      {tea&&<span>🧋 {Math.round(a.length/o.recipe.length*100)}% · {mix}/3 lần lắc</span>}
      {mode==='cake'&&baked&&<div>Vuốt hoặc chạm chấm vàng · {hits.length}/{targets.length}<svg preserveAspectRatio="none" viewBox="0 0 220 68" className="icingPad" onPointerDown={e=>{
        e.currentTarget.setPointerCapture(e.pointerId)
        const r=e.currentTarget.getBoundingClientRect()
        pipe(old=>[...old.slice(-120),[(e.clientX-r.left)*220/r.width,(e.clientY-r.top)*68/r.height]])
      }} onPointerMove={e=>{if(e.currentTarget.hasPointerCapture(e.pointerId)){const r=e.currentTarget.getBoundingClientRect(),x=(e.clientX-r.left)*220/r.width,y=(e.clientY-r.top)*68/r.height;pipe(old=>{const prev=old.at(-1);return prev&&Math.hypot(x-prev[0],y-prev[1])<5?old:[...old.slice(-120),[x,y]]})}}}><rect x="4" y="5" width="212" height="58" rx="29" fill="#f6c48c"/>{targets.map(([x,y])=><circle key={x} cx={x} cy={y} r="13" fill="#ffe887" stroke="#933c5b" strokeDasharray="3 2"/>)}{icing.map(([x,y],k)=><circle key={k} cx={x} cy={y} r="8" fill="#fff6f3" stroke="#f7c8da"/>)}</svg></div>}
      {mode==='parcel'&&full&&<div className="giftFold" style={{transform:'rotate('+((3-mix)*-4)+'deg)'}}>{['📦 Gấp giấy','💌 Gài thiệp','🎀 Thắt nơ','🎁 Xong rồi'][mix]}</div>}
    </div>
    <fieldset ref={work} disabled={!!s.match?.result||!!s.pending.length||s.link!=='on'}>
      <b role="status">{s.pending.length?'Đang giao đơn…':msg||(mixing&&full&&!proof.length?tea?'Ủ trà rồi rót tới vạch đỏ':'Xếp quà vào hộp':prompt)}</b>
      {oven?<Oven key={round} level={level} done={()=>{bake(true);play('place')}}/>:echo&&!hidden?<button className="go" onClick={()=>hide(true)}>Che mẫu</button>:
       full&&mixing&&!proof.length?<Craft tea={tea} key={round} level={level} round={round} id={id} done={prove}/>:
       full&&mixing&&!ready?<button className="mixPad" style={{touchAction:'none'}}
         onPointerDown={e=>{moved.current=false;origin.current=[e.clientX,e.clientY];e.currentTarget.setPointerCapture(e.pointerId)}}
         onPointerMove={e=>{
           if(!e.currentTarget.hasPointerCapture(e.pointerId)||moved.current)return
           const x=e.clientX-origin.current[0],y=e.clientY-origin.current[1]
           if(Math.max(Math.abs(x),Math.abs(y))<28)return
           moved.current=true
           const dir=Math.abs(x)>Math.abs(y)?x>0?'→':'←':y>0?'↓':'↑'
           if(dir===flow[mix])stir()
           else say('Vuốt theo mũi tên '+flow[mix])
         }}
         onClick={e=>{if(!e.detail)stir()}}>{flow[mix]} Vuốt để {tea?'lắc trà':['gấp nắp','quấn dây','rút nơ'][mix]} · {mix+1}/3</button>:
       (!full||till)&&<div className="ingredients">{values.map(v=><button key={v} disabled={a.length>=64} onClick={()=>add(v)}>{till?scanned?v+'k':'× '+v:bloom&&o.tones?v+' '+tone(v):v}</button>)}</div>}
      <div className="ingredients">
        <button onClick={reset}>Làm lại</button>
        {!till&&a.length>0&&<button onClick={()=>{if(a.length===1)bake(false);set(a.slice(0,-1));shake(0);prove([]);say('')}}>Lùi một bước</button>}
        {till&&a.length>o.items.length&&<button onClick={()=>set(a.slice(0,-1))}>Bớt tờ cuối</button>}
        {ready&&<button className="go" onClick={submit}>{till?'Trả khách':bloom?'Bó hoa':echo?'Kiểm tra':'Giao đơn'} ✓</button>}
      </div>
    </fieldset>
    <small>{shops[mode].text} Mỗi đơn đúng +1 điểm.</small>
  </div>
}
