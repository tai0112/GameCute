import { isDuo,type Duo } from './duo'
export const shops = {
  tea: {name:'🧋 Trà sữa', text:'Ủ trà theo độ đậm, canh lượng trà và sữa rồi lắc theo hướng.'},
  cake: {name:'🧁 Tiệm bánh', text:'Chọn bột, canh nhiệt rồi bắt kem qua các chấm trên bánh.'},
  till: {name:'🛒 Thu ngân', text:'Nhập số lượng từng mặt hàng, trừ giảm giá và trả tiền thừa.'},
  bloom: {name:'💐 Tiệm hoa', text:'Đọc đơn theo loại hoặc tông màu. Có thể phối các loại cùng tông.'},
  parcel: {name:'🎁 Gói quà', text:'Xoay và xếp ba món vừa hộp, tránh hai ô lót xốp, rồi buộc nơ.'},
  echo: {name:'🐾 Mèo ghi nhớ', text:'Nhớ dãy, xem mũi tên rồi đọc xuôi, ngược hoặc đổi chỗ từng đôi.'}
}
export type ShopMode = keyof typeof shops
export const isShop = (mode:string): mode is ShopMode|Duo => Object.hasOwn(shops,mode)||isDuo(mode)
export const shift = (n:number) => n<=4?'Sáng dịu dàng':n<=8?'Giờ tan học':'Lễ hội sao'
export const notes = [1,2,5,10,20,50,100]
export const flowers = ['🌷','🌼','🌹','🌻','🪻','🌸']
export const faces = ['🐰','🐱','🐶','🐼','🐸','🐥']
const goods = ['🍎','🍇','🥛','🍪','🍉','🥐','🥕','🧀']
export function order(mode:ShopMode,id:string,level:number,round:number){
  let seed = 17
  for(const c of id+'-'+level+'-'+round) seed = Math.imul(seed ^ c.charCodeAt(0),16777619)
  const pick = (n:number) => ((seed = Math.imul(seed,1664525)+1013904223 | 0)>>>8)%n
  const tier = Math.floor((level-1)/4)
  const options = mode==='tea' ? [['🍓 Dâu','🍵 Matcha','🥭 Xoài','🍫 Cacao'],['0% đường','50% đường','100% đường'],['Không đá','Ít đá','Nhiều đá'],['⚫ Trân châu','🍮 Pudding','🥥 Thạch dừa','🫘 Đậu đỏ']]
    : mode==='cake' ? [['🍫 Cacao','🌾 Vani','🍵 Matcha'],['🍓 Kem dâu','🥛 Kem sữa','🫐 Kem việt quất'],['🍒','🍪','🌈','🍑'],['⭐','💗','🎀']]
    : mode==='parcel' ? [['🧸','🪆','🎨','🚂'],['🩷 Hồng','💙 Lam','💛 Vàng'],['🎀 Nơ','🌸 Hoa','🦋 Bướm'],['💌','🍀','🔔']] : []
  if(mode!=='tea' && level<5) options.splice(3)
  if(mode==='tea' && level>=7) options.push(['🍯 Mật ong','🌿 Bạc hà','🌼 Hoa nhài'])
  const recipe = options.map(row=>row[pick(row.length)])
  const choices = mode==='echo'?faces:flowers
  const pattern = Array.from({length:3+Math.floor(level/3)},()=>choices[pick(choices.length)])
  const recall=(round+tier)%(tier===2?3:2)
  const tones=mode==='bloom'&&(round+level)%2===0
  const stock = [...goods]
  const items = Array.from({length:2+tier},()=>({icon:stock.splice(pick(stock.length),1)[0],price:5+pick(15+level),qty:tier?1+pick(2):1}))
  const discount = level>=4?1+pick(8):0
  const total = items.reduce((a,b)=>a+b.price*b.qty,0)-discount
  const paid = (Math.floor(total/50)+1)*50
  return {recall,tones,options,recipe,choices,pattern,items,discount,paid,change:paid-total}
}
export const palette=['Hồng','Vàng','Đỏ','Vàng','Tím','Hồng']
export const tone=(v:string)=>palette[flowers.indexOf(v)]
export function recallOrder(a:string[],rule:number){
  return rule===0?a:rule===1?[...a].reverse():a.map((v,k)=>a[k^1]??v)
}
export function scanCode(item:{icon:string;qty:number}){return item.icon+'×'+item.qty}
export function validOrder(mode:ShopMode,id:string,level:number,round:number,answer:unknown){
  if(!Array.isArray(answer)||answer.length>64||answer.some(x=>typeof x!=='string'||x.length>32)) return false
  const o=order(mode,id,level,round)
  if(mode==='till'){
    const cash=answer.slice(o.items.length)
    return o.items.every((it,i)=>scanCode(it)===answer[i]) && cash.every(x=>notes.map(String).includes(x)) && cash.reduce((a,b)=>a+Number(b),0)===o.change
  }
  if(mode==='tea'||mode==='parcel'){
    if(!validCraft(mode,id,level,round,answer.slice(o.recipe.length)))return false
    return o.recipe.every((v,i)=>answer[i]===v)
  }
  if(mode==='echo')return JSON.stringify(answer)===JSON.stringify(recallOrder(o.pattern,o.recall))
  if(mode==='bloom'&&o.tones)return answer.every(x=>flowers.includes(x))&&answer.map(tone).sort().join()===o.pattern.map(tone).sort().join()
  if(mode==='cake')return o.recipe.every((v,k)=>answer[k]===v)&&answer.length===o.recipe.length+1&&answer.at(-1)===icingTarget(level,round).map(p=>p[0]).join('-')
  const expected=mode==='bloom'?o.pattern:o.recipe
  const arrange=(v:string[])=>mode==='bloom'?[...v].sort():v
  return JSON.stringify(arrange(answer))===JSON.stringify(arrange(expected))
}

