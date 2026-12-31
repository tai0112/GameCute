import {obstacles,styleBrief,cropTime,cook,station,island} from './adventure'
export const duo = {
  hotel: { name: 'Khách sạn mèo', text: 'Đọc sở thích từng mèo. Chọn món ăn, nhờ bé kia chăm rồi ru ngủ. Chăm liên tiếp các mèo khác nhau được thưởng.', icon: '🐈' },
  kitchen: {
    name: 'Bếp công chúa',
    text: 'Hai đơn cùng lúc. Cùng sơ chế, đổi tay bật bếp, canh lửa rồi chuyển đĩa cho bé kia.',
    icon: '🍳',
  },
  secret: { name: 'Hai nửa bí mật', text: 'Đọc gợi ý trên máy mình cho bé kia, rồi cùng mở hai ổ khoá.', icon: '🔐' },
  claw: { name: 'Gắp thú bông', text: 'Chốt cột rồi canh hàng. Gắp đúng được 3 sao. Gắp nhanh tốn 2 xu, trúng được 7 sao.', icon: '🧸' },
  fruit: {
    name: 'Vườn trái cây',
    text: 'Thả quả vào cột. Hai quả giống nhau chạm nhau sẽ ghép thành quả lớn hơn.',
    icon: '🍉',
  },
  cats: { name: 'Ổ mèo xinh', text: 'Xoay và đặt mèo vào ô trống. Lấp đầy giỏ trước đối thủ.', icon: '🧺' },
  draw: { name: 'Vẽ hình đoán ý', text: 'Một bé vẽ, bé kia đoán. Đoán đúng sẽ đổi vai.', icon: '🎨' },
  farm: {
    name: 'Nông trại đôi',
    text: 'Chọn giống, nhờ bé kia tưới rồi chờ quả chín. Giao đúng đơn được thêm 2 sao.',
    icon: '🌱',
  },
  fashion: { name: 'Sàn diễn', text: 'Đọc yêu cầu riêng cho tóc, váy và giày. Cùng xem kết quả khi cả hai đã chốt.', icon: '👗' },
  hide: {
    name: 'Mochi trốn đâu?',
    text: 'Giấu Mochi rồi để bé kia tìm trong 3 lượt. Dấu chân cho biết khoảng cách.',
    icon: '🐾',
  },
  treasure: { name: 'Đảo kho báu', text: 'Nhặt 🔑 rồi dò rương ẩn theo khoảng cách ngang + dọc. 🌀 nối hai cổng. 🪙 +1 sao. Mở rương +4 sao.', icon: '🗝️' },
  move: { name: 'Chuyển nhà', text: 'Một bé đẩy ngang, bé kia đẩy dọc. Đưa ghế đến thảm, tránh chậu cây.', icon: '🛋️' },
  budget: {
    name: 'Giỏ hàng luân phiên',
    text: 'Mua luân phiên 4 món sát số tiền mỗi vòng. Vượt ví bị phạt thêm 10 sao.',
    icon: '🛍️',
  },
  cup: {
    name: 'Cúp mùa hè',
    text: 'Đổi trò sau mỗi 45 giây. Thắng vòng được 2 sao, hoà có điểm được 1 sao.',
    icon: '🏆',
  },
}
export type Duo = keyof typeof duo
export const isDuo = (m: string): m is Duo => Object.hasOwn(duo, m)
export const together = (g: Duo) => ['hotel', 'kitchen', 'secret', 'draw', 'farm', 'move'].includes(g)
export const toys = ['🐻', '🐰', '🐼', '🐨', '🐸', '🦄', '🦊', '🐥', '🐳', '🐱', '🐧', '🐹']
export const fruit = ['🍒', '🍓', '🍊', '🍎', '🍑', '🍍', '🍈', '🍉']
export const words = [
  'Mặt trời',
  'Ngôi nhà',
  'Cá nhỏ',
  'Cây kem',
  'Bông hoa',
  'Chiếc ô',
  'Trái tim',
  'Con mèo',
  'Cốc trà',
  'Cây nấm',
  'Quả táo',
  'Vương miện',
  'Xe đạp','Cầu vồng','Con cua','Cánh diều','Chiếc lá','Bánh sinh nhật',
  'Cá voi','Tàu hỏa','Quả dứa','Chim cánh cụt','Lâu đài','Củ cà rốt',
  'Đồng hồ','Chú thỏ','Máy bay','Cây thông','Ngôi sao','Quả bóng',
  'Tên lửa','Bướm','Đám mây','Mắt kính','Gấu bông','Bánh mì',
]
export const outfits = [
  ['🍓', '👑', '🐰', '🌼'],
  ['🩷', '💜', '🤍', '💚'],
  ['👠', '💎', '🐇', '🥿'],
]
export const themes = ['Dâu tây', 'Dạ hội', 'Thỏ bông', 'Vườn hoa']
export const costs = [12, 25, 19, 30, 29, 22, 15, 16, 28, 24, 32, 18]
export const blank = () => Array(16).fill(0) as number[]
export const row = (n: number) => Math.floor(n / 4)
export const dist = (a: number, b: number) => Math.abs((a % 4) - (b % 4)) + Math.abs(row(a) - row(b))
export function puzzleCats(level: number) {
  const a = blank()
  // Two different blocked cells per board.
  let code = level - 1,
    k = 0
  while (k < 14 && code >= 15 - k) {
    code -= 15 - k
    k++
  }
  a[k] = 9
  a[k + 1 + code] = 9
  return a
}
export function pack(level: number) {
  const a: number[] = puzzleCats(level),
    sizes: number[] = []
  for (let i = 0; i < 16; i++)
    if (!a[i]) {
      let n = 1
      while (n < 3 && (i % 4) + n < 4 && !a[i + n]) n++
      sizes.push(n)
      a.fill(1, i, i + n)
    }
  return sizes.sort((a, b) => b - a)
}
export function drop(a: number[], col: number, f: number) {
  let i = col + 12
  while (i >= 0 && a[i]) i -= 4
  if (i < 0) return -1
  a[i] = f
  let score = 0
  while (a[i] < fruit.length) {
    const j = [i + 4, i - 1, i + 1].find((k) => dist(i, k) === 1 && a[k] === a[i])
    if (j === undefined) break
    a[i] = 0
    a[j]++
    score += a[j]
    i = j
    for (let c = 0; c < 4; c++) {
      const stack = [c + 12, c + 8, c + 4, c].filter((k) => a[k])
      stack.forEach((k, l) => {
        const t = c + 12 - l * 4
        if (k !== t) {
          a[t] = a[k]
          a[k] = 0
          if (i === k) i = t
        }
      })
    }
  }
  return score
}
export function createDuo(mode: Duo, level: number, seed: number) {
  const games: Duo[] = ['fruit', 'claw', 'cats', 'hide', 'fashion', 'treasure']
  for (let i = games.length - 1; i > 0; i--) {
    const j = (seed >>> i) % (i + 1)
    ;[games[i], games[j]] = [games[j], games[i]]
  }
  games.push('budget')
  const series = mode === 'cup' ? games.slice(0, level * 2 + 1) : [mode]
  return {
    series,
    stage: 0,
    pots:[station(seed%6),station((seed+3)%6)],
    crops:Array(6).fill(0) as number[],
    ripe:Array(6).fill(0) as number[],
    visits:Array.from({length:6},(_,k)=>(seed+k)%3),
    stakes:[1,1],placements:[[] as number[],[] as number[]],
    lastCat:-1, combo:0, request:seed%3,
    reserve:[-1,-1],swapped:[false,false],
    trail:[blank(),blank()],
    tiles:island(seed,0),
    level,
    seed,
    stars: [0, 0],
    scores: [0, 0],
    history: [] as number[][],
    step: 0,
    turn: 0,
    rev: 0,
    local: [0, 0],
    boards: [blank(), blank()],
    count: [0, 0],
    points: [0, 0],
    pos: [0, 15],
    hidden: -1,
    keys: [0, 0],
    lines: [] as number[][],
    feedback: ['', ''],
    finish: false,
    show: [-1, -1],
    guess: 0,
    wait: [0, 0],
  }
}
export type Pair = ReturnType<typeof createDuo>
export function startPair(mode: Duo, level: number, seed: number) {
  const d = createDuo(mode, level, seed)
  if (d.series[0] === 'cats') d.boards = [puzzleCats(level), puzzleCats(level)]
  return d
}
export function advancePair(d: Pair) {
  const [a, b] = d.scores
  d.history.push([...d.scores])
  if (a || b) {
    d.stars[0] += a > b ? 2 : a === b ? 1 : 0
    d.stars[1] += b > a ? 2 : a === b ? 1 : 0
  }
  if (d.stage + 1 === d.series.length) return
  const fresh = startPair(d.series[d.stage + 1], d.level, d.seed + 17)
  Object.assign(d, fresh, {
    series: d.series,
    local: d.local.map((n) => n + 1),
    stage: d.stage + 1,
    stars: d.stars,
    history: d.history,
    rev: d.rev + 1,
  })
}
function currentFruit(d:Pair,i:number){
  return d.swapped[i]?d.points[i]:(d.seed+d.count[i]*7)%3
}
export const allowanceFor=(step:number)=>[100,85,95,90,105][step%5]
export const clawPeriod=(axis:number,stake:number,level:number)=>Math.round(((axis?1400:1650)-level*22)*(stake===2?.7:1))
function codeFor(d:Pair,i:number){
 const n=d.seed+d.step*13
 return Array.from({length:Math.min(3,1+Math.floor((d.level-1)/4)+Math.floor(d.step/3))},(_,k)=>
   Math.floor((n+k*37)/(i?13+k:7+k))%6)
}
export function pairView(d: Pair, i: number) {
  const g = d.series[d.stage],
    n = d.seed + d.step * 13
  return {
    ...d,
    seed: 0,
    obstacles:obstacles(d.step),
    tiles:g==='treasure'?d.tiles.map(v=>v==='💎'?'':v):d.tiles,
    radar:g==='treasure'&&d.keys[i]?Math.min(...d.tiles.map((v,k)=>v==='💎'?dist(d.pos[i],k):99)):-1,
    trail:g==='treasure'?[d.trail[i]]:[],
    afterFruit:g==='fruit'?(d.seed+(d.count[i]+1)*7)%3:0,
    clues:g==='secret'?codeFor(d,i):[],
    rev: d.local[i],
    guesses:g==='draw'?Array.from({length:6},(_,k)=>((n%words.length)-(((n*7>>>4)+d.step+2)%6)*5+5*k+words.length)%words.length):[],
    hiding: d.hidden >= 0,
    clawTarget: g === 'claw' ? (d.seed + d.count[i] * 5) % 12 : 0,
    nextFruit: g === 'fruit' ? currentFruit(d,i) : 0,
    hidden: g === 'hide' && i !== d.turn ? -1 : d.hidden,
    secret: g === 'secret' ? Math.floor(n / (i ? 13 : 7)) % 6 : g === 'draw' && i === d.turn ? n % words.length : -1,
    target: g === 'treasure' ? 0 : g === 'draw' || g === 'secret' ? 0 : n % 12,
    show: g === 'fashion' ? d.show.map((x, j) => (i === j ? x : -1)) : d.show,
    me: i,
  }
}
export const clawPos = (time: number, period: number, n: number) =>
  Math.floor((1 - Math.cos((Math.PI * time) / period)) * 0.499 * n)
