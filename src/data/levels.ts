import type { Kind, Theme, Topper } from './cosmetics'
import type { ShelfStyle } from './shelves'

export interface Match { kinds?: Kind[]; theme?: Theme; topper?: Topper }
/** Mọi ô trong vùng phải chứa món khớp `match`. Một ô có thể thuộc nhiều vùng. */
export interface Zone { label: string; match: Match; cells: [row: number, from: number, to: number][] }

interface LevelBase {
  id: number
  title: string
  note: string
  shelf: ShelfStyle
  /** Lời giải mẫu theo từng tầng, đồng thời là danh sách đồ cho mượn. */
  solution: string[][]
}
export type Level = LevelBase & (
  | { rule: 'exact'; guide: 'photo' | 'outline' }
  | { rule: 'zones'; zones: Zone[] }
)

const row = (r: number, n: number): [number, number, number] => [r, 0, n - 1]
const EYE: Kind[] = ['mat', 'mascara', 'ke']
const CARE: Kind[] = ['duong', 'nen']

export const CHAPTERS = [
  { name: 'Sữa dâu', desc: 'Xem ảnh mẫu, nhìn bóng, nhận ra hình dáng', from: 1, to: 10 },
  { name: 'Tiệm bánh thỏ', desc: 'Chia đồ theo ngăn, có nhiều cách xếp đúng', from: 11, to: 20 },
]

