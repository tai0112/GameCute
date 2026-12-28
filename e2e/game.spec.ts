import { expect, test, type Page } from '@playwright/test'
import { readFileSync } from 'node:fs'
import { LEVELS } from '../src/data/levels'
import { pieces } from '../src/engine/rules'
import { at, canvas, carry, face, grid, look, inWorld, middle, saved, settle, spot, watch, page as turnTo } from './tools'

const errors: string[] = []
test.beforeEach(({ page }) => {
  errors.length = 0
  watch(page, errors)
})
test.afterEach(() => expect(errors).toEqual([]))

type Draft = { drafts: Record<string, Record<string, string>>; layouts: { items: { model: string; tier: number; u: number; r?: number }[]; stickers: { back?: boolean }[] }[] }
const good = (page: Page, model: string) => page.locator(`.goods3 [data-model="${model}"]`)
const count = (page: Page, t: string) => expect(page.locator('.tally')).toHaveText(t)
const say = (page: Page) => page.locator('.sayline b')
const check = (page: Page) => page.getByRole('button', { name: 'Kiểm tra' }).click()
const shelf = (page: Page) => page.locator('.flat [data-i]').evaluateAll((l) => l.map((x) => x.getAttribute('title')))
/** Mở màn và chờ tủ đứng yên. */
async function open(page: Page, id: number) { await page.goto(`/#/man/${id}`); await canvas(page).waitFor(); await expect.poll(() => inWorld<boolean>(page, 'w.ready() && !!w.locate(0)')).toBe(true); await settle(page) }
async function tapSolve(page: Page, id: number) {
  await page.goto('/#/man'); await page.goto(`/#/man/${id}`); await expect(page.locator('.goods3 button').first()).toBeVisible()
  await grid(page)
  let i = 0
  for (const row of LEVELS[id - 1].solution) for (const model of row) { await (await turnTo(page, model)).click(); await page.locator(`.flat [data-i="${i++}"]`).click() }
  await check(page)
  await expect(page.getByRole('heading', { name: 'Xếp xong rồi!' })).toBeVisible()
}

/** Mã của một mẫu trên kệ: thứ tự trong danh sách bản sao. */
const idOf = (level: number, model: string) => pieces(LEVELS[level - 1]).findIndex((p) => p.model === model)

test('kéo thả màn 01 trên tủ 3D, thả ngoài thì về giỏ, tải lại giữ màn dở', async ({ page }, info) => {
  const mobile = info.project.name === 'dien-thoai', son = idOf(1, 'son-tho')
  await open(page, 1)
  await carry(page, await middle(page, 'son-tho'), { x: 10, y: 20 }, mobile)
  await count(page, '0/6')
  await carry(page, await middle(page, 'son-tho'), await spot(page, 1), mobile)
  await count(page, '1/6'); await expect(good(page, 'son-tho')).toHaveCount(0)
  await page.waitForTimeout(500); await page.reload(); await canvas(page).waitFor(); await count(page, '1/6'); await settle(page)
  expect(await inWorld(page, `w.peek(${son})`)).toMatchObject({ cell: 1, move: 'still' })
  // Không bóng đáp án nào trên kệ, ảnh mẫu chỉ mở khi được hỏi.
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await carry(page, await spot(page, 1), await spot(page, 0), mobile)
  // Đặt từ giỏ lên ô có đồ: món cũ về giỏ.
  await carry(page, await middle(page, 'phan-tim'), await spot(page, 0), mobile)
  await expect(good(page, 'son-tho')).toBeVisible()
  await carry(page, await middle(page, 'son-tho'), await spot(page, 1), mobile)
  await carry(page, await middle(page, 'nuochoa-no'), await spot(page, 2), mobile)
  await check(page)
  await expect(say(page)).toContainText('Đúng 1 món, còn 5 món sai hoặc thiếu.')
  await carry(page, await spot(page, 0), await spot(page, 1), mobile)
  await expect.poll(() => inWorld(page, `w.peek(${son}).cell`)).toBe(0)
  await page.getByRole('button', { name: 'Hoàn tác' }).click()
  await expect.poll(() => inWorld(page, `w.peek(${son}).cell`)).toBe(1)
  await page.waitForTimeout(450)
  // Nhấc lại nhiều lần, lần nào thả cũng có chuyển động và không sinh bản sao.
  for (let k = 0; k < 10; k++) {
    await carry(page, await spot(page, k % 2 ? 0 : 1), await spot(page, k % 2 ? 1 : 0), mobile)
    expect(await inWorld(page, `w.peek(${son}).move`), `lần ${k + 1}`).toBe('drop')
    expect(await inWorld(page, 'w.stats().things')).toBe(3)
    await expect.poll(() => inWorld(page, `w.peek(${son}).move`)).toBe('still')
  }
  await carry(page, await spot(page, 0), await spot(page, 1), mobile)
  for (const [k, model] of LEVELS[0].solution[1].entries()) await carry(page, await middle(page, model), await spot(page, 3 + k), mobile)
  await check(page)
  await expect(page.getByRole('heading', { name: 'Xếp xong rồi!' })).toBeVisible()
  await expect(page.getByText('Nơ dâu đeo tóc')).toBeVisible()
})

