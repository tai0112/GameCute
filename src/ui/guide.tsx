import { tierNotes, winNotes } from '../engine/notes'
import { BAY_NAMES, modelOf, puzzle, type Board } from '../engine/studio'
import { Btn, Dialog } from './common'
import { Cell, studioSheet } from './Pinned'
import { Thumb } from './Stage'

/** Luật và ảnh đối chiếu, chia theo khoang, mở khoang đang xem trước. Số đã xếp chỉ đếm món đang đứng, không nói đúng hay sai. */
export function Sample({ level, board, firstBay, ok, onGo, onClose }: { level: number; board: Board; firstBay?: number; /** Khoang đã kiểm tra đúng trọn vẹn. */ ok?: number[]; /** Đưa cảnh tới một khoang. */ onGo?: (bay: number) => void; onClose: () => void }) {
  const g = puzzle(level), sheet = studioSheet(level), many = g.parts.length > 1, large = g.parts.length > 2, tip = g.guide
  const order = g.parts.map((_, k) => k)
  if (firstBay !== undefined && firstBay > 0 && firstBay < order.length) order.unshift(...order.splice(firstBay, 1))
  const put = (k: number) => board.slice(g.parts[k].from, g.parts[k].from + g.parts[k].n).filter((x) => x !== null).length
  const go = (k: number) => { onGo?.(k); onClose() }
  return (
    <Dialog title={`${g.title} · Màn ${g.level}`} onClose={onClose}>
      {tip && <dl className="goal"><dt>Mục tiêu</dt><dd>{tip.goal}</dd><dt>Bắt đầu</dt><dd>{tip.start}</dd><dt>Ví dụ</dt><dd>{tip.example}</dd></dl>}
      {!tip && many && <p>Mỗi khoang có luật riêng. Làm từng tầng theo ghi chú bên dưới. Bạn có thể xếp khoang nào trước cũng được. Khi thấy ổn, bấm <b>Kiểm tra</b>.</p>}
      {g.cells && <p>Đếm tầng từ trên xuống và đếm ô từ trái sang phải. Nếu một ô có hai dấu hiệu, món đặt vào phải khớp cả hai.</p>}
      {!g.cells && <p>{g.parts[0].note}{g.rule !== 'Đúng mẫu' && ' Đây là một cách xếp đúng.'}</p>}
      {!tip && g.extra > 0 && <p>Giỏ có {g.extra} món dư. Bạn cứ để chúng lại trong giỏ.</p>}
      {large && onGo && <ol className="legs" aria-label="Tóm tắt các khoang">{g.parts.map((p, k) => <li key={k} data-ok={ok?.includes(k) || undefined}><span><b>{p.name ? `Chặng ${k + 1} · ${p.name}` : `Khoang ${BAY_NAMES[k]}`}</b><small>{p.rule} · {put(k)}/{p.n}{ok?.includes(k) ? ' · đã xong ✓' : ''}</small></span><button type="button" aria-label={`Tới khoang ${BAY_NAMES[k]}`} onClick={() => go(k)}>Tới {BAY_NAMES[k]}</button></li>)}</ol>}
      {order.map((k, nth) => {
        const p = g.parts[k], name = `Khoang ${BAY_NAMES[k]}${p.name ? ` · ${p.name}` : ''} · đã đặt ${put(k)}/${p.n}`
        let i = p.from
        const body = <>
            {g.cells && <p><b>{p.rule}.</b> {p.note}</p>}
            {!g.cells ? <div className="flat">{g.target.slice(p.from, p.from + p.n).map((id, j) => <span key={j} title={g.label(id)}><Thumb model={id} size={0.58} /><small>{g.label(id)}</small></span>)}</div>
              : g.lines[k].map((n, t) => {
                const indices = Array.from({ length: n }, () => i++)
                return <div key={t} className="bigRow">
                  <b>Tầng {t + 1}</b>
                  <div className="line" style={{ gridTemplateColumns: `repeat(${n}, minmax(0, 1fr))` }}>{indices.map((c) => sheet.faces[c].span === 0 ? null : <Cell key={c} f={sheet.faces[c]} still />)}</div>
                  <ul className="tips">{tierNotes(g, k, t).map((note) => <li key={note}>{note}</li>)}</ul>
                </div>
              })}
        </>
        // Từ ba khoang trở lên thì chỉ mở sẵn khoang đang xem, các khoang khác chạm mới bung.
        return large ? <details key={k} className="studioSample" open={!nth}><summary><h3>{name}</h3></summary>{body}</details>
          : <div key={k} className="studioSample">{many && <h3>{name}</h3>}{body}</div>
      })}
      {tip && <><h3>Khi nào thắng</h3><ul className="tips">{winNotes(g).map((t) => <li key={t}>{t}</li>)}</ul></>}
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
        <li>Ô cùng chữ A, B, C là một nhóm. Số có dấu ⇄ là soi gương ô mang số đó, dấu ⇅ là chép thẳng.</li>
        <li>Nhãn P1, P2 là phiếu chung nhiều tầng: đếm tổng ở mọi ô cùng tên phiếu.</li>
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
