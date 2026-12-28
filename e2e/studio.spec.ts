import { readFileSync } from 'node:fs'
import { test, expect } from '@playwright/test'
import { puzzle } from '../src/engine/studio'
import { at, carry, fingers, grid, canvas, settle, where, more, page as turnTo } from './tools'

test('Phòng 3D giữ tim, đồ và tiến độ sau khi tải lại, xuất rồi nhập bản lưu', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Phòng 3D', exact: true }).click()
  // Lần đầu: hướng dẫn cử chỉ trên ví dụ riêng.
  await page.getByRole('button', { name: 'Bé hiểu rồi' }).click()
  // Chạm Mochi, vuốt trán tới khi có tim, rồi về đúng góc tủ cũ.
  await canvas(page).waitFor(); await page.waitForTimeout(700); await settle(page)
  const view = await where(page)
  await page.getByLabel('Tới chỗ Mochi').click()
  await expect(page.getByLabel('Chơi với Mochi')).toBeVisible(); await settle(page)
  const brow = await at(page, 'w.catPoint("tran")')
  await page.mouse.move(brow.x, brow.y); await page.mouse.down()
  for (let i = 0; i < 400 && !/1 tim/.test((await page.locator('.hearts').getAttribute('aria-label')) ?? ''); i++) { await page.mouse.move(brow.x + Math.sin(i / 5) * 22, brow.y + Math.sin(i / 5) * 5); await page.waitForTimeout(12) }
  await page.mouse.up()
  await page.getByRole('button', { name: 'Xong' }).click(); await settle(page)
  expect(await where(page)).toEqual(view)
  await more(page, 'Tự do')
  await page.getByLabel('Cỡ phòng').selectOption('3')
  if (!(await page.locator('.flat').isVisible())) { await grid(page) }
  await page.locator('.goods3 button').first().click()
  await page.getByLabel('Ô 72', { exact: true }).click()
  await page.getByLabel('Cỡ phòng').selectOption('1')
  const count = page.locator('.tally')
  await expect(count).toContainText('0/24')
  await more(page, 'Thử thách')
  // Màn 1 xếp theo màu: đổi thứ tự hai món cùng màu vẫn đúng.
  const g = puzzle(1), used = new Set<number>()
  for (const model of [...g.bag].reverse()) {
    const i = g.target.findIndex((_, i) => !used.has(i) && g.fits(i, model)); used.add(i)
    await (await turnTo(page, model)).click()
    await page.locator(`.flat [data-i="${i}"]`).click()
  }
  await expect(count).toContainText('8/8')
  await expect(page.getByText(/Tủ xinh quá/)).toHaveCount(0)
  await page.getByRole('button', { name: 'Kiểm tra' }).click()
  await expect(page.getByText(/Tủ xinh quá/)).toBeVisible()
  await page.reload()
  await expect(page.locator('.hearts')).toContainText('♥ 1')
  await expect(count).toContainText('8/8')
  await expect(page.getByText(/Tủ xinh quá/)).toBeVisible()
  await page.goto('/#/')
  await page.getByRole('button', { name: 'Cài đặt' }).click()
  const file = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Xuất bản lưu' }).click()
  const save = readFileSync(await (await file).path())
  await page.getByRole('button', { name: 'Chơi lại từ đầu' }).click(); await page.getByRole('button', { name: 'Xóa hết' }).click()
  await page.setInputFiles('input[type=file]', { name: 'x.json', mimeType: 'application/json', buffer: save })
  await page.getByRole('button', { name: 'Thay bằng bản lưu' }).click()
  await page.goto('/#/studio')
  await expect(count).toContainText('8/8')
  await more(page, 'Tự do')
  await page.getByLabel('Cỡ phòng').selectOption('3')
  await expect(count).toContainText('1/72')
})

test('bản tĩnh hướng dẫn mở dịch vụ khi chọn chơi mạng', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Chơi cùng nhau' }).click()
  await expect(page.getByText('npm run lan')).toBeVisible()
  await page.getByRole('button', { name: 'Về phòng' }).click()
  await expect(page.getByRole('button', { name: 'Phòng 3D', exact: true })).toBeVisible()
})


test('giỏ hiện tên, vuốt trên thẻ để lật trang và kéo thẳng lên kệ', async ({ page }, info) => {
  test.skip(info.project.name !== 'dien-thoai', 'Thử cử chỉ cảm ứng Chromium')
  await page.addInitScript(() => localStorage.setItem('bbisummer-huong-dan', '1'))
  await page.goto('/#/studio')
  await page.getByRole('button', { name: '2D', exact: true }).tap()
  await grid(page)
  const card = page.locator('.goods3 button[data-model]').nth(1)
  const pager = page.locator('.strip span')
  const center = async (loc: typeof card) => {
    const rect = (await loc.boundingBox())!
    return { x: rect.x + rect.width / 2, y: rect.y + rect.height / 2 }
  }
  await expect(card.locator('.goodsName')).toHaveText((await card.getAttribute('aria-label'))!)
  const touch = await fingers(page)
  for (const [dx, n] of [[-95, 2], [95, 1]]) {
    const from = await center(card)
    await touch.down(from)
    await touch.move({ x: from.x + dx / 2, y: from.y })
    await touch.move({ x: from.x + dx, y: from.y })
    await touch.up()
    await expect(pager).toContainText(`Trang ${n}/`)
    await expect(page.locator('.goods3 [aria-pressed=true]')).toHaveCount(0)
  }
  await carry(page, await center(card), await center(page.locator('.flat [data-i]').first()), true)
  await expect(page.locator('.tally')).toContainText('1/8')
})
