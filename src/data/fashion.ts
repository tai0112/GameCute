export type Slot = 'hair' | 'dress' | 'top' | 'bottom' | 'shoes' | 'head' | 'bag' | 'jewel'
export type Motif = 'dau' | 'anhdao' | 'hoa' | 'tho' | 'sao' | 'mua' | 'tim' | 'cham' | 'caro' | 'tron'
export interface Fashion {
  id: string
  name: string
  slot: Slot
  tags: string[]
  /** Kiểu vẽ, màu chính, màu phụ và họa tiết cho lớp ảnh. */
  cut: string
  color: string
  trim: string
  motif: Motif
}
export const SLOT_NAMES: Record<Slot, string> = {
  hair: 'Tóc', dress: 'Váy liền', top: 'Áo', bottom: 'Quần, chân váy', shoes: 'Giày', head: 'Cài đầu', bag: 'Túi', jewel: 'Trang sức',
}
const f = (id: string, name: string, slot: Slot, cut: string, color: string, trim: string, motif: Motif = 'tron', tags: string[] = []): Fashion =>
  ({ id, name, slot, cut, color, trim, motif, tags })

export const FASHION: Fashion[] = [
  f('h-dai', 'Tóc dài mây trôi', 'hair', 'dai', '#A9705C', '#C58A72'),
  f('h-bim', 'Hai bím tóc', 'hair', 'bim', '#8A5A4C', '#FFABC4'),
  f('h-bui', 'Búi đôi gấu con', 'hair', 'bui', '#F0A7B8', '#FFC9D9'),
  f('h-bob', 'Tóc ngắn va-ni', 'hair', 'bob', '#E9BE82', '#F6D8A8'),
  f('h-duoi', 'Đuôi ngựa cao', 'hair', 'duoi', '#6E4B55', '#A8E5D3'),
  f('h-xoan', 'Tóc xoăn công chúa', 'hair', 'xoan', '#B79AE8', '#D5C4FA'),
  f('h-dautay', 'Đuôi tóc dâu sữa', 'hair', 'dautay', '#7A4A38', '#FFF1DE', 'dau'),
  f('h-mat', 'Tóc ngắn mật ong', 'hair', 'mat', '#E3AE66', '#FFFDF8', 'hoa'),
  f('h-sao', 'Búi đôi trăng sao', 'hair', 'sao', '#6B4A86', '#C9B0F2', 'sao'),

  f('d-dau', 'Váy dâu tây', 'dress', 'xoe', '#FFABC4', '#FFFFFF', 'dau', ['qua']),
  f('d-may', 'Váy mây trắng', 'dress', 'suong', '#FFFFFF', '#C9DDFF', 'tim'),
  f('d-hoa', 'Váy vườn hoa', 'dress', 'xoe', '#BFEBDD', '#FFF7EA', 'hoa', ['hoa']),
  f('d-tho', 'Váy tạp dề thỏ', 'dress', 'suong', '#F1C79C', '#FFF7EA', 'tho', ['tho']),
  f('d-anhdao', 'Váy anh đào', 'dress', 'xoe', '#FFF4DC', '#EF6A80', 'anhdao', ['qua']),
  f('d-dahoi', 'Đầm dạ hội ánh trăng', 'dress', 'dai', '#A99AE8', '#FFE7A3', 'sao', ['da-hoi']),
  f('d-hong', 'Đầm công chúa hồng', 'dress', 'dai', '#FF9DBB', '#FFE4EC', 'tim', ['da-hoi']),
  f('d-mua', 'Váy giọt mưa', 'dress', 'suong', '#B5DAF7', '#FFFFFF', 'mua', ['mua']),
  f('d-tapde', 'Váy tạp dề dâu sữa', 'dress', 'tapde', '#F2708F', '#FFF4E4', 'dau', ['qua']),
  f('d-bacha', 'Váy yếm bạc hà', 'dress', 'bacha', '#7FB59A', '#FFF6E6', 'hoa', ['hoa']),
  f('d-tang', 'Đầm tầng trăng sao', 'dress', 'tang', '#A583DC', '#F6D27C', 'sao', ['da-hoi']),

  f('t-dau', 'Áo phông dâu', 'top', 'phong', '#FFF7EA', '#EF6A80', 'dau', ['qua']),
  f('t-kem', 'Áo cổ tròn kem', 'top', 'phong', '#FFE7BD', '#FFFFFF'),
  f('t-tho', 'Áo len thỏ', 'top', 'dai', '#E9BFA2', '#FFF7EA', 'tho', ['tho']),
  f('t-no', 'Áo nơ tím', 'top', 'phong', '#D5C8FF', '#A98FEF', 'tim'),
  f('t-mua', 'Áo mưa vàng', 'top', 'dai', '#FFDC73', '#F0B93E', 'mua', ['mua']),

  f('b-xoe', 'Chân váy xòe hồng', 'bottom', 'xoe', '#FFABC4', '#FFE4EC'),
  f('b-bo', 'Quần bò lửng', 'bottom', 'quan', '#8FB4E0', '#C6DBF5'),
  f('b-hoa', 'Chân váy hoa nhí', 'bottom', 'xoe', '#FFF1D0', '#A8E5D3', 'hoa', ['hoa']),
  f('b-caro', 'Chân váy ca-rô bánh quy', 'bottom', 'xoe', '#E3B48A', '#FFF7EA', 'caro'),
  f('b-tutu', 'Chân váy tutu tím', 'bottom', 'tutu', '#C9B9FF', '#EDE7FF', 'cham'),

  f('s-bup', 'Giày búp bê kem', 'shoes', 'bup', '#FFF1D8', '#FFABC4', 'tron', ['sang']),
  f('s-thao', 'Giày thể thao trắng', 'shoes', 'thao', '#FFFFFF', '#A8E5D3', 'tron', ['sang']),
  f('s-ung', 'Ủng mưa vàng', 'shoes', 'ung', '#FFD35C', '#F0B93E', 'tron', ['ung']),
  f('s-tho', 'Dép bông thỏ', 'shoes', 'tho', '#FFF0F4', '#FFABC4', 'tron', ['sang', 'tho']),
  f('s-tinh', 'Giày thủy tinh', 'shoes', 'bup', '#D9F3FF', '#9FD8F2', 'tron', ['sang']),
  f('s-do', 'Giày quai đỏ', 'shoes', 'quai', '#B3303F', '#FFF4E4'),
  f('s-bot', 'Bốt bạc hà', 'shoes', 'bot', '#8FC0A6', '#FFF6E6', 'tron', ['sang']),
  f('s-tim', 'Giày quai tím', 'shoes', 'quai', '#7450A6', '#F6D27C'),

  f('a-nodau', 'Nơ dâu đeo tóc', 'head', 'no', '#EF6A80', '#7CC58F', 'dau', ['no']),
  f('a-no', 'Nơ hồng', 'head', 'no', '#FF9DBB', '#FFE4EC', 'tron', ['no']),
  f('a-hoa', 'Vòng hoa', 'head', 'hoa', '#FFABC4', '#A8E5D3', 'hoa', ['hoa']),
  f('a-mien', 'Vương miện ngọc', 'head', 'mien', '#FFD978', '#C9B9FF', 'tron', ['vuong-mien']),
  f('a-caro', 'Nơ ca-rô dâu', 'head', 'nocaro', '#D93648', '#FFF4E4', 'dau', ['no']),
  f('a-munho', 'Mũ tai thỏ bạc hà', 'head', 'munho', '#A9D3BC', '#FFC4C8', 'hoa', ['hoa', 'tho']),
  f('a-miensao', 'Vương miện tím', 'head', 'miensao', '#F3C558', '#8E63D6', 'sao', ['vuong-mien']),

  f('g-dau', 'Túi quả dâu', 'bag', 'dau', '#EF6A80', '#7CC58F', 'dau', ['qua']),
  f('g-gio', 'Giỏ mây dã ngoại', 'bag', 'gio', '#DDAA78', '#FFF7EA', 'tron', ['gio']),
  f('g-tho', 'Túi thỏ bông', 'bag', 'tho', '#FFF7EA', '#FFABC4', 'tho', ['tho']),
  f('g-cheo', 'Túi chéo thỏ vàng', 'bag', 'cheo', '#F5C443', '#FFFDF8', 'tho', ['tho']),

  f('j-ngoc', 'Chuỗi ngọc trai', 'jewel', 'chuoi', '#FFFDF6', '#E5D5CC', 'tron', ['ngoc']),
  f('j-tim', 'Dây chuyền tim', 'jewel', 'day', '#FF7FA3', '#FFD978', 'tim'),
  f('j-sao', 'Khuyên tai sao', 'jewel', 'taisao', '#FFD978', '#F0B93E', 'sao'),
  f('j-xanh', 'Khuyên tai ngọc xanh', 'jewel', 'taingoc', '#8FD9C4', '#FFD978', 'tron', ['ngoc']),
]
export const FASHIONS = new Map(FASHION.map((x) => [x.id, x]))
/** Ba dáng có sẵn của Mây, dùng chung cho tủ đồ, phòng chờ và mọi cảnh chơi. */
export const LOOKS = [
  { id: 'dau', name: 'Dâu sữa', outfit: { hair: 'h-dautay', dress: 'd-tapde', shoes: 's-do', head: 'a-caro' } },
  { id: 'tho', name: 'Thỏ bạc hà', outfit: { hair: 'h-mat', dress: 'd-bacha', shoes: 's-bot', head: 'a-munho', bag: 'g-cheo' } },
  { id: 'sao', name: 'Công chúa sao', outfit: { hair: 'h-sao', dress: 'd-tang', shoes: 's-tim', head: 'a-miensao' } },
] as const satisfies readonly { id: string; name: string; outfit: Partial<Record<Slot, string>> }[]
export const STARTER_FASHION = [
  ...LOOKS.flatMap((l) => Object.values(l.outfit) as string[]),
  'h-dai', 'h-bim', 'd-dau', 'd-may', 'd-hoa', 't-dau', 't-kem', 'b-xoe', 'b-bo', 's-bup', 's-thao', 'a-no', 'a-hoa', 'g-dau', 'j-ngoc', 'j-tim',
]

