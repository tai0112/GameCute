export const pantry=['🍅 Cà chua','🍄 Nấm','🍤 Tôm','🥕 Cà rốt','🍚 Gạo','🥚 Trứng','🧀 Phô mai','🍝 Mì']
export const menu=[
 ['🍕 Pizza nấm',0,1,6,2],['🍤 Cơm tôm',2,4,5,0],['🍝 Mì sốt đỏ',7,0,6,1],
 ['🍲 Súp rau',1,3,0,1],['🍳 Trứng cuộn',5,3,6,0],['🥘 Cơm nướng',4,1,6,2],
] as const
export const tools=['🍳 Chảo','🍲 Nồi','♨️ Lò']
export function station(id:number){return {id,prep:0,tended:false,heat:-1,chef:0,stars:0}}
export type Stove=ReturnType<typeof station>
export function cook(p:Stove,actor:number,choice:number,ms:number,level:number){
 const dish=menu[p.id],target=heatTime(p.id)
 if(p.prep<3){
   if(!dish.slice(1,4).some(v=>v===choice)||p.prep<0)return false
   if(level>=5&&recipeSteps[p.id][p.prep]!==choice)return false
   const bit=1<<choice
   if(p.stars&bit)return false
   p.stars|=bit;p.prep++;p.chef=1-actor
 }else if(p.prep===3){
   if(actor!==p.chef||choice!==8+dish[4])return false
   p.heat=ms;p.prep++;p.stars=0
 }else if(p.prep===4){
   if(choice===13+dish[4] && !p.tended && ms-p.heat>=target*.35){
     p.tended=true
     return true
   }
   if(choice!==11||ms-p.heat<target)return false
   p.stars=ms-p.heat<=target+Math.max(950,2500-level*110)?(level===1||p.tended?3:2):1
   p.prep++;p.chef=1-actor
 }else{
   if(actor!==p.chef||choice!==12)return false
   p.prep++
 }
 return true
}
export function island(seed:number,step:number){
 // Mirror each tile so both paths have equal cost. The outside ring stays open.
 const t=Array(16).fill('') as string[]
 const n=(seed+step*7)%12
 const mark=(x:number,v:string)=>{t[x]=t[15-x]=v}
 mark([2,3,7][n%3],'🔑')
 const gem=[4,8,1][Math.floor(n/3)%3]
 mark(t[gem]?4:gem,'💎')
 mark(n%2?5:6,'🪨')
 mark(n%2?6:5,'🌀')
 const coin=[1,2,3,4,7].filter(k=>!t[k])
 mark(coin[n%coin.length],'🪙')
 return t
}

export const methods=['🍅 Cắt lát','🍄 Thái nấm','🍤 Bóc vỏ','🥕 Bào sợi','🍚 Vo gạo','🥚 Đánh trứng','🧀 Bào phô mai','🍝 Chia mì']
export const midway=['Lật mặt','Khuấy đều','Xoay khay']
export const heatTime=(id:number)=>2400+menu[id][4]*550
export const recipeSteps=[
  [1,0,6],[4,2,5],[0,7,6],[3,1,0],[5,3,6],[4,1,6],
]
export const pathways=[[5,10],[2,9],[6,8],[7,9],[4,11],[3,12]]
export const obstacles=(step:number)=>pathways[step%pathways.length]
export const styleBrief=(t:number,step:number)=>[t%4,(t+step)%4,(t+Math.floor((step+1)/2))%4]
export const feed=['🐟 Cá','🍗 Gà','🥣 Pate']
export const seeds=['🥕 Cà rốt','🌽 Bắp','🍓 Dâu']
export const toolsForCats=['🪮 Lược','🫧 Khăn','🧶 Len']
export const cropTime=[1800,3600,5100]
