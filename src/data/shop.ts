import type {RoomDecor,RoomSpace} from '../engine/plan'

export type ShopCategory='prop'|'wall'|'floor'|'rug'|'accent'
export interface ShopItem {
  id:string; category:ShopCategory; room:RoomSpace|'all'; name:string; icon:string
  price:number; desc:string; swatch?:{a:string;b:string}
}
const props:Record<RoomSpace,string[]>={
  khach:['khung 🖼️ Khung ảnh','bong 🎈 Bóng bay','tra 🫖 Bộ ấm trà','hoa 💐 Bình hoa','den 💡 Đèn phòng khách'],
  ngu:['gau 🧸 Gấu bông','den 🌙 Đèn ngủ','cay 🪴 Chậu cây','tranh 🖼️ Tranh treo','tinhdau 🪻 Bình tinh dầu'],
  tam:['nen 🕯️ Nến thơm','vit 🐥 Vịt vàng','cay 🌿 Lá xanh','khay 🧺 Khay gỗ','den ✨ Đèn trang trí'],
}
export const SHOP_ITEMS:ShopItem[]=[]
for(const room of Object.keys(props) as RoomSpace[]){
  props[room].forEach((line,index)=>{
    const [key,icon,...title]=line.split(' ')
    SHOP_ITEMS.push({id:room+'-'+key,room,category:'prop',icon,name:title.join(' '),price:index*30,desc:'Bày hoặc cất riêng từng món.'})
  })
}
const surfaces={wall:'🖼️ Tường',floor:'🪵 Sàn',rug:'🧶 Thảm',accent:'🎀 Điểm nhấn'}
for(const category of Object.keys(surfaces) as (keyof typeof surfaces)[]){
  for(const [key,name,a,b] of [['dem','Đêm tím','#aca4e9','#f9dcff'],['dao','Đào hồng','#ffc1ce','#fff3da'],['bac','Bạc hà','#a3e0d2','#e0fff1'],['kem','Kem mật','#ffda9f','#fff2d5']]){
    const [icon,...title]=surfaces[category].split(' ')
    SHOP_ITEMS.push({id:category+'-'+key,category,room:'all',name:title.join(' ')+' · '+name,icon,price:60,swatch:{a,b},desc:'Dùng được cho cả ba phòng.'})
  }
}
export const SHOP_BY_ID=new Map(SHOP_ITEMS.map(item=>[item.id,item]))
export const isOwnedDecor=(id:string,owned:readonly string[])=>SHOP_BY_ID.get(id)?.price===0||owned.includes(id)
const basics=(space:RoomSpace)=>SHOP_ITEMS.filter(t=>t.room===space&&!t.price).map(t=>t.id)
export const defaultDecorFor=(space:RoomSpace):RoomDecor=>({wall:'#ffe6ef',dot:'#ffffff',floorA:'#ffe7ce',floorB:'#ffdbbe',rug:'#ffc5d7',accent:'#bd91ed',props:basics(space)})
export function isItemActiveInDecor(room:RoomDecor|undefined,space:RoomSpace,item:ShopItem){
  const d=room??defaultDecorFor(space),k=item.category
  if(k==='prop')return (d.props??basics(space)).includes(item.id)
  return d[k==='floor'?'floorA':k]===item.swatch?.a
}
export function applyShopItemToDecor(room:RoomDecor|undefined,space:RoomSpace,item:ShopItem):RoomDecor{
  const d=room??defaultDecorFor(space),k=item.category
  if(item.room!=='all'&&item.room!==space)return d
  if(k==='prop'){
    const current=d.props??basics(space)
    return {...d,props:current.includes(item.id)?current.filter(id=>id!==item.id):[...current,item.id]}
  }
  const {a,b}=item.swatch!
  return k==='wall'?{...d,wall:a,dot:b}:k==='floor'?{...d,floorA:a,floorB:b}:{...d,[k]:a}
}
export const WELCOME_COINS=100
const reward=(n:number,first:boolean)=>Math.round(n/(first?1:4))
export const playCoins=(level:number,first:boolean)=>reward(12+level*2,first)
export const studioCoins=(level:number,cells:number,first:boolean)=>reward(10+Math.ceil(level/5)+cells,first)
export const marketCoins=(level:number,first:boolean)=>reward(15+level*2,first)
export const starterCoins=(done:number[],fairs:number[],stars:number[])=>WELCOME_COINS+
  done.reduce((sum,n)=>sum+playCoins(n,true),0)+fairs.reduce((sum,n)=>sum+marketCoins(n,true),0)+stars.reduce((sum,n)=>sum+studioCoins(n,6,true),0)
