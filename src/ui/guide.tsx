import { TRAIT_NAMES, type Link, type Spec } from '../engine/design'
import { BAY_NAMES, modelOf, puzzle, type Board } from '../engine/studio'
import { Btn, Dialog } from './common'
import { Cell, studioSheet } from './Pinned'
import { Thumb } from './Stage'

/** Diễn giải luật đã dùng để chấm, dựa trên liên kết của chính tầng đang xem. */
function explain(link: Link, cells: Spec[], bay: number): string {
  if (link.t === 'pool') return 'Lấy đủ số món ghi trên phiếu. Các ô dùng chung phiếu có thể đổi chỗ cho nhau nếu vẫn đáp ứng điều kiện từng ô.'
  if (link.t === 'up' || link.t === 'down') return `Xếp từ trái sang phải, ${link.t === 'up' ? 'thấp đến cao' : 'cao đến thấp'}. Hai món cùng cỡ có thể đứng cạnh nhau.`
  if (!('on' in link)) return ''
  const trait = TRAIT_NAMES[link.on]
  if (link.t === 'diff') return `Trong nhóm này, mỗi món phải khác ${trait} với tất cả các món còn lại.`
  if (link.t === 'apart') return `Hai món đứng cạnh nhau phải khác ${trait}. Những món cách nhau có thể trùng.`
  if (link.t !== 'same') return ''
  if (link.like) {
    const from = cells[link.cells[0]]
    const where = `tầng ${from.row + 1}${from.bay !== bay ? ` của khoang ${BAY_NAMES[from.bay]}` : ''}`
    return link.like.flip
      ? `Soi gương theo ${trait} với ${where}. So ô ngoài cùng bên trái với ô ngoài cùng bên phải ở tầng mẫu, rồi đi dần vào trong.`
      : `Bắt chước ${trait} của ${where}. Ô 1 so với ô 1, ô 2 so với ô 2, tính từ trái sang phải.`
  }
  if (link.tag) return `Các ô có cùng chữ cái phải cùng ${trait}. ${link.on === 'tone' ? 'Ví dụ, nếu một ô A là màu hồng, ô A còn lại cũng phải màu hồng.' : 'So các ô A với nhau trước, sau đó tới các ô B.'}`
  return `Các món trong nhóm phải cùng ${trait}. Bạn có thể tự chọn đặc điểm chung.`
}

/** Ảnh đối chiếu, chia theo khoang. Số đã xếp chỉ đếm món đang đứng, không nói đúng hay sai. */
export function Sample({ level, board, firstBay, onClose }: { level: number; board: Board; firstBay?: number; onClose: () => void }) {
  const g = puzzle(level), sheet = studioSheet(level), many = g.parts.length > 1
  const order = g.parts.map((_, k) => k)
  if (firstBay !== undefined && firstBay > 0 && firstBay < order.length) order.unshift(...order.splice(firstBay, 1))
  return (
    <Dialog title={`${g.title} · Màn ${g.level}`} onClose={onClose}>
      {many && <p>Mỗi khoang có luật riêng. Làm từng tầng theo ghi chú bên dưới. Bạn có thể xếp khoang nào trước cũng được. Khi thấy ổn, bấm <b>Kiểm tra</b>.</p>}
      {g.cells && <p>Đếm tầng từ trên xuống và đếm ô từ trái sang phải. Nếu một ô có hai dấu hiệu, món đặt vào phải khớp cả hai.</p>}
      {!g.cells && <p>{g.parts[0].note}{g.rule !== 'Đúng mẫu' && ' Đây là một cách xếp đúng.'}</p>}
      {g.extra > 0 && <p>Giỏ có {g.extra} món dư. Bạn cứ để chúng lại trong giỏ.</p>}
      {order.map((k) => {
        const p = g.parts[k]
        let i = p.from
        return (
          <div key={k} className="studioSample">
            {many && <h3>Khoang {BAY_NAMES[k]} · đã đặt {board.slice(p.from, p.from + p.n).filter((x) => x !== null).length}/{p.n}</h3>}
            {g.cells && <p><b>{p.rule}.</b> {p.note}</p>}
            {!g.cells ? <div className="flat">{g.target.slice(p.from, p.from + p.n).map((id, j) => <span key={j} title={g.label(id)}><Thumb model={id} size={0.58} /><small>{g.label(id)}</small></span>)}</div>
              : g.lines[k].map((n, t) => {
                const start = i, indices = Array.from({ length: n }, () => i++), specs = g.cells!.slice(start, i)
                const notes = [...new Set(specs.flatMap((cell) => cell.links.map((link) => explain(link, g.cells!, k))).filter(Boolean))]
                if (specs.some((cell) => cell.exact && !cell.given)) notes.unshift(specs.some((cell) => cell.shade) ? 'Tìm món có dáng giống bóng mẫu. Nhìn thân và nắp chai.' : 'So từng ô với ảnh mẫu, để ý cả thân và nắp.')
                return <div key={t} className="bigRow">
                  <b>Tầng {t + 1}</b>
                  <div className="line" style={{ gridTemplateColumns: `repeat(${n}, minmax(0, 1fr))` }}>{indices.map((c) => sheet.faces[c].span === 0 ? null : <Cell key={c} f={sheet.faces[c]} still />)}</div>
                  {sheet.hints?.[k][t] && <small>{sheet.hints[k][t]}</small>}
                  {notes.length > 0 && <ul className="tips">{notes.map((note) => <li key={note}>{note}</li>)}</ul>}
                </div>
              })}
          </div>
        )
      })}
    </Dialog>
  )
}
/** Minh họa cử chỉ trên một ví dụ riêng, không dùng đồ hay vị trí của màn đang chơi. */
export function HowTo({ onClose, race }: { onClose: () => void; race?: boolean }) {
  return (
    <Dialog title="Cách xếp" onClose={onClose}>
      <div className="demoShelf" aria-hidden="true"><i /><i /><i /><span><Thumb model={modelOf(0, 21)} size={0.8} /></span></div>
      <ul className="tips">
        <li>Kéo thẳng món từ giỏ lên tủ, hoặc chạm món rồi chạm vị trí.</li>
        <li>Bảng Mẫu luôn nằm cạnh tủ. Vuốt trên bảng để đổi tầng, chạm hình để phóng to.</li>
        <li>Ô cùng chữ A, B, C là một cặp. Số có dấu ⇄ là soi gương ô mang số đó.</li>
        <li>Vuốt ngang trên giỏ để xem thêm đồ. Chạm một món rồi bấm 🔍 để soi mọi mặt.</li>
        <li>Món nào cũng nhấc lại được. Thả lên món khác để đổi chỗ, kéo về giỏ để cất.</li>
        <li>Kéo nền để dời khung nhìn, chụm hai ngón hoặc chạm hai lần để phóng to.</li>
        <li>Giữ món sát mép tủ một chút để sang khoang bên cạnh.</li>
        <li>{race ? 'Xếp xong thì bấm Kiểm tra. Bạn được sửa thoải mái.' : 'Bấm Kiểm tra khi muốn biết đã đúng bao nhiêu món.'}</li>
      </ul>
      <div className="row end"><Btn kind="main" label="Bé hiểu rồi" onClick={onClose} /></div>
    </Dialog>
  )
}