test('màn 03 xếp sai chỉ báo số, gợi ý hai bước tự tắt, hoán vị nào cũng được, mang đồ mượn sang trang trí', async ({ page }) => {
  await open(page, 3); await grid(page)
  const wrong: [string, number][] = [['son-tho', 3], ['son-la', 0], ['son-tim', 1], ['nuochoa-no', 2], ['nuochoa-tim', 4], ['nuochoa-la', 5]], tile = (i: number) => page.locator(`.flat [data-i="${i}"]`)
  for (const [m, i] of wrong) { await (await turnTo(page, m)).click(); await tile(i).click() }
  await expect(say(page)).not.toContainText(/chưa hợp|cần đứng/)
  await check(page)
  await expect(say(page)).toContainText('Đúng 4 món, còn 2 món sai hoặc thiếu.')
  await page.getByRole('button', { name: 'Gợi ý' }).click()
  await expect(say(page)).toContainText('Mỗi ngăn cần')
  await expect(page.locator('.flat [data-hint]')).toHaveCount(0)
  await page.getByRole('button', { name: 'Gợi ý' }).click()
  await expect(page.locator('.flat [data-hint]')).toHaveCount(1)
  await expect(page.locator('.flat [data-hint]')).toHaveCount(0, { timeout: 2600 })
  await tile(3).click(); await tile(2).click()
  // Đổi giữa lưới và 3D không làm mất gì.
  const before = await shelf(page)
  await look(page, '3D'); await canvas(page).waitFor(); await count(page, '6/6'); await grid(page)
  expect(await shelf(page)).toEqual(before)
  await check(page)
  await page.getByRole('button', { name: 'Mang sang góc trang trí' }).click()
  await expect(page.locator('.sayline small')).toContainText('6 món')
})

for (const [from, to] of [[1, 5], [6, 10], [11, 15], [16, 20]]) test(`chơi hết màn ${from} tới ${to}, chơi lại không nhân đôi quà`, async ({ page }) => {
  for (let id = from; id <= to; id++) await tapSolve(page, id)
  await tapSolve(page, from)
  await expect(page.getByText('đã nhận quà')).toBeVisible()
  await page.goto('/#/album'); await expect(page.locator('.cards li')).toHaveCount(5)
  await page.goto('/#/man'); await expect(page.locator('.count')).toHaveText('5/20')
})

test('trang trí: đặt tự do, xoay món, dán mặt sau, hoàn tác, làm lại, tải lại vẫn nguyên', async ({ page }, info) => {
  const mobile = info.project.name === 'dien-thoai', small = page.locator('.sayline small'), now = async () => (await saved<Draft>(page)).layouts[0]
  await page.goto('/#/trang-tri'); await canvas(page).waitFor(); await page.waitForTimeout(700); await settle(page)
  await carry(page, await middle(page, 'son-tho'), await at(page, 'w.project([-1.2, 0.5, 0])'), mobile)
  await expect(small).toContainText('1 món')
  await (await turnTo(page, 'son-la')).click()
  const p = await at(page, 'w.project([1.2, 0.5, 0])'); await page.mouse.click(p.x, p.y)
  await expect(small).toContainText('2 món')
  await page.waitForTimeout(500)
  const q = await at(page, 'w.project([-1.2, 0.35, 0.1])'); await page.mouse.click(q.x, q.y)
  await page.getByLabel('Xoay món sang phải').click()
  await expect.poll(async () => (await now()).items.some((i) => Math.abs((i.r ?? 0) - Math.PI / 4) < 0.01)).toBe(true)
  await page.getByRole('button', { name: 'Hoàn tác' }).click()
  await expect.poll(async () => (await now()).items.some((i) => i.r)).toBe(false)
  await page.getByRole('button', { name: 'Hoàn tác' }).click(); await expect(small).toContainText('1 món')
  await page.getByRole('button', { name: 'Làm lại' }).click(); await expect(small).toContainText('2 món')
  // Hình dán gắn được lên lưng tủ khi nhìn từ phía sau.
  await page.getByRole('button', { name: 'Trang trí', exact: true }).click()
  await face(page, 180); await page.locator('.goods3 button').first().click()
  const back = await at(page, 'w.project([0.5, 2.2, -0.9])'); await carry(page, await middle(page, (await page.locator('.goods3 button').first().getAttribute('data-model'))!), back, mobile)
  await expect(small).toContainText('1 hình dán')
  expect((await now()).stickers[0].back).toBe(true)
  await page.waitForTimeout(500); await page.reload(); await expect(small).toContainText('2 món · 1 hình dán')
})

test('thư mời mượn đồ, nhận quà, trả đồ; xuất PNG và nhập bản lưu', async ({ page }, info) => {
  await page.goto('/#/thu-moi/tiec-tra-dau')
  const go = page.getByRole('button', { name: 'Mây sẵn sàng rồi!' })
  await expect(go).toBeDisabled()
  await page.locator('[data-wear="d-anhdao"]').click()
  await page.getByRole('button', { name: 'Cài đầu', exact: true }).click(); await page.locator('[data-wear="a-no"]').click()
  await expect(go).toBeDisabled(); await page.getByRole('button', { name: 'Giày', exact: true }).click(); await page.locator('[data-wear="s-bup"]').click()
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
