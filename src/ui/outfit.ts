import { useSave } from './store'
/** Bộ Mây đang mặc trong bản lưu; các cảnh không chỉ định bộ khác thì dùng bộ này. */
export const useOwnedOutfit = () => useSave().outfit
