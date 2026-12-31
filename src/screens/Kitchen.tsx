import {useState} from 'react'
import {menu,pantry,tools,methods,midway,recipeSteps,heatTime,type Stove} from '../../shared/adventure'
import {useBeat} from './MatchParts'
import {play} from '../ui/audio'

function CutBoard({item,finish,cancel}:{item:number;finish:()=>void;cancel:()=>void}){
 const [count,set]=useState(0)
 const stir=item===4||item===5, need=stir?4:3
 const hit=()=>{
   play('place')
   if(count+1>=need)finish()
   else set(count+1)
 }
 return <div className="cutting">
   <strong>{methods[item]} · {stir?'Khuấy theo vòng':'Vuốt qua từng vạch'} {count}/{need}</strong>
   <div className="cutSurface" data-stir={stir} onPointerDown={e=>e.currentTarget.setPointerCapture(e.pointerId)}
     onPointerMove={e=>{
       if(!e.currentTarget.hasPointerCapture(e.pointerId))return
       const b=e.currentTarget.querySelector('[aria-current=true]')?.getBoundingClientRect()
       if(b&&e.clientX>=b.left&&e.clientX<b.right&&e.clientY>=b.top&&e.clientY<b.bottom)hit()
     }}>
     {Array.from({length:need},(_,k)=><button key={k} aria-current={k===count} disabled={k!==count}
       onPointerDown={e=>{e.preventDefault();e.stopPropagation();e.currentTarget.parentElement!.setPointerCapture(e.pointerId);hit()}}
       onClick={e=>{if(!e.detail)hit()}}>{k<count?'✓':k+1}</button>)}
   </div>
   <button onClick={cancel}>Đổi nguyên liệu</button>
 </div>
}
export function Kitchen({pots,me,level,elapsed,send}:{pots:Stove[];me:number;level:number;elapsed:()=>number;send:(x:number,y:number)=>void}){
 const [slot,choose]=useState(0),p=pots[slot],dish=menu[p.id]
 const [item,pick]=useState(-1)
 useBeat(90,pots.some(v=>v.prep===4))
 const time=elapsed()-p.heat,goal=heatTime(p.id),windowMs=Math.max(950,2500-level*110)
 const waiting=(p.prep===3||p.prep===5)&&p.chef!==me
 const ids=recipeSteps[p.id], next=ids[p.prep]
 const valid=(k:number)=>ids.includes(k)&&!(p.stars&(1<<k))&&(level<5||next===k)
 const [note,tell]=useState('')
 return <div className="kitchenPlay">
 <div className="tickets">{pots.map((v,k)=><button key={k} aria-pressed={slot===k} onClick={()=>{choose(k);pick(-1);tell('')}}>
 {menu[v.id][0]}<small>{v.prep<3?v.prep+'/3 nguyên liệu':v.prep===4?elapsed()-v.heat>=heatTime(v.id)?'🔥 Nhấc ngay':!v.tended&&elapsed()-v.heat>=heatTime(v.id)*.35?midway[menu[v.id][4]]:'Đang nấu':v.chef===me?v.prep===3?'Bé bật bếp':'Bé giao món':'Chờ bé kia'}</small></button>)}</div>
 <div className="potScene" data-hot={p.prep===4}><Cooktop pot={p}/>
 {ids.map(k=><span key={k} data-done={!!(p.stars&(1<<k))||p.prep>=4}>{pantry[k]}</span>)}</div>
 {waiting?<p>Chuyển cho bé kia rồi! Bé có thể làm đơn còn lại.</p>:p.prep<3?
 valid(item)?<CutBoard key={slot+'-'+item} item={item} finish={()=>{send(item,slot);pick(-1)}} cancel={()=>pick(-1)}/>:
 <><b>{note||(level>=5?'Sơ chế theo thứ tự · '+methods[next]:'Chọn nguyên liệu trên phiếu rồi sơ chế')}</b>
 <div className="prepGrid">{pantry.map((v,k)=><button key={v} disabled={!!(p.stars&(1<<k))} onClick={()=>{
   tell(valid(k)?'':ids.includes(k)?'Tiếp theo · '+methods[next]:'Món này không cần '+v)
   pick(k)
 }}>{v}</button>)}</div></>:
 p.prep===3?<><b>Chọn {tools[dish[4]]} để bắt đầu nấu</b><div className="pairActions">{tools.map((t,k)=><button key={t} onClick={()=>send(8+k,slot)}>{t}</button>)}</div></>:
 p.prep===4?<><progress max={goal+windowMs} value={Math.max(0,time)}/>
 <div className="pairActions">
 {!p.tended&&level>1&&<button disabled={time<goal*.35} onClick={()=>send(13+dish[4],slot)}>{midway[dish[4]]} · +1 ⭐ nếu kịp</button>}
 <button className="go" disabled={time<goal} onClick={()=>send(11,slot)}>{time<goal?'Chờ '+((goal-time)/1000).toFixed(1)+' giây':time<=goal+windowMs?'Nhấc ngay · '+(level===1||p.tended?3:2)+' sao':'Quá lửa · Nhấc lấy 1 sao'}</button></div></>:
 <button className="go" onClick={()=>send(12,slot)}>Giao cho khách · +{p.stars} ⭐</button>}
 </div>
}

