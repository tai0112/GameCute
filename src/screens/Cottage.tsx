import { useEffect, useState } from 'react'
import { decor, prize, isDuo, together } from '../../shared/duo'
import { MODES, type Mode } from '../../shared/protocol'
import type { NetState, Net } from '../net/client'
type Entry = { id: string; mode: Mode; date: string; score: number; win: boolean }
type Book = { events: Entry[]; gifts: number[]; photos: number[][]; layout: number[] }
const key = 'summer.journal.1'
function read(): Book {
  try {
    const b = JSON.parse(localStorage.getItem(key) ?? 'null')
    if (b && ['events', 'gifts', 'photos', 'layout'].every((k) => Array.isArray(b[k]))) return b
  } catch {}
  return { events: [], gifts: [], photos: [], layout: [] }
}
function save(b: Book) {
  try {
    localStorage.setItem(key, JSON.stringify(b))
    return true
  } catch {
    return false
  }
}
const today = () => new Date().toLocaleDateString('vi-VN')
export function useJournal(s: NetState) {
  const m = s.match
  useEffect(() => {
    if (!m?.result) return
    const b = read(),
      r = m.result.ranks.find((x) => x.seat === s.seat)
    if (!r || r.left || b.events.some((e) => e.id === m.id)) return
    const win = m.result.won && (r.rank === 1 || m.mode === 'coop' || m.mode === 'free')
    b.events.unshift({ id: m.id, mode: m.mode, date: today(), score: r.count, win })
    b.events = b.events.slice(0, 500)
    if (win) b.gifts = Array.from(new Set([...b.gifts, prize(m.mode)]))
    save(b)
  }, [m?.id, m?.result, s.seat])
}
export function Cottage({ s, net }: { s: NetState; net: Net }) {
  const r = s.room!,
    host = s.seat === r.host,
    items = r.cottage?.length ? r.cottage : [0, 1, 2, 2, 1, 0]
  const [b, set] = useState(read),
    [pick, select] = useState(0),
    [note, say] = useState('')
  const gift = r.present ?? [],
    sender = r.seats.find((x) => x.seat === gift[0])
  const options = Array.from(new Set([0, 1, 2, 3, ...b.gifts]))
  function store(next: Book, text: string) {
    set(next)
    say(save(next) ? text : 'Bộ nhớ đầy, bé chưa lưu được ảnh.')
  }
  useEffect(() => {
    if (gift.length && gift[0] !== s.seat) {
      const next = read()
      if (!next.gifts.includes(gift[1])) {
        next.gifts.push(gift[1])
        set(next)
        save(next)
      }
    }
  }, [gift[2], r.code, s.seat])
  const wins = b.events.filter((e) => e.win),
    team = wins.filter((e) => e.mode === 'coop' || (isDuo(e.mode) && together(e.mode)))
  return (
    <details className="cottage">
      <summary>🏡 Nhà chung · Nhật ký & quà {sender && ' · ' + sender.name + ' tặng ' + decor[gift[1]]}</summary>
      <p>
        {new Set(b.events.map((e) => e.date)).size} ngày chơi · {b.events.length} ván · {wins.length} thắng ·{' '}
        {team.length} lần hợp tác thành công
      </p>
      <b>
        {team.length >= 5 ? '💞 Cặp đôi ăn ý' : wins.length >= 3 ? '🏅 Ngôi sao nhỏ' : '🌱 Mầm nhỏ'} · Hôm nay{' '}
        {Math.min(3, b.events.filter((e) => e.date === today()).length)}/3 ván
      </b>
      <div className="cottageGrid">
        {items.map((v, k) => (
          <button key={k} onClick={() => net.furnish([k, pick])} aria-label={'Đặt vào ô ' + (k + 1)}>
            {decor[v]}
          </button>
        ))}
      </div>
      <p>Chọn đồ rồi chạm ô để đặt. Thắng trò chơi để nhận đồ mới.</p>
      <div className="pairActions">
        {options.map((k) => (
          <button key={k} aria-pressed={k === pick} onClick={() => select(k)}>
            {decor[k]}
          </button>
        ))}
      </div>
      <div className="pairActions">
        <button onClick={() => net.furnish([6, pick])}>Tặng cả phòng {decor[pick]}</button>
        <button
          onClick={() =>
            store({ ...b, layout: items, photos: [items, ...b.photos].slice(0, 12) }, 'Đã lưu mẫu trên máy này')
          }
        >
          Lưu mẫu
        </button>
      </div>
      <small role="status">{note}</small>
      <div className="pairActions">
        {b.photos.map((photo, i) => (
          <button key={i} disabled={!host} onClick={() => net.furnish(photo)}>
            {photo.map((k) => decor[k]).join('')}
          </button>
        ))}
      </div>
      {b.photos.length > 0 && <small>Chủ phòng chạm mẫu để dùng lại. Lưu tối đa 12 mẫu trên máy này.</small>}
      {b.events.slice(0, 5).map((e) => (
        <p key={e.id}>
          {e.date} · {MODES[e.mode]?.name} · {e.score} điểm {e.win ? '🏅' : ''}
        </p>
      ))}
    </details>
  )
}
