import { useState } from 'react'
import { isItemActiveInDecor, isOwnedDecor, SHOP_ITEMS, type ShopCategory, type ShopItem } from '../data/shop'
import type { RoomDecor, RoomSpace } from '../engine/plan'
import { play } from './audio'
import { Btn, Dialog } from './common'
import { update, useSave } from './store'

const ROOM_TABS: readonly [RoomSpace | 'all' | 'shared', string][] = [
  ['all', '✨ Tất cả'],
  ['khach', '🛋️ Khách'],
  ['ngu', '🛏️ Ngủ'],
  ['tam', '🛁 Tắm'],
  ['shared', '🎨 Chung'],
]

const CAT_TABS: readonly [ShopCategory | 'all', string][] = [
  ['all', 'Tất cả'],
  ['prop', '🧸 Đồ bày'],
  ['wall', '🎨 Tường'],
  ['floor', '🪵 Sàn'],
  ['rug', '🧶 Thảm'],
  ['accent', '🎀 Nội thất'],
]

const ROOM_TAG: Record<RoomSpace | 'all', string> = {
  khach: 'Phòng khách',
  ngu: 'Phòng ngủ',
  tam: 'Phòng tắm',
  all: 'Cả 3 phòng',
}

export function ItemPreview({ item }: { item: ShopItem }) {
  const a = item.swatch?.a ?? '#ffe4ec'
  const b = item.swatch?.b ?? '#ffffff'
  if (item.category === 'wall') {
    return (
      <div className="shopThumb wall" style={{ background: `radial-gradient(circle at 24% 30%, ${b} 4px, transparent 5px), radial-gradient(circle at 72% 66%, ${b} 4px, transparent 5px), ${a}` }}>
        <span>{item.icon}</span>
      </div>
    )
  }
  if (item.category === 'floor') {
    return (
      <div className="shopThumb floor" style={{ background: `repeating-linear-gradient(90deg, ${a} 0 18px, ${b} 18px 36px)` }}>
        <span>{item.icon}</span>
      </div>
    )
  }
  if (item.category === 'rug') {
    return (
      <div className="shopThumb rug">
        <i style={{ background: a }} />
        <span>{item.icon}</span>
      </div>
    )
  }
  if (item.category === 'accent') {
    return (
      <div className="shopThumb accent" style={{ background: `linear-gradient(135deg, ${a}, #fffdf9)` }}>
        <span>{item.icon}</span>
      </div>
    )
  }
  return (
    <div className="shopThumb prop" style={{ background: `linear-gradient(135deg, ${a}44, ${b}55)` }}>
      <span>{item.icon}</span>
    </div>
  )
}

interface Props {
  space: RoomSpace
  decors: Partial<Record<RoomSpace, RoomDecor>>
  onApply: (targetSpace: RoomSpace, item: ShopItem) => void
  onClose: () => void
}

export function ShopModal({ space, decors, onApply, onClose }: Props) {
  const { coins, ownedDecor } = useSave()
  const [roomFilter, setRoomFilter] = useState<RoomSpace | 'all' | 'shared'>('all')
  const [catFilter, setCatFilter] = useState<ShopCategory | 'all'>('all')
  const [toast, setToast] = useState('')

  const items = SHOP_ITEMS.filter((it) => {
    if (roomFilter === 'shared' && it.room !== 'all') return false
    if (roomFilter !== 'all' && roomFilter !== 'shared' && it.room !== roomFilter) return false
    if (catFilter !== 'all' && it.category !== catFilter) return false
    return true
  })

  const buy = (item: ShopItem) => {
    if (isOwnedDecor(item.id, ownedDecor)) return
    if (coins < item.price) {
      play('back')
      setToast(`Cần thêm ${item.price - coins} xu để mua ${item.name}. Qua thêm màn để kiếm xu nhé!`)
      return
    }
    update((s) => ({ coins: Math.max(0, s.coins - item.price), ownedDecor: [...new Set([...s.ownedDecor, item.id])] }))
    play('win')
    const target: RoomSpace = item.room === 'all' ? space : item.room
    onApply(target, item)
    setToast(`Đã mua "${item.name}" và đặt ngay vào ${ROOM_TAG[target]}!`)
  }

  return (
    <Dialog title="🛍️ Chợ Đồ Trang Trí" wide onClose={onClose}>
      <div className="shopWalletBar">
        <span className="coinPill">🪙 <b>{coins}</b> xu</span>
        <small>Qua màn để nhận thêm xu (màn càng khó thưởng càng cao!)</small>
      </div>

      <div className="shopFilters" role="tablist" aria-label="Lọc theo phòng">
        {ROOM_TABS.map(([id, label]) => (
          <button key={id} type="button" role="tab" aria-selected={roomFilter === id} onClick={() => { play('tap'); setRoomFilter(id) }}>{label}</button>
        ))}
      </div>

      <div className="shopCats" role="tablist" aria-label="Lọc theo loại đồ">
        {CAT_TABS.map(([id, label]) => (
          <button key={id} type="button" role="tab" aria-selected={catFilter === id} onClick={() => { play('tap'); setCatFilter(id) }}>{label}</button>
        ))}
      </div>

      {toast && <p className="shopToast" role="status">{toast}</p>}

      <div className="shopGrid">
        {items.map((item) => {
          const owned = isOwnedDecor(item.id, ownedDecor)
          const target: RoomSpace = item.room === 'all' ? space : item.room
          const active = owned && isItemActiveInDecor(decors[target], target, item)
          const canBuy = coins >= item.price
          return (
            <article key={item.id} className="shopCard" data-owned={owned || undefined} data-active={active || undefined}>
              <ItemPreview item={item} />
              <div className="shopInfo">
                <b>{item.name}</b>
                <small className="shopTag">{ROOM_TAG[item.room]}</small>
                <p>{item.desc}</p>
              </div>
              {owned ? (
                <button type="button" className={`shopAct ${active ? 'on' : 'use'}`} onClick={() => { play('place'); onApply(target, item); setToast(active && item.category === 'prop' ? `Đã cất "${item.name}".` : `Đã đặt "${item.name}" vào ${ROOM_TAG[target]}!`) }}>
                  {active ? (item.category === 'prop' ? 'Đang bày ✓ (Cất)' : 'Đang dùng ✓') : `Đặt vào ${target === 'khach' ? 'Khách' : target === 'ngu' ? 'Ngủ' : 'Tắm'}`}
                </button>
              ) : (
                <button type="button" className="shopAct buy" disabled={!canBuy} onClick={() => buy(item)}>
                  🪙 {item.price} xu
                </button>
              )}
            </article>
          )
        })}
      </div>

      <div className="row end" style={{ marginTop: 12 }}>
        <Btn kind="main" label="Xong" onClick={onClose} />
      </div>
    </Dialog>
  )
}