function Cooktop({pot}:{pot:Stove}){
 const tray=pot.prep===5
 const hot=pot.prep===4
 const colors=['#da493d','#ad765b','#ff9979','#ef822e','#fffdf4','#f8bd44','#ffcb68','#fbd973']
 return <svg viewBox="0 0 280 88" role="img" aria-label={tray?menu[pot.id][0]:hot?'Đang nấu':'Bát sơ chế'} className="cooktop">
   <ellipse cx="140" cy="76" rx="99" ry="8" fill="#b9563321"/>
   <g stroke="#aa7059" strokeWidth="2">
     <path d="M34 68L54 25Q57 20 68 20H212Q225 20 226 25L246 68Q248 77 238 77H42Q32 76 34 68" fill="#dc9574"/>
     <path d="M34 64L54 21Q57 16 68 16H212Q225 16 226 21L246 64Q248 71 238 71H42Q32 70 34 64" fill={hot?'#a75060':'#f9c58a'}/>
     {hot&&<ellipse cx="140" cy="55" rx="65" ry="16" stroke="#ffe5ad" strokeWidth="5" fill="#ff8151"/>}
     {tray?<ellipse cx="140" cy="48" rx="73" ry="26" fill="#fff8ed"/>:<>
       <path d="M80 30 Q89 71 140 68 Q191 71 200 30Z" fill={hot?'#76455f':'#79bdb9'} stroke="#743e55"/>
       <ellipse cx="140" cy="30" rx="60" ry="20" fill={hot?'#f8be68':'#fff9df'} stroke="#743e55" strokeWidth="3"/>
       {recipeSteps[pot.id].map((k,i)=>hot||pot.stars&(1<<k)?<g key={k} className="potBit" transform={'translate('+(109+31*i)+' '+(29+i%2*6)+')'}>
         <circle r="11" fill={colors[k]} stroke="#a9584055"/><path d="M-6 0Q-5 -6 1 -6" fill="none" stroke="white" strokeLinecap="round"/>
       </g>:null)}
       <path d="M130 55Q140 64 150 55" fill="none" stroke="#592948" strokeLinecap="round"/>
       {[119,161].map(x=><circle key={x} cx={x} cy="54" r="2.5" stroke="none" fill="#592948"/>)}
     </>}
   </g>
   {tray&&<text x="140" y="59" fontSize="52" textAnchor="middle">{menu[pot.id][0].split(' ')[0]}</text>}
   {hot&&<g fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" className="simmerLines">{[110,143,171].map(x=><path key={x} d={'M'+x+' 24q-9 -6 0 -13t0 -12'}/>)}</g>}
   <text x="217" y="47" textAnchor="middle" fontSize="25">{hot?tools[menu[pot.id][4]].split(' ')[0]:tray?'✨':'🥄'}</text>
 </svg>
}
