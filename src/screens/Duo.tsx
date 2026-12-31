import {feed,toolsForCats,seeds,styleBrief} from '../../shared/adventure'
import {Kitchen} from './Kitchen'
import { Mochi } from '../art/Room'
import { useEffect, useRef, useState, type PointerEvent } from 'react'
import { duo, allowanceFor,clawPeriod,costs, dist, fruit, pack, toys, words, outfits, themes, clawPos, row, together } from '../../shared/duo'
import type { Net, NetState } from '../net/client'
import { DollShot } from '../art/pictures'
import { readLook } from '../../shared/look'
import { play } from '../ui/audio'
import { failed, useView } from '../ui/view'
import { useBeat } from './MatchParts'
import './duo.css'

const inks = ['#522c55', '#d53f69', '#267e8a', '#fc992e', '#8861d2']
function Sketch({ lines, send, draw,rev,busy }: { lines: number[][]; send: (...v: number[]) => void; draw: boolean;rev:number;busy:boolean }) {
  const [pen,color]=useState(0),[queue,setQueue]=useState<{rev:number;line:number[]}[]>([])
  const trace=useRef<number[]>([]),preview=useRef<SVGPolylineElement>(null),sent=useRef(-1)
  const pending=queue.filter(q=>q.rev>=rev)
  useEffect(()=>{
    if(!draw||busy||sent.current===rev||pending[0]?.rev!==rev)return
    sent.current=rev
    send(...pending[0].line)
  },[rev,draw,busy,queue])
  const clear=()=>{trace.current=[];preview.current?.setAttribute('points','')}
  const point = (e: PointerEvent<SVGSVGElement>) => {
    const r = e.currentTarget.getBoundingClientRect()
    return [e.clientX - r.left, e.clientY - r.top].map((n) =>
      Math.round(Math.max(0, Math.min(300, (300 * n) / r.width))),
    )
  }
  return (
    <>
      <svg
        className="sketch"
        viewBox="0 0 300 300"
        aria-label="Giấy vẽ"
        style={{ touchAction: draw ? 'none' : 'auto' }}
        onPointerDown={(e) => {
          if (draw && e.isPrimary) {
            e.currentTarget.setPointerCapture(e.pointerId)
            trace.current=point(e)
          }
        }}
        onPointerMove={(e) => {
          if (!e.currentTarget.hasPointerCapture(e.pointerId)) return
          const [x, y] = point(e)
          const old=trace.current
          if(!old.length||Math.hypot(x-old[old.length-2],y-old[old.length-1])<2)return
          old.push(x,y)
          if(old.length>2048)trace.current=old.filter((_,k)=>k%4<2)
          preview.current?.setAttribute('points',trace.current.join(' '))
        }}
        onPointerCancel={clear}
        onPointerUp={(e) => {
          if (!draw || !trace.current.length || !e.isPrimary) return
          const pts = [...trace.current, ...point(e)],
            n = pts.length / 2
          const path = Array.from({ length: Math.min(30, n) }, (_, k) => {
            const j = Math.round((k * (n - 1)) / (Math.min(30, n) - 1)) * 2
            return pts.slice(j, j + 2)
          }).flat()
          if(lines.length+pending.length<250)setQueue(old=>{
            const todo=old.filter(q=>q.rev>=rev)
            return [...todo,{rev:rev+todo.length,line:[pen,0,...path]}]
          })
          clear()
        }}
      >
        {[...lines,...pending.map(({line})=>[line[0],...line.slice(2)])].map(([ink, ...p], k) => (
          <polyline
            key={k}
            points={p.join(' ')}
            fill="none"
            stroke={inks[ink]}
            strokeWidth="6"
            strokeLinejoin="round"
            strokeLinecap="round"
          />
        ))}
        <polyline ref={preview} fill="none" stroke={inks[pen]} strokeWidth="6" strokeLinecap="round" strokeLinejoin="round"/>
      </svg>
      {lines.length>=250&&<small>Giấy đã đầy, bé lùi nét hoặc xoá để vẽ lại.</small>}
      {draw && (
        <div className="pairActions">
          {inks.map((c, k) => (
            <button
              key={c}
              aria-label={'Màu ' + (k + 1)}
              aria-pressed={pen === k}
              onClick={() => color(k)}
              style={{ color: c }}
            >
              ●
            </button>
          ))}
          <button disabled={busy||!!pending.length||!lines.length} onClick={()=>send(7)}>Lùi nét</button>
          <button disabled={busy||!!pending.length} onClick={() => send(9)}>Xoá</button>
          <button disabled={busy||!!pending.length} onClick={() => send(8)}>Đổi vai</button>
        </div>
      )}
    </>
  )
}
const clothes = [
  ['a-nodau', 'a-mien', 'a-munho', 'a-hoa'],
  ['d-dau', 'd-dahoi', 'd-tho', 'd-hoa'],
  ['s-do', 's-tinh', 's-tho', 's-bup'],
]
function Model({ code }: { code: number }) {
  const outfit = {
    ...readLook(undefined),
    head: clothes[0][code % 4],
    dress: clothes[1][(code >> 2) & 3],
    shoes: clothes[2][code >> 4],
  }
  return <DollShot outfit={outfit} backdrop="dau" />
}
export function DuoBoard({ net, s }: { net: Net; s: NetState }) {
  const m = s.match!,
    d = m.pair!,
    g = d.series[d.stage],
    i = d.me,
    j = 1 - i,
    a = d.boards[i],
    b = d.boards[0],
    turn = i === d.turn
  const [vertical, rotate] = useState(false),
    [look, dress] = useState(0),
    [tip, tell] = useState('')
  const [bet,stake]=useState(1)
  const [supply,select]=useState(0)
  useBeat(200,g==='farm'&&b.includes(2))
  const last = useRef(0)
  useBeat(200, d.series.length > 1)
  const elapsed = () => net.now() - m.start!
  useEffect(() => {
    net.onRefused = () => tell(g==='kitchen'?'Xem lại nguyên liệu và dụng cụ trên phiếu nhé!':'Thử lại nhé, bàn vừa thay đổi.')
    return () => {
      net.onRefused = () => {}
    }
  }, [net,g])
  const send = (...v: number[]) => {
    if (s.pending.length || m.result || s.link !== 'on') return
    if (performance.now() - last.current < 215 && !together(g)) {
      tell('Chậm một nhịp nhé')
      return
    }
    last.current = performance.now()
    tell('')
    net.serve([d.rev, ...v].map(String))
    play('tap')
  }
  const grid = (n: number, label: (k: number) => string, enabled: (k: number) => boolean = () => true, cols = 4) => (
    <div className="pairGrid" style={{ gridTemplateColumns: 'repeat(' + cols + ',minmax(0,1fr))' }}>
      {Array.from({ length: n }, (_, k) => (
        <button
          key={k}
          aria-label={'Ô ' + (k + 1) + ' ' + label(k)}
          disabled={!enabled(k)}
          onClick={() => send(g === 'fruit' ? k % 4 : g==='draw'?d.guesses[k]:k, g==='farm'||g==='hotel'?supply:+vertical)}
        >
          <span key={label(k)}>
            {g === 'hotel' ? (
              <>
                <svg viewBox="0 0 110 100" style={{ filter: 'hue-rotate(' + k * 47 + 'deg)' }} aria-hidden="true">
                  <Mochi pose={b[k] === 2 ? 'sleep' : b[k] === 1 ? 'clap' : 'sit'} />
                </svg>
                {label(k).split('\n')[1]}
              </>
            ) : (
              label(k)
            )}
          </span>
        </button>
      ))}
    </div>
  )
  let hint = '',
    board
  if (g === 'hotel' || g === 'farm') {
    const cat=g==='hotel',options=cat?(i?toolsForCats:feed):seeds
    hint=cat?(i?'Chọn dụng cụ rồi chạm mèo đã ăn':'Cho ăn đúng món · Chạm 🌙 để ru ngủ')+' · Chuỗi '+d.combo:
      (i?'Tưới mầm để cây lớn':'Chọn hạt rồi chạm đất · Chạm quả chín để hái')+' · Đơn '+seeds[d.request]+' +2 ⭐'
    board=<>
      {(cat||!i)&&<div className="pairActions supplies">{options.map((v,k)=><button key={v} aria-pressed={supply===k} onClick={()=>select(k)}>{v}{!cat?' +'+(k+1):''}</button>)}</div>}
      {grid(6,k=>{
        const stage=b[k],sec=Math.ceil((d.ripe[k]-elapsed())/1000)
        return cat?'🐱\n'+[feed[d.visits[k]],toolsForCats[(d.visits[k]+k)%3],'🌙 Ru ngủ'][stage]:
          !stage?'🟫\nGieo hạt':stage===1?'🌱\nTưới nước':sec>0?'🌿\n'+sec+' giây':seeds[d.crops[k]].split(' ')[0]+'\nHái quả'
      },k=>+(b[k]===1)===i&&(cat||b[k]!==2||elapsed()>=d.ripe[k]),3)}
    </>
  } else if (g === 'kitchen') {
    hint='Đổi đơn bằng phiếu · '+(d.level>1?'Canh giữa chừng rồi nhấc đúng lúc để nhận 3 sao':'Nhấc đúng lúc để nhận 3 sao')
    board=<Kitchen pots={d.pots} me={i} level={d.level} elapsed={elapsed} send={send}/>
  } else if (g === 'secret') {
    hint = 'Đọc cho bé kia '+d.clues.map(k=>toys[k]).join(' → ')+' · '+(d.keys[i]===d.clues.length?'Đã mở ổ!':'Nhập hình thứ '+(1+d.keys[i]))
    board = grid(
      6,
      (k) => toys[k],
      () => d.keys[i]<d.clues.length,
      3,
    )
  } else if (g === 'draw') {
    hint = turn ? 'Vẽ cho bé kia đoán · ' + words[d.secret] : 'Bé kia đang vẽ gì nhỉ?'
    board = (
      <>
        <Sketch rev={d.rev} busy={!!s.pending.length||s.link!=='on'||!!m.result} key={d.step} lines={d.lines} send={send} draw={turn} />
        {!turn &&
          grid(
            d.guesses.length,
            (k) => words[d.guesses[k]],
            () => true,
            3,
          )}
      </>
    )
  } else if (g === 'claw') {
    hint = 'Gắp ' + toys[d.clawTarget] + ' · Còn ' + (10 - d.count[i]) + ' xu'
    const locked=!!d.keys[i],price=locked?d.stakes[i]:d.count[i]>=9?1:bet
    board = <><div className="pairActions">
      {[1,2].map(k=><button key={k} disabled={locked||k+d.count[i]>10} aria-pressed={price===k} onClick={()=>stake(k)}>{k===1?'1 xu · 3 ⭐':'2 xu · 7 ⭐'}</button>)}
    </div><Crane elapsed={elapsed} level={d.level} price={price} axis={d.keys[i]} left={10 - d.count[i]} grab={() => send(price-1)} /></>
  } else if (g === 'fruit') {
    hint = d.keys[i] ? 'Hộp đầy rồi!' : 'Thả ' + fruit[d.nextFruit] + ' · Chạm một cột'
    board = <><div className="pairActions"><button disabled={d.swapped[i]||!!d.keys[i]} onClick={()=>send(4)}>{d.reserve[i]<0?'Cất quả':'Đổi với '+fruit[d.reserve[i]]}</button><b>Sắp tới {fruit[d.afterFruit]}</b></div>{grid(
      16,
      (k) => fruit[a[k] - 1] || '·',
      (k) => !a[k % 4],
    )}</>
  } else if (g === 'cats') {
    hint = 'Mèo dài ' + pack(d.level)[d.count[i]] + ' ô · Đặt từ ô đầu'
    board = (
      <>
        <small>Tiếp theo · {pack(d.level).slice(d.count[i]+1,d.count[i]+4).join(' → ')||'Hết giỏ'}</small>
        {grid(
          16,
          (k) => (a[k] === 9 ? '🧶' : a[k] ? toys[a[k]] : '＋'),
          (k) => !a[k],
        )}
        <div className="pairActions">
          <button onClick={() => rotate(!vertical)}>↻ {vertical ? 'Dọc ↓' : 'Ngang →'}</button>
          <button disabled={!d.count[i]} onClick={()=>send(17)}>Lùi một mèo</button>
          <button onClick={() => send(16)}>Xếp lại</button>
        </div>
      </>
    )
  } else if (g === 'fashion') {
    hint = d.show[i] !== -1 ? 'Đã chốt · Chờ bé kia' : styleBrief(d.target,d.step).map((k,r)=>['Tóc','Váy','Giày'][r]+' '+themes[k]).join(' · ')
    board = (
      <>
        <div className="runway">
          <Model code={look} />
          {d.step > 0 && (
            <div>
              <small>Đối thủ vòng trước</small>
              <Model code={d.points[j]} />
            </div>
          )}
        </div>
        {outfits.map((line, r) => (
          <div key={r} className="pairActions">
            {line.map((icon, k) => {
              const n = (k + r + d.step) % 4
              return (
                <button
                  key={icon}
                  aria-pressed={((look >> (r * 2)) & 3) === n}
                  onClick={() => dress((look & ~(3 << (r * 2))) | (n << (r * 2)))}
                >
                  {line[n]}
                </button>
              )
            })}
          </div>
        ))}
        <button className="go" disabled={d.show[i] !== -1} onClick={() => send(look)}>
          Lên sàn diễn
        </button>
      </>
    )
  } else if (g === 'budget') {
    hint = (turn ? 'Lượt bé' : 'Chờ bé kia') + ' · ' + d.count[i] + '/4 món · ' + d.points[i] + '/'+allowanceFor(d.step)+' nghìn'
    board = grid(
      12,
      (k) =>
        b[k]
          ? b[k] === i + 1
            ? '🩷'
            : '💙'
          : ['🍪', '🥭', '🍰', '🍓', '🍇', '🧁', '🥑', '🍊', '🥛', '🍡', '🧋', '🍫'][k] +
            '\n' +
            costs[(k + d.target) % 12] +
            'k',
      (k) => turn && !b[k],
    )
  } else if (g === 'hide') {
    hint = turn
      ? d.hiding
        ? 'Đã trốn! Chờ bé kia tìm'
        : 'Chọn chỗ trốn'
      : d.hiding
        ? 'Còn ' + (3 - d.guess) + ' lần tìm'
        : 'Chờ Mochi trốn'
    board = grid(
      12,
      (k) =>
        d.hidden === k
          ? '🐈'
          : a[k] && d.hiding
            ? '🐾 '+(a[k]-1)
            : ['🧺', '🛏️', '🧸', '🎁', '🪴', '🪑', '🛋️', '🏠', '🛍️', '🪣', '📚', '🎪'][k],
      (k) => (turn ? !d.hiding : d.hiding && !a[k]),
    )
  } else {
    const move = g === 'move',
      p = d.pos[move ? 0 : i]
    hint = move
      ? i
        ? 'Bé đẩy dọc ↑ ↓'
        : 'Bé đẩy ngang ← →'
      : (turn ? 'Lượt bé ' : 'Đợi một lượt ') + (i ? '🐰' : '🐱') + (d.keys[i] ? ' · 🧭 Cách rương '+d.radar+' bước' : ' · Lấy chìa')
    board = grid(
      16,
      (k) =>
        move
          ? k === p
            ? '🛋️'
            : d.obstacles.includes(k)
              ? '🪴'
              : k === (d.step % 2 ? 0 : 15)
                ? '🎯'
                : '·'
          : (d.pos[0] === k ? '🐱' : '') + (d.pos[1] === k ? '🐰' : '') ||
            (d.tiles[k]|| (d.trail[0][k]?'🐾 '+d.trail[0][k]:'·')),
      (k) => dist(k, p) === 1 && (move ? !d.obstacles.includes(k) && +(row(k) !== row(p)) === i : turn&&d.tiles[k]!=='🪨'),
    )
  }
  return (
    <div className="pairBoard" data-kind={g}>
      <div className="pairHead">
        <small>
          {d.series.length > 1
            ? '🏆 ' +
              (d.stage + 1) +
              ' / ' +
              d.series.length +
              ' · ' +
              Math.max(0, Math.ceil(45 * (d.stage + 1) - elapsed() / 1000)) +
              ' giây'
            : together(g)
              ? 'CÙNG CHƠI'
              : 'ĐỐI KHÁNG'}
        </small>
        <h2>
          {duo[g].icon} {duo[g].name}
        </h2>
        <p>{duo[g].text}</p>
        <strong>{hint}</strong>
        <p role="status">
          {tip || d.feedback[i] || '✦'} ·{' '}
          {together(g) ? 'Điểm chung ' + d.scores[i] : 'Bé ' + d.scores[i] + ' — ' + d.scores[j]}
        </p>
      </div>
      <div className="pairPlay">{board}</div>
    </div>
  )
}
function Crane({ elapsed, axis, left, grab,level,price }: { level:number;price:number;elapsed: () => number; axis: number; left: number; grab: () => void }) {
  const ref = useRef<HTMLDivElement>(null),
    canvas = useRef<HTMLCanvasElement>(null)
  const model = useRef<ReturnType<typeof import('../art/claw').machine> | null>(null)
  const { solid } = useView()
  useEffect(() => {
    let active = true
    const el = canvas.current,
      lost = () => failed()
    el?.addEventListener('webglcontextlost', lost)
    if (solid)
      import('../art/claw')
        .then(({ machine }) => {
          if (active && canvas.current) model.current = machine(canvas.current)
        })
        .catch(() => {
          if (active) failed()
        })
    return () => {
      active = false
      el?.removeEventListener('webglcontextlost', lost)
      model.current?.dispose()
      model.current = null
    }
  }, [solid])
  useEffect(() => {
    let id = 0
    const tick = () => {
      const e = ref.current
      if (!e) return
      model.current?.draw(axis ? axis - 1 : clawPos(elapsed(),clawPeriod(0,price,level),4), axis ? clawPos(elapsed(),clawPeriod(1,price,level),3) : 0)
      e.style.setProperty('--x', String(axis ? axis - 1 : clawPos(elapsed(),clawPeriod(0,price,level),4)))
      e.style.setProperty('--y', String(axis ? clawPos(elapsed(),clawPeriod(1,price,level),3) : 0))
      id = requestAnimationFrame(tick)
    }
    tick()
    return () => cancelAnimationFrame(id)
  }, [axis, elapsed,price,level])
  return (
    <>
      <div className="cabinet" ref={ref}>
        {toys.map((t) => (
          <span key={t}>{t}</span>
        ))}
        <i />
        {solid && <canvas ref={canvas} />}
      </div>
      <div className="pairActions">
        <button className="go" disabled={!left} onClick={grab}>
          {axis ? 'Gắp ngay ↓' : 'Chốt cột ↔'}
        </button>
      </div>
    </>
  )
}
