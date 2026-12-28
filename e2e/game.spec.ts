import { expect, test, type Locator, type Page } from '@playwright/test'
import { readFileSync } from 'node:fs'
import { LEVELS } from '../src/data/levels'

const errors: string[] = []
test.beforeEach(({ page }) => {
  errors.length = 0
  page.on('pageerror', (e) => errors.push(String(e)))
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()) })
})
test.afterEach(() => expect(errors).toEqual([]))

const mid = async (l: Locator) => { const b = (await l.boundingBox())!; return { x: b.x + b.width / 2, y: b.y + b.height / 2, b } }
/** Kéo thật: chuột trên máy tính, sự kiện chạm gốc của trình duyệt trên điện thoại. */
async function dragTo(page: Page, from: Locator, to: { x: number; y: number }, mobile: boolean) {
  await from.scrollIntoViewIfNeeded()
  const a = await mid(from)
  if (!mobile) { await page.mouse.move(a.x, a.y); await page.mouse.down(); await page.mouse.move(a.x, a.y - 30, { steps: 3 }); await page.mouse.move(to.x, to.y, { steps: 8 }); await page.mouse.up(); return }
  const cdp = await page.context().newCDPSession(page)
  const send = (type: 'touchStart' | 'touchMove' | 'touchEnd', x = 0, y = 0) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] })
  await send('touchStart', a.x, a.y)
  const ty = to.y + 46
  for (let i = 1; i <= 10; i++) await send('touchMove', a.x + ((to.x - a.x) * Math.max(0, i - 3)) / 7, a.y + ((ty - a.y) * i) / 10)
  await send('touchEnd')
}
const good = (page: Page, model: string) => page.locator(`.good[data-piece="${model}"]`)
const cell = (page: Page, id: string) => page.locator(`[data-cell="${id}"] > rect`)
const check = (page: Page) => page.getByRole('button', { name: 'Kiểm tra' }).click()
async function tapSolve(page: Page, id: number) {
  await page.goto(`/#/man/${id}`)
  const ready = page.getByRole('button', { name: 'Xếp thôi' })
  await page.locator('.shelf').waitFor()
  if (await ready.isVisible()) await ready.click()
  for (const [r, row] of LEVELS[id - 1].solution.entries()) for (const [c, model] of row.entries()) { await good(page, model).click(); await cell(page, `${r}-${c}`).click() }
  await check(page)
  await expect(page.getByRole('heading', { name: 'Xếp xong rồi!' })).toBeVisible()
}

