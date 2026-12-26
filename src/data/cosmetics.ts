export type Kind = 'son' | 'phan' | 'mat' | 'nuochoa' | 'mong' | 'duong' | 'nen' | 'mascara' | 'ke'
export type Topper = 'tho' | 'no' | 'tim' | 'tron' | 'la' | 'banh' | 'sao' | 'mu'
export type Theme = 'dau' | 'banh'
export type Tone = 'hong' | 'do' | 'tim' | 'kem' | 'xanh' | 'nau'
export type Shape = 'tron' | 'tim' | 'vuong' | 'am' | 'hu' | 'voi'

export interface Cosmetic {
  id: string
  name: string
  kind: Kind
  topper: Topper
  theme: Theme
  tone: Tone
  shape?: Shape
  /** Kích thước va chạm theo đơn vị kệ; điểm neo là giữa đáy. */
  w: number
  h: number
}

export const KIND_NAMES: Record<Kind, string> = {
  son: 'Son', phan: 'Phấn má', mat: 'Bảng mắt', nuochoa: 'Nước hoa', mong: 'Sơn móng',
  duong: 'Dưỡng da', nen: 'Kem nền', mascara: 'Mascara', ke: 'Kẻ mắt',
}
export const THEME_NAMES: Record<Theme, string> = { dau: 'Sữa dâu', banh: 'Bánh thỏ' }
export const TONES: Record<Tone, { name: string; hex: string }> = {
  hong: { name: 'Hồng', hex: '#FF9DBB' },
  do: { name: 'Đỏ dâu', hex: '#EF6A80' },
  tim: { name: 'Tím', hex: '#C3AEFA' },
  kem: { name: 'Kem', hex: '#FFD894' },
  xanh: { name: 'Bạc hà', hex: '#96DCC6' },
  nau: { name: 'Nâu bánh', hex: '#CF9A78' },
}

export const TOPPER_SIZE: Record<Kind, number> = {
  son: 24, phan: 24, mat: 22, nuochoa: 24, mong: 20, duong: 24, nen: 22, mascara: 20, ke: 18,
}
const BODY: Record<Kind, [number, number]> = {
  son: [28, 50], phan: [48, 46], mat: [54, 40], nuochoa: [46, 54], mong: [30, 46],
  duong: [48, 36], nen: [32, 56], mascara: [22, 62], ke: [18, 66],
}
export function bodySize(kind: Kind, shape?: Shape): [number, number] {
  if (shape === 'voi') return [32, 58]
  if (shape === 'am') return [54, 52]
  return BODY[kind]
}

function make(id: string, name: string, theme: Theme, topper: Topper, tone: Tone, shape?: Shape): Cosmetic {
  const kind = id.split('-')[0] as Kind
  const [w, body] = bodySize(kind, shape)
  return { id, name, kind, topper, theme, tone, shape, w: Math.max(w, TOPPER_SIZE[kind]), h: body + Math.round(TOPPER_SIZE[kind] * 0.85) }
}