export const icingTarget=(level:number,round:number)=>Array.from({length:level<6?3:5},(_,k)=>[level<6?38+k*72:26+k*42,34+((k+round)%2?12:-12)])
// Enumerate packings once. Every generated pair of blocked cells has a solution.
const layouts=new Map<string,number[][]>()
function enumerate(placed:number[],used:number[]){
 if(placed.length===3){
   const key=Array.from({length:9},(_,k)=>k).filter(k=>!used.includes(k)).join(',')
   if(!layouts.has(key))layouts.set(key,[])
   layouts.get(key)!.push(placed)
   return
 }
 for(let v=0;v<36;v++){
   const cells=spaces(placed.length,v%9,Math.floor(v/9))
   if(cells.every(k=>k>=0&&!used.includes(k)))enumerate([...placed,v],[...used,...cells])
 }
}
export function packOptions(holes:number[],placed:number[]){
 if(!layouts.size)enumerate([],[])
 return (layouts.get(holes.join(','))??[]).filter(a=>placed.every((v,i)=>a[i]===v))
}
export function challengeOrder(id:string,level:number,round:number){
 let n=level*47+round*71
 for(const c of id)n=(Math.imul(n,31)+c.charCodeAt(0))>>>0
 const milk=50+25*(n%5),tea=100+25*((n>>>5)%6)
 const cut=(n>>>8)%4
 if(!layouts.size)enumerate([],[])
 const keys=Array.from(layouts.keys())
 const holes=level===1&&round===0?[[0,1],[2,5],[3,6],[7,8]][cut]:keys[n%keys.length].split(',').map(Number)
 const brew=1000+((n>>>7)%3)*550
 return {brew,milk,tea,holes,first:n%2,margin:level<=4?10:5}
}
export function spaces(piece:number,pos:number,rotation:number){
 const shapes=[[[0,0],[0,1],[1,0]],[[0,0],[1,0]],[[0,0],[1,0]]]
 return shapes[piece].map(([a,b])=>{
   for(let j=0;j<rotation;j++) [a,b]=[-b,a]
   const x=pos%3+a,y=Math.floor(pos/3)+b
   return x>=0&&x<3&&y>=0&&y<3?y*3+x:-1
 })
}
export function validCraft(mode:ShopMode,id:string,level:number,round:number,a:string[]){
 if(mode!=='tea'&&mode!=='parcel')return !a.length
 if(a.length!==3||a.some(k=>!/^\d{1,4}$/.test(k)))return false
 const c=challengeOrder(id,level,round)
 if(mode==='tea')return +a[2]>=c.brew&&+a[2]<=c.brew+1100-level*35&&Math.abs(+a[0]-c.tea)<=c.margin&&Math.abs(+a[1]-c.milk)<=c.margin
 const all=[...c.holes,...a.flatMap((v,i)=>spaces(i,+v%9,Math.floor(+v/9)))]
 return a.every(v=>+v<36)&&!all.includes(-1)&&new Set(all).size===9
}