export function playPair(d: Pair, i: number, answer: string[], ms: number) {
  if (
    d.finish ||
    !Array.isArray(answer) ||
    answer.length < 2 ||
    answer.length > 64 ||
    answer.some((x) => typeof x !== 'string' || x.length > 6 || !/^\d+$/.test(x))
  )
    return false
  const [rev, x, y = 0, ...rest] = answer.map(Number),
    g = d.series[d.stage],
    j = 1 - i,
    a = d.boards[i],
    b = d.boards[0],
    t = (d.seed + d.step * 13) % 12
  if (rev !== d.local[i] || i < 0 || i > 1 || ms < d.wait[i]) return false
  const both = () => {
    d.scores[0]++
    d.scores[1]++
    d.step++
    d.turn = 1 - d.turn
    d.feedback = ['✨ Cùng làm tốt lắm!', '✨ Cùng làm tốt lắm!']
  }
  const miss = (message: string) => {
    d.feedback[i] = message
    d.wait[i] = ms + 550
  }
  d.feedback[i] = ''
  if (g === 'hotel' || g === 'farm') {
    if (x >= 6) return false
    const stage = b[x]
    if ((stage === 1 ? 1 : 0) !== i) return false
    if(y>2)return false
    if(g==='farm'){
      if(stage===0)d.crops[x]=y
      if(stage===1)d.ripe[x]=ms+cropTime[d.crops[x]]
      if(stage===2 && ms<d.ripe[x])return false
    }else if(stage<2 && y!==(d.visits[x]+stage*x)%3){
      miss(stage?'Mèo muốn dụng cụ khác':'Nhìn món mèo đang nghĩ tới nhé')
      return true
    }
    if(stage===2){
      b[x]=0
      both()
      if(g==='farm'){
        const bonus=(d.crops[x]===d.request?2:0)+d.crops[x]
        if(d.crops[x]===d.request)d.request=(d.request+1+d.step%2)%3
        d.scores=d.scores.map(n=>n+bonus)
        d.feedback.fill('Thu hoạch +'+(1+bonus)+' sao')
      }else{
        d.combo=d.lastCat===x?1:d.combo+1
        d.lastCat=x
        d.visits[x]=(d.visits[x]+1+d.step%2)%3
        if(d.combo%3===0){d.scores=d.scores.map(n=>n+2);d.feedback.fill('Ba lượt đổi mèo · +2 sao thưởng')}
      }
    }else b[x]++
  } else if (g === 'kitchen') {
    if(y>1||x>15)return false
    const pot=d.pots[y]
    if(!cook(pot,i,x,ms,d.level))return false
    if(pot.prep===6){
      d.step++
      d.scores=d.scores.map(v=>v+pot.stars)
      d.feedback.fill('Đã giao món! +'+pot.stars+' sao')
      let next=(pot.id+1+d.step%4)%6
      if(next===d.pots[1-y].id)next=(next+1)%6
      d.pots[y]=station(next)
    }
  } else if (g === 'secret') {
    const code=codeFor(d,j)
    if(x>=6||d.keys[i]>=code.length)return false
    if(x!==code[d.keys[i]])miss('Chưa khớp, hỏi lại bé kia nhé')
    else if(++d.keys[i]===code.length && d.keys[j]===code.length){
      both()
      d.keys=[0,0]
    }
  } else if (g === 'draw') {
    if (i === d.turn) {
      if(x===7)d.lines.pop()
      else if (x === 9) d.lines = []
      else if (x === 8) {
        d.step++
        d.turn = j
        d.lines = []
      } else if (
        x < 5 &&
        rest.length % 2 === 0 &&
        rest.length >= 4 &&
        rest.every((v) => v <= 300) &&
        d.lines.length < 250
      )
        d.lines.push([x, ...rest])
      else return false
    } else if (x >= words.length) return false
    else if (x === pairView(d, j).secret && d.lines.length) {
      both()
      d.lines = []
    } else miss('Thử đoán lại nhé')
  } else if (g === 'claw') {
    if (d.count[i] >= 10) return false
    if (!d.keys[i]) {
      if(x>1||d.count[i]+1+x>10)return false
      d.stakes[i]=1+x
      d.keys[i] = clawPos(ms, clawPeriod(0,d.stakes[i],d.level), 4) + 1
    } else {
      const cell = d.keys[i] - 1 + 4 * clawPos(ms, clawPeriod(1,d.stakes[i],d.level), 3),
        right = cell === (d.seed + d.count[i] * 5) % 12
      d.points[i] = cell
      const prize=d.stakes[i]===2?7:3
      d.scores[i] += right ? prize : 0
      d.feedback[i] = toys[cell] + (right ? ' +'+prize+' sao' : ' · Trượt rồi')
      d.keys[i] = 0
      d.count[i]+=d.stakes[i]
      d.stakes[i]=1
    }
    if (d.count.every((n) => n === 10)) d.finish = true
  } else if (g === 'fruit') {
    if (x>4 || d.keys[i]) return false
    if(x===4){
      if(d.swapped[i])return false
      const old=d.reserve[i]
      d.reserve[i]=currentFruit(d,i)
      if(old<0)d.count[i]++
      else d.points[i]=old
      d.swapped[i]=true
      if(old<0)d.points[i]=(d.seed+d.count[i]*7)%3
    }else{
    const score = drop(a, x, 1 + currentFruit(d,i))
    if (score < 0) return false
    d.scores[i] += score
    d.count[i]++
    d.swapped[i]=false
    if (a.every(Boolean)) d.keys[i] = 1
    d.finish = d.keys.every(Boolean)
    }
  } else if (g === 'cats') {
    const n = pack(d.level)[d.count[i]]
    if(x===17){
      const cells=d.placements[i].pop()
      if(cells===undefined)return false
      const size=pack(d.level)[--d.count[i]]
      for(let k=0;k<size;k++)a[cells%16+k*(cells>=16?4:1)]=0
      d.scores[i]-=size
    }else if (x === 16) {
      d.placements[i]=[]
      d.boards[i] = puzzleCats(d.level)
      d.count[i] = 0
      d.scores[i] = d.points[i]
    } else {
      if (x >= 16 || y > 1 || !n) return false
      const cells = Array.from({ length: n }, (_, k) => x + k * (y ? 4 : 1))
      if (cells.some((k) => k >= 16 || a[k] || (!y && row(k) !== row(x)))) miss('Xoay mèo hoặc chọn ô khác nhé')
      else {
        cells.forEach((k) => (a[k] = 1 + (d.count[i] % 7)))
        d.placements[i].push(x+16*y)
        d.scores[i] += n
        d.count[i]++
        if (a.every(Boolean)) {
          d.placements[i]=[]
          d.points[i] = d.scores[i] + 5
          d.scores[i] = d.points[i]
          d.boards[i] = puzzleCats(d.level)
          d.count[i] = 0
          d.feedback[i] = 'Đầy giỏ! +5 sao'
        }
      }
    }
  } else if (g === 'fashion') {
    if (x >= 64 || d.show[i] !== -1) return false
    d.show[i] = x
    if (d.show[j] >= 0) {
      d.show.forEach((v, k) => {
        d.points[k] = v
        const score = [v % 4, (v >> 2) % 4, v >> 4].filter((z,r) => z === styleBrief(t,d.step)[r]).length
        d.scores[k] += score
        d.feedback[k] = 'Sàn diễn · +' + score + ' sao'
      })
      d.show = [-1, -1]
      d.step++
    }
  } else if (g === 'hide') {
    if (x >= 12) return false
    if (d.hidden === -1) {
      if (i !== d.turn) return false
      d.hidden = x
      d.boards = [blank(), blank()]
    } else {
      if (i === d.turn || a[x]) return false
      a[x] = 1+dist(d.hidden,x)
      d.guess++
      const gap = dist(d.hidden, x)
      if (!gap || d.guess === 3) {
        d.scores[gap ? j : i]++
        d.feedback.fill('Mochi ở ô ' + (d.hidden + 1))
        d.hidden = -1
        d.turn = i
        d.guess = 0
        d.step++
      } else d.feedback[i] = 'Cách ' + gap + ' bước ngang hoặc dọc'
    }
  } else if (g === 'budget') {
    if (i !== d.turn || x >= 12 || b[x] || d.count[i] >= 4) return false
    b[x] = i + 1
    d.count[i]++
    d.points[i] += costs[(x + t) % 12]
    d.turn = j
    if (d.count.every((k) => k === 4)) {
      for (const k of [0, 1])
        d.scores[k] += Math.max(0, 50 - Math.abs(allowanceFor(d.step) - d.points[k]) - (d.points[k] > allowanceFor(d.step) ? 10 : 0))
      d.feedback = d.points.map((n) => 'Giỏ trước ' + n + ' nghìn')
      d.step++
      d.turn = d.step % 2
      d.boards = [blank(), blank()]
      d.count = [0, 0]
      d.points = [0, 0]
    }
  } else if (g === 'treasure' || g === 'move') {
    const k = g === 'move' ? 0 : i,
      p = d.pos[k]
    if (x >= 16 || dist(p, x) !== 1) return false
    if (g === 'move') {
      if ((row(p) === row(x) ? 0 : 1) !== i || obstacles(d.step).includes(x)) return false
      d.pos[0] = x
      if (x === (d.step % 2 ? 0 : 15)) both()
    } else {
      if(i!==d.turn||d.tiles[x]==='🪨')return false
      const tile=d.tiles[x]
      d.pos[i]=tile==='🌀'?15-x:x
      d.turn=j
      d.feedback.fill('')
      if(d.keys[i])d.trail[i][d.pos[i]]=Math.min(...d.tiles.map((v,k)=>v==='💎'?dist(d.pos[i],k):99))
      if(tile==='🔑'){d.keys[i]=1;d.feedback[i]='Đã có chìa! Tìm kim cương.'}
      if(tile==='🪙'){d.scores[i]++;d.tiles[x]='';d.feedback[i]='+1 xu'}
      if(tile==='🌀')d.feedback[i]='Đã đi qua cổng!'
      if(tile==='💎'&&d.keys[i]){
        d.scores[i]+=4;d.keys=[0,0];d.pos=[0,15];d.tiles=island(d.seed,++d.step);d.trail=[blank(),blank()]
        d.feedback.fill('Đảo mới · Người còn lại đi trước')
        d.feedback[i]='+4 sao · Đảo mới'
      }else if(tile==='💎')d.feedback[i]='Cần nhặt chìa trước'
    }
  } else return false
  d.wait[i] = Math.max(d.wait[i], ms + (together(g) ? 0 : 210))
  d.rev++
  d.local[i]++
  if (!['fruit', 'cats', 'claw', 'fashion', 'farm', 'hotel','draw','kitchen'].includes(g)) d.local[j]++
  if (d.series.length > 1) d.finish = false
  return true
}
export const decor = ['🪴', '🛋️', '🖼️', '🌷', '🧸', '🎂', '🧋', '🎁', '🐈', '👑', '🪩', '🌈', '🏆', '🍉', '🎨', '🌻']
export const prize = (mode: string) =>
  (
    ({
      claw: 4,
      cake: 5,
      tea: 6,
      parcel: 7,
      hotel: 8,
      fashion: 9,
      cup: 12,
      fruit: 13,
      draw: 14,
      farm: 15,
      bloom: 3,
    }) as Record<string, number>
  )[mode] ?? 10