export const COSMETICS: Cosmetic[] = [
  // Bộ Sữa dâu
  make('son-tho', 'Son thỏ', 'dau', 'tho', 'hong'),
  make('son-la', 'Son lá dâu', 'dau', 'la', 'do'),
  make('son-tim', 'Son tim hồng', 'dau', 'tim', 'tim'),
  make('son-no', 'Son nơ kẹo', 'dau', 'no', 'xanh'),
  make('phan-tim', 'Phấn má tim', 'dau', 'tim', 'hong'),
  make('phan-la', 'Phấn má dâu', 'dau', 'la', 'do'),
  make('phan-no', 'Phấn má nơ', 'dau', 'no', 'tim'),
  make('mat-tim', 'Bảng mắt sữa dâu', 'dau', 'tim', 'hong'),
  make('mat-no', 'Bảng mắt nơ hồng', 'dau', 'no', 'kem'),
  make('nuochoa-no', 'Nước hoa nơ', 'dau', 'no', 'hong', 'tron'),
  make('nuochoa-tim', 'Nước hoa trái tim', 'dau', 'tron', 'do', 'tim'),
  make('nuochoa-la', 'Nước hoa vườn dâu', 'dau', 'la', 'xanh', 'vuong'),
  make('nuochoa-am', 'Nước hoa ấm trà', 'dau', 'tim', 'tim', 'am'),
  make('mong-la', 'Sơn móng dâu', 'dau', 'la', 'do'),
  make('mong-tim', 'Sơn móng tim', 'dau', 'tim', 'hong'),
  make('duong-tim', 'Kem dưỡng tim', 'dau', 'tim', 'hong', 'hu'),
  make('duong-no', 'Kem dưỡng nơ', 'dau', 'no', 'xanh', 'hu'),
  make('duong-la', 'Sữa dưỡng dâu', 'dau', 'la', 'do', 'voi'),
  make('duong-tron', 'Tinh chất giọt sương', 'dau', 'tron', 'tim', 'voi'),
  make('nen-tim', 'Kem nền tim', 'dau', 'tim', 'kem'),
  make('nen-la', 'Kem nền sữa dâu', 'dau', 'la', 'hong'),
  make('mascara-no', 'Mascara nơ', 'dau', 'no', 'hong'),
  make('mascara-la', 'Mascara lá dâu', 'dau', 'la', 'do'),
  make('ke-tim', 'Kẻ mắt tim', 'dau', 'tim', 'tim'),
  // Bộ Tiệm bánh thỏ
  make('son-banh', 'Son bánh kem', 'banh', 'banh', 'kem'),
  make('son-sao', 'Son sao đường', 'banh', 'sao', 'nau'),
  make('son-tron', 'Son viên kẹo', 'banh', 'tron', 'xanh'),
  make('son-mu', 'Son vương miện', 'banh', 'mu', 'tim'),
  make('phan-banh', 'Phấn má bánh kem', 'banh', 'banh', 'kem'),
  make('phan-tho', 'Phấn má thỏ', 'banh', 'tho', 'nau'),
  make('mat-banh', 'Bảng mắt bánh kem', 'banh', 'banh', 'nau'),
  make('mat-tho', 'Bảng mắt thỏ con', 'banh', 'tho', 'xanh'),
  make('mat-sao', 'Bảng mắt sao đường', 'banh', 'sao', 'tim'),
  make('nuochoa-banh', 'Nước hoa va-ni', 'banh', 'banh', 'kem', 'vuong'),
  make('nuochoa-tho', 'Nước hoa thỏ', 'banh', 'tho', 'nau', 'tron'),
  make('nuochoa-sao', 'Nước hoa sao đường', 'banh', 'sao', 'tim', 'vuong'),
  make('mong-tho', 'Sơn móng thỏ', 'banh', 'tho', 'kem'),
  make('mong-banh', 'Sơn móng bánh kem', 'banh', 'banh', 'nau'),
  make('mong-tron', 'Sơn móng viên kẹo', 'banh', 'tron', 'xanh'),
  make('duong-banh', 'Kem dưỡng bánh su', 'banh', 'banh', 'kem', 'hu'),
  make('duong-tho', 'Kem dưỡng thỏ', 'banh', 'tho', 'nau', 'hu'),
  make('duong-sao', 'Sữa dưỡng sao', 'banh', 'sao', 'xanh', 'voi'),
  make('nen-tho', 'Kem nền thỏ', 'banh', 'tho', 'nau'),
  make('nen-banh', 'Kem nền bánh kem', 'banh', 'banh', 'kem'),
  make('mascara-tho', 'Mascara thỏ', 'banh', 'tho', 'nau'),
  make('mascara-sao', 'Mascara sao', 'banh', 'sao', 'tim'),
  make('ke-tho', 'Kẻ mắt thỏ', 'banh', 'tho', 'kem'),
  make('ke-sao', 'Kẻ mắt sao', 'banh', 'sao', 'xanh'),
]
export const COSMETIC = new Map(COSMETICS.map((c) => [c.id, c]))
/** Hai món cùng khóa sẽ có bóng giống hệt nhau. */
export const silhouetteKey = (c: Cosmetic) => `${c.kind}/${c.shape ?? ''}/${c.topper}`

export const STARTER_COSMETICS = [
  'son-tho', 'son-la', 'son-tim', 'son-banh', 'phan-tim', 'phan-la', 'mat-tim', 'nuochoa-no',
  'nuochoa-tim', 'mong-la', 'duong-tim', 'duong-la', 'duong-banh', 'nen-tim', 'mascara-no', 'ke-tim',
]
