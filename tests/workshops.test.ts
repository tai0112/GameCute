import {expect,it} from 'vitest'
import {startPair,playPair,pairView,type Pair,dist,words,clawPeriod} from '../shared/duo'
import {challengeOrder,packOptions,validCraft,order,validOrder,recallOrder} from '../shared/shops'
import {station,cook,heatTime,recipeSteps,menu,obstacles} from '../shared/adventure'

function act(d:Pair,i:number,t:number,...args:number[]){
 return playPair(d,i,[d.local[i],...args].map(String),t)
}
it('gieo, tưới, chờ chín và thưởng đúng mùa',()=>{
 const d=startPair('farm',1,0)
 expect(act(d,0,0,0,0)).toBe(true)
 expect(act(d,1,200,0)).toBe(true)
 expect(act(d,0,1999,0)).toBe(false)
 expect(act(d,0,2000,0)).toBe(true)
 expect(d.scores).toEqual([3,3])
 expect(d.request).not.toBe(0)
})
it('mèo có sở thích riêng và thưởng khi đổi mèo',()=>{
 const d=startPair('hotel',1,0)
 act(d,0,0,0,1)
 expect(d.boards[0][0]).toBe(0)
 for(let x=0;x<3;x++){
   const t=1000+x*1000
   expect(act(d,0,t,x,x)).toBe(true)
   expect(act(d,1,t+300,x,2*x%3)).toBe(true)
   expect(act(d,0,t+600,x)).toBe(true)
 }
 expect(d.scores).toEqual([5,5])
})
it('sáu món đều nấu được, phải đổi người và đúng thứ tự',()=>{
 menu.forEach((dish,id)=>{
   const p=station(id)
   expect(cook(p,0,recipeSteps[id][2],0,8)).toBe(false)
   for(const k of recipeSteps[id])expect(cook(p,0,k,0,8)).toBe(true)
   expect(cook(p,0,8+dish[4],0,8)).toBe(false)
   expect(cook(p,1,8+dish[4],0,8)).toBe(true)
   expect(cook(p,1,13+dish[4],100,8)).toBe(false)
   expect(cook(p,1,13+dish[4],heatTime(id)/2,8)).toBe(true)
   expect(cook(p,1,11,heatTime(id)+100,8)).toBe(true)
   expect(cook(p,0,12,heatTime(id)+500,8)).toBe(true)
   expect(p.stars).toBe(3)
 })
})
it('không lộ rương, kiểm tra la bàn và đường đi qua chậu cây',()=>{
 for(let seed=0;seed<100;seed++){
   const d=startPair('treasure',1,seed)
   expect(pairView(d,0).tiles).not.toContain('💎')
   expect(pairView(d,0).radar).toBe(-1)
   d.keys[0]=1
   expect(pairView(d,0).radar).toBeGreaterThan(0)
   const reachable=new Set([0])
   for(const from of reachable)for(let k=0;k<16;k++)if(!obstacles(seed).includes(k)&&dist(from,k)===1)reachable.add(k)
   expect(reachable.has(15)).toBe(true)
 }
})
it('lùi một mèo trả điểm và ô, chỉ cất quả một lần mỗi lượt',()=>{
 const c=startPair('cats',1,0),original=c.boards[0].slice()
 act(c,0,0,4,0)
 expect(act(c,0,300,17)).toBe(true)
 expect(c.boards[0]).toEqual(original)
 expect(c.scores[0]).toBe(0)
 const d=startPair('fruit',1,0)
 act(d,0,0,4)
 expect(d.reserve[0]).toBe(0)
 expect(act(d,0,300,4)).toBe(false)
 expect(act(d,0,600,1)).toBe(true)
 expect(act(d,0,900,4)).toBe(true)
 expect(pairView(d,0).nextFruit).toBe(0)
})
it('gắp nhanh tốn hai xu và chốt tốc độ cho cả hai trục',()=>{
 const d=startPair('claw',3,0)
 expect(act(d,0,0,1)).toBe(true)
 expect(act(d,0,clawPeriod(1,2,3)*2,0)).toBe(true)
 expect(d.scores[0]).toBe(7)
 expect(d.count[0]).toBe(2)
})
it('mật mã ba hình và sáu lựa chọn không trùng cho mỗi từ',()=>{
 const d=startPair('secret',12,111)
 for(const i of [0,1])for(const k of pairView(d,1-i).clues)expect(act(d,i,0,k)).toBe(true)
 expect(d.scores).toEqual([1,1])
 for(let seed=0;seed<words.length;seed++){
   const s=startPair('draw',3,seed),v=pairView(s,1)
   expect(new Set(v.guesses).size).toBe(6)
   expect(v.guesses).toContain(pairView(s,0).secret)
 }
})
it('mọi hộp quà đều xếp được, thời gian ủ có hai giới hạn',()=>{
 const seen=new Set<string>()
 for(let level=1;level<=12;level++)for(let n=0;n<40;n++){
   const c=challengeOrder('test',level,n)
   seen.add(c.holes.join())
   expect(validCraft('parcel','test',level,n,packOptions(c.holes,[])[0].map(String))).toBe(true)
   const brew=(ms:number)=>validCraft('tea','test',level,n,[c.tea,c.milk,ms].map(String))
   expect(brew(c.brew-1)).toBe(false)
   expect(brew(c.brew)).toBe(true)
   expect(brew(c.brew+1200)).toBe(false)
 }
 expect(seen.size).toBeGreaterThan(10)
})
it('trí nhớ đổi cặp, hoa cùng màu thay thế được',()=>{
 expect(recallOrder(['1','2','3'],2)).toEqual(['2','1','3'])
 const o=order('bloom','test',2,0)
 expect(validOrder('bloom','test',2,0,o.pattern.map(v=>v==='🌷'?'🌸':v==='🌻'?'🌼':v))).toBe(true)
})