test('kéo thả màn 01, thả ngoài thì về giỏ, tải lại giữ màn dở', async ({ page }, info) => {
  const mobile = info.project.name === 'dien-thoai'
  await page.goto('/#/man/1')
  const base = async (id: string) => { const { x, b } = await mid(cell(page, id)); return { x, y: b.y + b.height - 4 } }
  await dragTo(page, good(page, 'son-tho'), { x: 10, y: 20 }, mobile)
  await expect(good(page, 'son-tho')).toBeVisible()
  await dragTo(page, good(page, 'son-tho'), await base('0-1'), mobile)
  await expect(good(page, 'son-tho')).toHaveCount(0)
  await page.reload()
  await expect(page.locator('.thing[data-piece="son-tho"]')).toBeVisible()
  await dragTo(page, page.locator('.thing[data-piece="son-tho"]'), await base('0-0'), mobile)
  // Không bóng đáp án nào trên kệ, ảnh mẫu chỉ mở khi được hỏi.
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect(page.locator('.cell .thing, .cell [data-shade]')).toHaveCount(0)
  // Đặt từ giỏ lên ô có đồ: món cũ về giỏ. Thử sai trước rồi đổi chỗ hai món trên kệ.
  await dragTo(page, good(page, 'phan-tim'), await base('0-0'), mobile)
  await expect(good(page, 'son-tho')).toBeVisible()
  await dragTo(page, good(page, 'son-tho'), await base('0-1'), mobile)
  await dragTo(page, good(page, 'nuochoa-no'), await base('0-2'), mobile)
  await check(page)
  await expect(page.locator('.say')).toContainText('Đúng 1 món, còn 2 món sai hoặc thiếu.')
  await dragTo(page, page.locator('.thing[data-piece="phan-tim"]'), await base('0-1'), mobile)
  await expect(page.getByRole('button', { name: /^Son thỏ, tầng 1, ô 1/ })).toBeVisible()
  await page.getByRole('button', { name: 'Hoàn tác' }).click()
  await expect(page.getByRole('button', { name: /^Son thỏ, tầng 1, ô 2/ })).toBeVisible()
  // Nhấc lại nhiều lần, lần nào thả cũng có chuyển động và không sinh bản sao.
  for (let k = 0; k < 10; k++) {
    await dragTo(page, page.locator('.thing[data-piece="son-tho"]'), await base(k % 2 ? '0-1' : '0-0'), mobile)
    expect(await page.locator('.thing[data-piece="son-tho"] .slide').evaluate((e) => e.getAnimations().length), `lần ${k + 1}`).toBeGreaterThan(0)
    await expect(page.locator('.thing')).toHaveCount(3)
    await page.waitForTimeout(400)
  }
  await dragTo(page, page.locator('.thing[data-piece="son-tho"]'), await base('0-0'), mobile)
  await check(page)
  await expect(page.getByRole('heading', { name: 'Xếp xong rồi!' })).toBeVisible()
  await expect(page.getByText('Nơ dâu đeo tóc')).toBeVisible()
})

test('màn 03 xếp sai chỉ báo số, gợi ý hai bước tự tắt, hoán vị nào cũng được, mang đồ mượn sang trang trí', async ({ page }) => {
  await page.goto('/#/man/3')
  const wrong = [['son-tho', '1-0'], ['son-la', '0-0'], ['son-tim', '0-1'], ['nuochoa-no', '0-2'], ['nuochoa-tim', '1-1'], ['nuochoa-la', '1-2']]
  for (const [m, c] of wrong) { await good(page, m).click(); await cell(page, c).click() }
  await expect(page.locator('.say')).not.toContainText(/chưa hợp|cần đứng/)
  await check(page)
  await expect(page.locator('.say')).toContainText('Đúng 4 món, còn 2 món sai hoặc thiếu.')
  await page.getByRole('button', { name: 'Gợi ý' }).click()
  await expect(page.locator('.say')).toContainText('Mỗi ngăn cần')
  await expect(page.locator('.cell .pulse')).toHaveCount(0)
  await page.getByRole('button', { name: 'Gợi ý' }).click()
  await expect(page.locator('.cell .pulse')).toHaveCount(1)
  await expect(page.locator('.cell .pulse')).toHaveCount(0, { timeout: 2600 })
  await page.locator('.thing[data-piece="son-tho"]').click(); await page.locator('.thing[data-piece="nuochoa-no"]').click()
  await check(page)
  await page.getByRole('button', { name: 'Mang sang góc trang trí' }).click()
  await expect(page.locator('[data-placed]')).toHaveCount(6)
})

for (const [from, to] of [[1, 10], [11, 20]]) test(`chơi hết màn ${from} tới ${to}, chơi lại không nhân đôi quà`, async ({ page }, info) => {
  for (let id = from; id <= to; id++) await tapSolve(page, id)
  await tapSolve(page, from)
  await expect(page.getByText('đã nhận quà')).toBeVisible()
  await page.goto('/#/album'); await expect(page.locator('.cards li')).toHaveCount(10)
  await page.goto('/#/man'); await expect(page.locator('.count')).toHaveText('10/20')
  await page.screenshot({ path: `test-results/shots/${info.project.name}-man-${from}.png` })
})

