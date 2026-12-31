import { useState } from 'react'
import { isItemActiveInDecor, isOwnedDecor, SHOP_ITEMS, type ShopCategory, type ShopItem } from '../data/shop'
import type { RoomDecor, RoomSpace } from '../engine/plan'
import { play } from './audio'
import { Btn, Dialog } from './common'
import { ItemPreview } from './ShopModal'
import { update, useSave } from './store'

const ROOM_NAMES: Record<RoomSpace, string> = { khach: 'Phòng khách', ngu: 'Phòng ngủ', tam: 'Phòng tắm' }
const TABS: readonly [ShopCategory, string][] = [
  ['prop', '🧸 Đồ bày'],
  ['wall', '🎨 Tường'],
  ['floor', '🪵 Sàn'],
  ['rug', '🧶 Thảm'],
  ['accent', '🎀 Nội thất'],
]

interface Props {
  space: RoomSpace
  decor?: RoomDecor
  onApply: (item: ShopItem) => void
  onReset: () => void
  onOpenShop: () => void
  onClose: () => void
}

export function RoomDecorModal({ space, decor, onApply, onReset, onOpenShop, onClose }: Props) {
  const { coins, ownedDecor } = useSave()
  const [tab, setTab] = useState<ShopCategory>('prop')
  const [note, setNote] = useState('')

  const items = SHOP_ITEMS.filter((it) => it.category === tab && (it.room === 'all' || it.room === space))
  const propCount = (decor?.props ?? (space === 'ngu' ? ['ngu-gau'] : space === 'tam' ? ['tam-nen'] : ['khach-khung'])).length

  const tapItem = (item: ShopItem) => {
    const owned = isOwnedDecor(item.id, ownedDecor)
    if (owned) {
      play('place')
      onApply(item)
      setNote('')
      return
    }
    if (coins < item.price) {
      play('back')
      setNote(`Thiếu ${item.price - coins} xu để mua "${item.name}". Qua thêm màn để kiếm xu nhé!`)
      return
    }
    update((s) => ({ coins: Math.max(0, s.coins - item.price), ownedDecor: [...new Set([...s.ownedDecor, item.id])] }))
    play('win')
    onApply(item)
    setNote(`Đã mua & đặt "${item.name}" vào ${ROOM_NAMES[space]}!`)
  }

  return (
    <Dialog title={`🎨 Trang trí ${ROOM_NAMES[space]}`} wide onClose={onClose}>
      <div className="shopWalletBar">
        <span className="coinPill">🪙 <b>{coins}</b> xu</span>
        <Btn kind="soft" label="🛍️ Mở Chợ đầy đủ" onClick={onOpenShop} />
      </div>

      <div className="shopFilters" role="tablist" aria-label="Thành phần trang trí">
        {TABS.map(([id, label]) => (
          <button key={id} type="button" role="tab" aria-selected={tab === id} onClick={() => { play('tap'); setTab(id) }}>
            {label}{id === 'prop' ? ` (${propCount})` : ''}
          </button>
        ))}
      </div>

      {tab === 'prop' && <p className="decorTip">Bé có thể bật nhiều món đồ bày trí cùng lúc trong {ROOM_NAMES[space]}!</p>}
      {note && <p className="shopToast" role="status">{note}</p>}

      <div className="shopGrid compact">
        {items.map((item) => {
          const owned = isOwnedDecor(item.id, ownedDecor)
          const active = owned && isItemActiveInDecor(decor, space, item)
          return (
            <button key={item.id} type="button" className="decorTile" aria-pressed={active} data-locked={!owned || undefined} onClick={() => tapItem(item)}>
              <ItemPreview item={item} />
              <b>{item.name}</b>
              <small>
                {owned ? (active ? 'Đang dùng ✓' : item.category === 'prop' ? 'Bấm để bày' : 'Bấm để chọn') : `🔒 🪙 ${item.price} xu`}
              </small>
            </button>
          )
        })}
      </div>

      <div className="row end" style={{ marginTop: 12 }}>
        {decor && <Btn label="Về mặc định" onClick={() => { play('back'); onReset(); setNote('Đã đưa phòng về kiểu mặc định.') }} />}
        <Btn kind="main" label="Xong" onClick={onClose} />
      </div>
    </Dialog>
  )
}
