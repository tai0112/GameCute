import {useEffect,useRef,useState} from 'react'
import {challengeOrder,spaces} from '../../shared/shops'
import {play} from '../ui/audio'
export function Craft({id,round,level,tea,done}:{id:string;round:number;level:number;tea:boolean;done:(a:string[])=>void}){
 const c=challengeOrder(id,level,round)
 const [pours,pour]=useState([0,0]),[slot,select]=useState(c.first),[placed,place]=useState<number[]>([]),[r,rotate]=useState(0),[note,tell]=useState('')
 const timer=useRef(0)
 const stop=()=>{clearInterval(timer.current);timer.current=0}
 useEffect(()=>stop,[])
 const adjust=(delta:number)=>pour(old=>old.map((v,k)=>slot===k?Math.max(0,Math.min(250,v+delta)):v))
 const goal=[c.tea,c.milk]
 if(tea)return <div className="craft">
   <strong>Giữ vòi để rót · Sai số ±{c.margin} ml</strong>
   <div className="beakers">{pours.map((v,k)=><button key={k} aria-pressed={slot===k} onClick={()=>select(k)}>
   <div className="beaker"><div style={{height:v/2.5+'%',background:k?'#fff1c9':'#c67343'}}/><i style={{bottom:goal[k]/2.5+'%'}}/></div>
   {k?'Sữa':'Trà'} · {v}/{goal[k]} ml {Math.abs(v-goal[k])<=c.margin?'✓':''}</button>)}</div>
   <div className="pourRow"><button onClick={()=>adjust(-5)}>−5</button>
   <button className="go" style={{touchAction:'none',userSelect:'none'}} onPointerDown={e=>{if(!e.isPrimary)return;stop();e.currentTarget.setPointerCapture(e.pointerId);adjust(5);timer.current=window.setInterval(()=>adjust(5),42)}} onLostPointerCapture={stop} onPointerUp={stop} onPointerCancel={stop} onClick={e=>{if(!e.detail)adjust(5)}}>Rót {slot?'sữa':'trà'}</button>
   <button onClick={()=>adjust(5)}>+5</button></div>
   <button disabled={!pours.every((v,k)=>Math.abs(v-goal[k])<=c.margin)} onClick={()=>done(pours.map(String))}>Đổ vào bình lắc</button>
 </div>
 const icons=['🧸','🍫','💌'],used=placed.map((v,i)=>spaces(i,v%9,Math.floor(v/9)))
 function put(k:number){
   const cells=spaces(placed.length,k,r)
   if(cells.some(v=>v<0||used.flat().includes(v)||c.holes.includes(v)))return tell('Vướng rồi! Xoay món hoặc thử ô khác nhé.')
   play('place');tell('');rotate(0)
   if(placed.length===2)done([...placed,k+9*r].map(String))
   else place([...placed,k+9*r])
 }
 const preview=spaces(placed.length,4,r)
 return <div className="craft"><strong>Đặt {icons[placed.length]} · Chạm ô làm tâm ★</strong>
 <div className="packArea"><div className="packGrid">{Array.from({length:9},(_,k)=><button key={k} disabled={used.flat().includes(k)||c.holes.includes(k)} onClick={()=>put(k)}>{c.holes.includes(k)?'☁️':icons[used.findIndex(v=>v.includes(k))]||'＋'}</button>)}</div>
 <div><div className="packingPreview">{Array.from({length:9},(_,k)=><i key={k}>{k===4?'★':preview.includes(k)?icons[placed.length]:''}</i>)}</div>
 <button onClick={()=>rotate((r+1)%4)}>↻ Xoay</button><button disabled={!placed.length} onClick={()=>place(placed.slice(0,-1))}>Lùi món</button></div></div>
 <small>{note||'Mây là lớp lót. Lấp kín các ô còn lại.'}</small></div>
}
