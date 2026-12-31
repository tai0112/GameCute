import { describe, expect, it } from 'vitest'
import { applyShopItemToDecor, defaultDecorFor, isItemActiveInDecor, isOwnedDecor, marketCoins, playCoins, SHOP_BY_ID, SHOP_ITEMS, starterCoins, studioCoins, WELCOME_COINS } from '../src/data/shop'
import { newSave, parseSave } from '../src/engine/save'

describe('chợ đồ trang trí & hệ thống xu thưởng theo độ khó', () => {
  it('thưởng xu tăng dần theo độ khó và thưởng ít hơn khi chơi lại', () => {
    expect(playCoins(1, true)).toBeLessThan(playCoins(8, true))
    expect(playCoins(8, true)).toBeLessThan(playCoins(14, true))
    expect(playCoins(14, true)).toBeLessThan(playCoins(19, true))
    expect(playCoins(10, false)).toBeLessThan(playCoins(10, true))

    expect(studioCoins(1, 6, true)).toBeLessThan(studioCoins(55, 14, true))
    expect(studioCoins(55, 14, false)).toBeLessThan(studioCoins(55, 14, true))

    expect(marketCoins(2, true)).toBeLessThan(marketCoins(15, true))
    expect(marketCoins(15, true)).toBeLessThan(marketCoins(28, true))
  })

  it('bản lưu cũ tự động nhận xu chào mừng + hồi tố và lọc sạch mã đồ lạ', () => {
    const oldRaw = { version: 4, done: [1, 12], fairs: [1], studio: { stars: [1, 20] }, ownedDecor: ['tam-vit', 'khong-ton-tai'] }
    const parsed = parseSave(oldRaw)
    expect(parsed.coins).toBe(starterCoins([1, 12], [1], [1, 20]))
    expect(parsed.coins).toBeGreaterThan(WELCOME_COINS)
    expect(parsed.ownedDecor).toEqual(['tam-vit'])
    expect(newSave().coins).toBe(WELCOME_COINS)
  })

  it('phối linh hoạt nhiều đồ bày trí và từng thành phần phòng độc lập', () => {
    const start = defaultDecorFor('tam')
    const vit = SHOP_BY_ID.get('tam-vit')!
    const khay = SHOP_BY_ID.get('tam-khay')!
    const wall = SHOP_BY_ID.get('wall-dem')!

    let next = applyShopItemToDecor(start, 'tam', vit)
    next = applyShopItemToDecor(next, 'tam', khay)
    next = applyShopItemToDecor(next, 'tam', wall)
    expect(next.props).toContain('tam-nen')
    expect(next.props).toContain('tam-vit')
    expect(next.props).toContain('tam-khay')
    expect(next.wall).toBe(wall.swatch?.a)
    expect(isItemActiveInDecor(next, 'tam', vit)).toBe(true)
    expect(isItemActiveInDecor(next, 'tam', wall)).toBe(true)

    // Bấm lại món đồ bày sẽ cất đi mà giữ nguyên các món khác
    const removed = applyShopItemToDecor(next, 'tam', vit)
    expect(removed.props).not.toContain('tam-vit')
    expect(removed.props).toContain('tam-khay')

    // Kiểm tra danh mục không trùng ID và có đủ đồ cho cả 3 phòng
    expect(SHOP_BY_ID.size).toBe(SHOP_ITEMS.length)
    expect(isOwnedDecor('tam-nen', [])).toBe(true)
    expect(isOwnedDecor('tam-vit', [])).toBe(false)
    expect(isOwnedDecor('tam-vit', ['tam-vit'])).toBe(true)
  })
})