export interface Condition { text: string; slots: Slot[]; tag?: string }
export interface Invite { id: string; title: string; note: string; conditions: Condition[] }
const CLOTHES: Slot[] = ['dress', 'top', 'bottom']
export const INVITES: Invite[] = [
  { id: 'tiec-tra-dau', title: 'Tiệc trà dâu', note: 'Trà dâu đã pha xong rồi. Mây mặc gì đến tiệc nhỉ?', conditions: [
    { text: 'Một trang phục in hình quả', slots: CLOTHES, tag: 'qua' }, { text: 'Một phụ kiện nơ', slots: ['head'], tag: 'no' }, { text: 'Đôi giày sáng màu', slots: ['shoes'], tag: 'sang' }] },
  { id: 'tiem-banh', title: 'Phụ bếp tiệm bánh thỏ', note: 'Hôm nay tiệm cần một phụ bếp thật đáng yêu!', conditions: [
    { text: 'Một trang phục hình thỏ', slots: CLOTHES, tag: 'tho' }, { text: 'Mang theo một chiếc túi', slots: ['bag'] }, { text: 'Có cài đầu cho gọn', slots: ['head'] }] },
  { id: 'ngay-mua', title: 'Ngày mưa bong bóng', note: 'Mưa rơi tí tách. Ra ngoài nghịch vũng nước thôi!', conditions: [
    { text: 'Một trang phục ngày mưa', slots: CLOTHES, tag: 'mua' }, { text: 'Đôi ủng', slots: ['shoes'], tag: 'ung' }] },
  { id: 'da-ngoai', title: 'Dã ngoại vườn hoa', note: 'Vườn hoa nở rồi, mình mang bánh đi nhé!', conditions: [
    { text: 'Một trang phục in hoa', slots: CLOTHES, tag: 'hoa' }, { text: 'Vòng hoa trên tóc', slots: ['head'], tag: 'hoa' }, { text: 'Giỏ đựng bánh', slots: ['bag'], tag: 'gio' }] },
  { id: 'anh-trang', title: 'Dạ hội ánh trăng', note: 'Đêm nay trăng tròn, lâu đài mở hội.', conditions: [
    { text: 'Đầm dạ hội', slots: ['dress'], tag: 'da-hoi' }, { text: 'Vương miện', slots: ['head'], tag: 'vuong-mien' }, { text: 'Trang sức ngọc', slots: ['jewel'], tag: 'ngoc' }] },
]