test('trang trí: đặt, hoàn tác, làm lại, bày ở phòng chính', async ({ page }, info) => {
  const mobile = info.project.name === 'dien-thoai'
  await page.goto('/#/trang-tri')
  const s = (await page.locator('.shelf > g').first().boundingBox())!
  await dragTo(page, page.locator('.good[data-model="son-tho"]'), { x: s.x + s.width * 0.3, y: s.y + s.height * 0.63 }, mobile)
  await expect(page.locator('[data-placed]')).toHaveCount(1)
  await page.locator('.good[data-model="son-la"]').click()
  await page.locator('.shelf').getByRole('button', { name: 'Đặt vào tầng 1' }).click()
  await expect(page.locator('[data-placed]')).toHaveCount(2)
  await page.getByRole('button', { name: 'Hoàn tác' }).click(); await expect(page.locator('[data-placed]')).toHaveCount(1)
  await page.getByRole('button', { name: 'Làm lại' }).click(); await expect(page.locator('[data-placed]')).toHaveCount(2)
  await page.screenshot({ path: `test-results/shots/${info.project.name}-trangtri.png` })
  await page.reload(); await expect(page.locator('[data-placed]')).toHaveCount(2)
})

test('thư mời mượn đồ, nhận quà, trả đồ; xuất PNG và nhập bản lưu', async ({ page }, info) => {
  await page.goto('/#/thu-moi/tiec-tra-dau')
  const go = page.getByRole('button', { name: 'Mây sẵn sàng rồi!' })
  await expect(go).toBeDisabled()
  await page.locator('[data-wear="d-anhdao"]').click()
  await page.getByRole('button', { name: 'Cài đầu', exact: true }).click(); await page.locator('[data-wear="a-no"]').click()
  await page.screenshot({ path: `test-results/shots/${info.project.name}-thumoi.png` })
  await go.click()
  await expect(page.getByText('Nước hoa ấm trà')).toBeVisible()
  await page.goto('/#/tu-do'); await expect(page.locator('[data-wear="d-anhdao"]')).toHaveCount(0)
  await page.goto('/#/')
  await page.getByRole('button', { name: 'Chụp căn phòng' }).click()
  await page.evaluate(() => { (navigator as { canShare?: unknown }).canShare = undefined })
  const png = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Lưu ảnh PNG' }).click()
  const file = await (await png).path()
  expect(readFileSync(file).subarray(1, 4).toString()).toBe('PNG')
  await (await png).saveAs(`test-results/shots/${info.project.name}-phong.png`)
  await page.getByRole('button', { name: 'Đóng' }).click()
  await page.getByRole('button', { name: 'Cài đặt' }).click()
  const json = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Xuất bản lưu' }).click()
  const save = readFileSync(await (await json).path())
  expect(JSON.parse(save.toString()).invites).toEqual(['tiec-tra-dau'])
  await page.setInputFiles('input[type=file]', { name: 'x.json', mimeType: 'application/json', buffer: Buffer.from('{"a":1}') })
  await expect(page.getByText('không phải bản lưu')).toBeVisible()
  await page.setInputFiles('input[type=file]', { name: 'x.json', mimeType: 'application/json', buffer: save })
  await page.getByRole('button', { name: 'Thay bằng bản lưu' }).click()
  await expect(page.getByText('Đã nhập bản lưu.')).toBeVisible()
})

test('chụp các màn hình', async ({ page }, info) => {
  const shot = (n: string) => page.screenshot({ path: `test-results/shots/${info.project.name}-${n}.png` })
  await page.goto('/#/'); await page.waitForTimeout(400); await shot('home')
  await page.goto('/#/man/1'); await page.waitForTimeout(400); await shot('man1')
  await page.goto('/#/man/20'); await page.waitForTimeout(400); await shot('man20')
  await page.goto('/#/tu-do'); await page.waitForTimeout(400); await shot('tudo')
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
})
