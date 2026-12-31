import {useState} from 'react'
import {menu,pantry,tools,type Stove} from '../../shared/adventure'
import {useBeat} from './MatchParts'
export function Kitchen({pots,me,level,elapsed,send}:{pots:Stove[];me:number;level:number;elapsed:()=>number;send:(x:number,y:number)=>void}){
 const [slot,choose]=useState(0),p=pots[slot],dish=menu[p.id]
 useBeat(80,pots.some(v=>v.prep===4))
 const time=elapsed()-p.heat,goal=1600+dish[4]*550,windowMs=Math.max(950,2500-level*110)
 const waiting=(p.prep===3||p.prep===5)&&p.chef!==me
 return <div className="kitchenPlay">
 <div className="tickets">{pots.map((v,k)=><button key={k} aria-pressed={slot===k} onClick={()=>choose(k)}>
 {menu[v.id][0]}<small>{v.prep<3?v.prep+'/3 nguyên liệu':v.prep===4?elapsed()-v.heat>=1600+menu[v.id][4]*550?'🔥 Nhấc ngay':'Đang nấu':v.chef===me?v.prep===3?'Bé bật bếp':'Bé giao món':'Chờ bé kia'}</small></button>)}</div>
 <div className="potScene" data-hot={p.prep===4}><div>{p.prep===5?dish[0].split(' ')[0]:p.prep===4?tools[dish[4]].split(' ')[0]:'🥣'}</div>
 {dish.slice(1,4).map(k=><span key={k} data-done={!!(p.stars&(1<<Number(k)))||p.prep>=4}>{pantry[Number(k)]}</span>)}</div>
 {waiting?<p>Chuyển cho bé kia rồi! Bé có thể làm đơn còn lại.</p>:p.prep<3?<div className="prepGrid">{pantry.map((item,k)=><button key={item} disabled={!!(p.stars&(1<<k))} onClick={()=>send(k,slot)}>{item}</button>)}</div>:
 p.prep===3?<><b>Chọn {tools[dish[4]]} để bắt đầu nấu</b><div className="pairActions">{tools.map((t,k)=><button key={t} onClick={()=>send(8+k,slot)}>{t}</button>)}</div></>:
 p.prep===4?<><progress max={goal+windowMs} value={time}/><button className="go" disabled={time<goal} onClick={()=>send(11,slot)}>{time<goal?'Chờ '+((goal-time)/1000).toFixed(1)+' giây':time<=goal+windowMs?'Nhấc bếp ngay · 3 sao':'Hơi quá lửa · Nhấc lấy 1 sao'}</button></>:
 <button className="go" onClick={()=>send(12,slot)}>Giao cho khách · +{p.stars} ⭐</button>}
 </div>
}
