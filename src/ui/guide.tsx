import { BAY_NAMES, modelOf, puzzle, type Board } from '../engine/studio'
import { Btn, Dialog } from './common'
import { Cell, studioSheet } from './Pinned'
import { Thumb } from './Stage'

/** Ảnh đối chiếu, chia theo khoang. Số đã xếp chỉ đếm món đang đứng, không nói đúng hay sai. */
export function Sample({ level, board, onClose }: { level: number; board: Board; onClose: () => void }) {
  const g = puzzle(level), sheet = studioSheet(level), many = g.parts.length > 1
  return (
    <Dialog title={`${g.title} · Màn ${g.level}`} onClose={onClose}>
      {!g.cells && <p>{g.parts[0].note}{g.rule !== 'Đúng mẫu' && ' Đây là một cách xếp đúng.'}</p>}
      {g.extra > 0 && <p>Giỏ có {g.extra} món dư. Bạn cứ để chúng lại trong giỏ.</p>}
      {g.parts.map((p, k) => {
        let i = p.from
        return (
          <div key={k} className="studioSample">
            {many && <h3>Khoang {BAY_NAMES[k]} · đã đặt {board.slice(p.from, p.from + p.n).filter((x) => x !== null).length}/{p.n}</h3>}
            {g.cells && <p><b>{p.rule}.</b> {p.note}</p>}
            {!g.cells ? <div className="flat">{g.target.slice(p.from, p.from + p.n).map((id, j) => <span key={j} title={g.label(id)}><Thumb model={id} size={0.58} /><small>{g.label(id)}</small></span>)}</div>
              : g.lines[k].map((n, t) => <div key={t} className="bigRow"><div className="line" style={{ gridTemplateColumns: `repeat(${n}, minmax(0, 1fr))` }}>{Array.from({ length: n }, () => i++).map((c) => sheet.faces[c].span === 0 ? null : <Cell key={c} f={sheet.faces[c]} still />)}</div>{sheet.hints?.[k][t] && <small>{sheet.hints[k][t]}</small>}</div>)}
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
        <li>Vuốt dải “Trang” dưới tủ để xem thêm đồ. Chạm một món rồi bấm 🔍 để soi mọi mặt.</li>
        <li>Món nào cũng nhấc lại được. Thả lên món khác để đổi chỗ, kéo về giỏ để cất.</li>
        <li>Kéo nền để dời khung nhìn, chụm hai ngón hoặc chạm hai lần để phóng to.</li>
        <li>Giữ món sát mép tủ một chút để sang khoang bên cạnh.</li>
        <li>{race ? 'Xếp xong thì bấm Kiểm tra. Bạn được sửa thoải mái.' : 'Bấm Kiểm tra khi muốn biết đã đúng bao nhiêu món.'}</li>
      </ul>
      <div className="row end"><Btn kind="main" label="Bé hiểu rồi" onClick={onClose} /></div>
    </Dialog>
  )
}
