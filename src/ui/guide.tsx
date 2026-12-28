import { BAY_NAMES, CAP, modelOf, puzzle, type Board } from '../engine/studio'
import { Btn, Dialog } from './common'
import { Thumb } from './Stage'

/** Quy tắc chung của màn, dùng cho Gợi ý lần đầu. Không nhắc tới món hay vị trí nào. */
export const RULE_TEXT: Record<string, string> = {
  'Đúng mẫu': 'Mỗi vị trí cần đúng món như trong ảnh mẫu.',
  'Theo màu': 'Mỗi vị trí cần một món cùng màu với ảnh mẫu. Loại nào cũng được.',
  'Theo loại': 'Mỗi vị trí cần một món cùng loại với ảnh mẫu. Màu nào cũng được.',
  'Theo bộ': 'Mỗi vị trí cần một món cùng bộ với ảnh mẫu: Sữa dâu hoặc Bánh thỏ.',
  'Loại và màu': 'Mỗi vị trí cần một món cùng loại và cùng màu với ảnh mẫu.',
}
/** Ảnh đối chiếu, chia theo khoang. Số đã xếp chỉ đếm món đang đứng, không nói đúng hay sai. */
export function Sample({ level, board, onClose }: { level: number; board: Board; onClose: () => void }) {
  const g = puzzle(level), bays = Math.ceil(g.target.length / CAP)
  return (
    <Dialog title={`${g.rule} · Màn ${level}`} onClose={onClose}>
      <p>{RULE_TEXT[g.rule]}{g.rule !== 'Đúng mẫu' && ' Đây là một cách xếp đúng.'}</p>
      {Array.from({ length: bays }, (_, k) => {
        const n = board.slice(k * CAP, k * CAP + CAP).filter((x) => x !== null).length, all = g.target.slice(k * CAP, k * CAP + CAP)
        return (
          <div key={k} className="studioSample">
            {bays > 1 && <h3>Khoang {BAY_NAMES[k]} · đã đặt {n}/{all.length}</h3>}
            <div className="flat">{all.map((id, i) => <span key={i} title={g.label(id)}><Thumb model={id} size={0.58} /><small>{g.label(id)}</small></span>)}</div>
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