export const LEVELS: Level[] = [
  { id: 1, title: 'Khay sữa dâu', note: 'Khay sứ hình hoa có hai hàng. Xếp giống ảnh mẫu nhé, đặt nhầm thì nhấc lại được.', shelf: 'keo', rule: 'exact', guide: 'photo',
    solution: [['son-tho', 'phan-tim', 'nuochoa-no'], ['mong-la', 'duong-no', 'ke-tim']] },
  { id: 2, title: 'Hai tầng kẹo', note: 'Mình chụp sẵn ảnh kệ rồi. Bạn xếp giống trong ảnh nhé!', shelf: 'keo', rule: 'exact', guide: 'photo',
    solution: [['son-la', 'son-tim'], ['duong-tim', 'duong-no']] },
  { id: 3, title: 'Giỏ đồ của Mây', note: 'Son ở tầng trên, nước hoa ở tầng dưới. Thứ tự nào cũng được!', shelf: 'may', rule: 'zones',
    zones: [{ label: 'Son', match: { kinds: ['son'] }, cells: [row(0, 3)] }, { label: 'Nước hoa', match: { kinds: ['nuochoa'] }, cells: [row(1, 3)] }],
    solution: [['son-tho', 'son-la', 'son-tim'], ['nuochoa-no', 'nuochoa-tim', 'nuochoa-la']] },
  { id: 4, title: 'Dâu nhỏ tinh nghịch', note: 'Ảnh mẫu có hai tầng. Nhìn kỹ chiếc nắp nhé!', shelf: 'keo', rule: 'exact', guide: 'photo',
    solution: [['mong-la', 'duong-tim', 'mascara-no'], ['phan-la', 'nuochoa-tim']] },
  { id: 5, title: 'Buổi sáng sữa dâu', note: 'Mây muốn kệ gọn như tấm ảnh này.', shelf: 'keo', rule: 'exact', guide: 'photo',
    solution: [['nen-tim', 'son-no', 'duong-la'], ['mat-tim', 'phan-no', 'mong-tim']] },
  { id: 6, title: 'Ai đội nắp gì?', note: 'Ảnh mẫu chỉ còn bóng thôi. Bạn đoán theo dáng nhé!', shelf: 'may', rule: 'exact', guide: 'outline',
    solution: [['son-la', 'son-tho', 'son-no'], ['duong-no', 'phan-tim', 'nuochoa-no']] },
  { id: 7, title: 'Gương buổi sớm', note: 'Thêm vài món nữa. Mở lại ảnh lúc nào cũng được.', shelf: 'keo', rule: 'exact', guide: 'photo',
    solution: [['ke-tim', 'mascara-la', 'nen-la', 'son-tim'], ['mat-no', 'duong-tim', 'phan-la']] },
  { id: 8, title: 'Tám chiếc bóng nhỏ', note: 'Tai thỏ, nơ hay lá dâu? Chiếc bóng sẽ mách bạn.', shelf: 'may', rule: 'exact', guide: 'outline',
    solution: [['mong-tim', 'mong-la', 'mascara-no', 'ke-tim'], ['phan-no', 'nuochoa-la', 'duong-tron', 'phan-la']] },
  { id: 9, title: 'Tủ dâu ba tầng', note: 'Một chiếc kệ cao hơn. Mình xếp từng tầng một nhé.', shelf: 'keo', rule: 'exact', guide: 'photo',
    solution: [['son-tho', 'son-no', 'son-la'], ['nuochoa-tim', 'nuochoa-am', 'nuochoa-no'], ['duong-no', 'mat-tim', 'duong-tim']] },
  { id: 10, title: 'Góc phòng sữa dâu', note: 'Cả góc phòng dâu đang chờ bạn hoàn thành đấy!', shelf: 'keo', rule: 'exact', guide: 'photo',
    solution: [['mong-la', 'son-tim', 'nen-la', 'mong-tim'], ['nuochoa-la', 'phan-tim', 'phan-no', 'nuochoa-am'], ['mat-no', 'duong-la', 'duong-tron', 'mat-tim']] },

  { id: 11, title: 'Dâu một bên, bánh một bên', note: 'Bộ Sữa dâu có hình quả dâu. Bộ Bánh thỏ có mặt thỏ. Chia giúp mình nhé!', shelf: 'banh', rule: 'zones',
    zones: [{ label: 'Bộ Sữa dâu', match: { theme: 'dau' }, cells: [row(0, 3)] }, { label: 'Bộ Bánh thỏ', match: { theme: 'banh' }, cells: [row(1, 3)] }],
    solution: [['son-la', 'phan-tim', 'nuochoa-no'], ['son-banh', 'phan-tho', 'nuochoa-tho']] },
  { id: 12, title: 'Quầy bánh ba ngăn', note: 'Mỗi ngăn có một tấm nhãn. Đọc nhãn rồi xếp nhé!', shelf: 'banh', rule: 'zones',
    zones: [{ label: 'Phấn má', match: { kinds: ['phan'] }, cells: [[0, 0, 1]] }, { label: 'Bảng mắt', match: { kinds: ['mat'] }, cells: [[0, 2, 3]] }, { label: 'Dưỡng da', match: { kinds: ['duong'] }, cells: [row(1, 4)] }],
    solution: [['phan-banh', 'phan-la', 'mat-tho', 'mat-tim'], ['duong-banh', 'duong-tho', 'duong-sao', 'duong-la']] },
  { id: 13, title: 'Bốn khay bánh quy', note: 'Bốn ngăn nhỏ, mỗi ngăn hai món cùng loại.', shelf: 'banh', rule: 'zones',
    zones: [{ label: 'Son', match: { kinds: ['son'] }, cells: [[0, 0, 1]] }, { label: 'Mascara', match: { kinds: ['mascara'] }, cells: [[0, 2, 3]] }, { label: 'Kem nền', match: { kinds: ['nen'] }, cells: [[1, 0, 1]] }, { label: 'Sơn móng', match: { kinds: ['mong'] }, cells: [[1, 2, 3]] }],
    solution: [['son-sao', 'son-tron', 'mascara-tho', 'mascara-sao'], ['nen-tho', 'nen-banh', 'mong-banh', 'mong-tron']] },
  { id: 14, title: 'Tai thỏ và bánh kem', note: 'Lần này nhìn nắp: tai thỏ ở trên, bánh kem ở dưới.', shelf: 'banh', rule: 'zones',
    zones: [{ label: 'Nắp tai thỏ', match: { topper: 'tho' }, cells: [row(0, 4)] }, { label: 'Nắp bánh kem', match: { topper: 'banh' }, cells: [row(1, 4)] }],
    solution: [['son-tho', 'mat-tho', 'mong-tho', 'duong-tho'], ['son-banh', 'mat-banh', 'mong-banh', 'nuochoa-banh']] },
  { id: 15, title: 'Nơ xinh, tim xinh', note: 'Nắp nơ một tầng, nắp tim một tầng nhé.', shelf: 'may', rule: 'zones',
    zones: [{ label: 'Nắp nơ', match: { topper: 'no' }, cells: [row(0, 4)] }, { label: 'Nắp tim', match: { topper: 'tim' }, cells: [row(1, 4)] }],
    solution: [['son-no', 'phan-no', 'nuochoa-no', 'mascara-no'], ['mong-tim', 'phan-tim', 'nen-tim', 'mat-tim']] },
  { id: 16, title: 'Giờ mở cửa tiệm', note: 'Khách sắp đến rồi. Mỗi ngăn một kiểu nắp, nhìn nắp mà bày nhé!', shelf: 'banh', rule: 'zones',
    zones: [{ label: 'Nắp sao', match: { topper: 'sao' }, cells: [[0, 0, 2]] }, { label: 'Nắp tai thỏ', match: { topper: 'tho' }, cells: [[0, 3, 4]] }, { label: 'Nắp bánh kem', match: { topper: 'banh' }, cells: [[1, 0, 1]] }, { label: 'Nắp lá', match: { topper: 'la' }, cells: [[1, 2, 4]] }],
    solution: [['ke-sao', 'nuochoa-sao', 'mascara-sao', 'nen-tho', 'phan-tho'], ['duong-banh', 'mat-banh', 'son-la', 'mong-la', 'nuochoa-la']] },
  { id: 17, title: 'Hai lời nhắn', note: 'Mỗi ngăn có hai điều kiện: đúng loại và đúng bộ.', shelf: 'banh', rule: 'zones',
    zones: [{ label: 'Son', match: { kinds: ['son'] }, cells: [[0, 0, 1], [1, 0, 1]] }, { label: 'Nước hoa', match: { kinds: ['nuochoa'] }, cells: [[0, 2, 3], [1, 2, 3]] }, { label: 'Sữa dâu', match: { theme: 'dau' }, cells: [row(0, 4)] }, { label: 'Bánh thỏ', match: { theme: 'banh' }, cells: [row(1, 4)] }],
    solution: [['son-la', 'son-no', 'nuochoa-la', 'nuochoa-am'], ['son-mu', 'son-tron', 'nuochoa-sao', 'nuochoa-tho']] },
  { id: 18, title: 'Khay mắt, khay da', note: 'Đồ mắt gồm bảng mắt, mascara và kẻ mắt. Đồ da gồm dưỡng da và kem nền.', shelf: 'may', rule: 'zones',
    zones: [{ label: 'Đồ mắt', match: { kinds: EYE }, cells: [[0, 0, 1], [1, 0, 1]] }, { label: 'Đồ da', match: { kinds: CARE }, cells: [[0, 2, 3], [1, 2, 3]] }, { label: 'Sữa dâu', match: { theme: 'dau' }, cells: [row(0, 4)] }, { label: 'Bánh thỏ', match: { theme: 'banh' }, cells: [row(1, 4)] }],
    solution: [['mat-no', 'mascara-la', 'duong-tron', 'nen-la'], ['mat-sao', 'ke-sao', 'duong-banh', 'nen-tho']] },
  { id: 19, title: 'Hàng thỏ xếp dọc', note: 'Ngăn đầu mỗi tầng dành riêng cho nắp tai thỏ.', shelf: 'banh', rule: 'zones',
    zones: [{ label: 'Son', match: { kinds: ['son'] }, cells: [row(0, 3)] }, { label: 'Nước hoa', match: { kinds: ['nuochoa'] }, cells: [row(1, 3)] }, { label: 'Phấn má', match: { kinds: ['phan'] }, cells: [row(2, 3)] }, { label: 'Tai thỏ', match: { topper: 'tho' }, cells: [[0, 0, 0], [1, 0, 0], [2, 0, 0]] }],
    solution: [['son-tho', 'son-mu', 'son-banh'], ['nuochoa-tho', 'nuochoa-banh', 'nuochoa-sao'], ['phan-tho', 'phan-banh', 'phan-la']] },
  { id: 20, title: 'Tiệm bánh khai trương', note: 'Chiếc kệ lớn nhất của tiệm! Đọc nhãn từng ngăn rồi bày nhé.', shelf: 'banh', rule: 'zones',
    zones: [{ label: 'Son', match: { kinds: ['son'] }, cells: [[0, 0, 2]] }, { label: 'Sơn móng', match: { kinds: ['mong'] }, cells: [[0, 3, 4]] }, { label: 'Nước hoa', match: { kinds: ['nuochoa'] }, cells: [[1, 0, 1]] }, { label: 'Đồ da', match: { kinds: CARE }, cells: [[1, 2, 4]] }, { label: 'Phấn má', match: { kinds: ['phan'] }, cells: [[2, 0, 1]] }, { label: 'Đồ mắt', match: { kinds: EYE }, cells: [[2, 2, 3]] }, { label: 'Bánh thỏ', match: { theme: 'banh' }, cells: [[0, 0, 2], [2, 0, 1]] }],
    solution: [['son-sao', 'son-tron', 'son-mu', 'mong-tho', 'mong-la'], ['nuochoa-am', 'nuochoa-banh', 'duong-sao', 'nen-banh', 'duong-no'], ['phan-tho', 'phan-banh', 'mat-banh', 'mascara-tho']] },
]
/** Đề bản trước của những màn đã đổi, mã 1000 + số màn. Chỉ dùng để chơi nốt ván đang dở. */
export const PAST_LEVELS: Level[] = [
  { id: 1001, title: 'Bé son về nhà', note: 'Xem ảnh mẫu rồi đưa các bé về đúng chỗ nhé!', shelf: 'keo', rule: 'exact', guide: 'photo',
    solution: [['son-tho', 'phan-tim', 'nuochoa-no']] },
  { id: 1016, title: 'Giờ mở cửa tiệm', note: 'Khách sắp đến rồi. Bày đủ bốn ngăn giúp Mochi nhé!', shelf: 'banh', rule: 'zones',
    zones: [{ label: 'Son', match: { kinds: ['son'] }, cells: [[0, 0, 2]] }, { label: 'Kẻ mắt', match: { kinds: ['ke'] }, cells: [[0, 3, 4]] }, { label: 'Nước hoa', match: { kinds: ['nuochoa'] }, cells: [[1, 0, 2]] }, { label: 'Dưỡng da', match: { kinds: ['duong'] }, cells: [[1, 3, 4]] }],
    solution: [['son-mu', 'son-banh', 'son-sao', 'ke-tho', 'ke-sao'], ['nuochoa-sao', 'nuochoa-banh', 'nuochoa-tho', 'duong-sao', 'duong-tho']] },
]
export const LEVEL = new Map([...LEVELS, ...PAST_LEVELS].map((l) => [l.id, l]))
