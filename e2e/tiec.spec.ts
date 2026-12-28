import { expect, test, type Page } from '@playwright/test'
import { grade, OLD, puzzle, type Board } from '../src/engine/studio'
import { canvas, inWorld, more, saved, spot, watch } from './tools'

const errors: string[] = []
test.beforeEach(({ page }) => { errors.length = 0; watch(page, errors) })
test.afterEach(() => expect(errors).toEqual([]))

/** Lời giải mẫu viết thành bàn: món gói sẵn giữ nguyên chỗ. */
function solved(level: number): Board {
  const g = puzzle(level), used = new Set(g.start.filter((x) => x !== null)), out = g.target.map((m, i) => { if (g.start[i] !== null) return g.start[i]; const k = g.bag.findIndex((x, j) => x === m && !used.has(j)); used.add(k); return k })
  expect(grade(level, out).ok).toBe(true)
  return out
}
async function load(page: Page, save: object, to = 'studio') {
  await page.goto('/#/album')
  await page.evaluate((s) => { localStorage.setItem('bbisummer-huong-dan', '1'); localStorage.setItem('bbisummer-princes-pending', s) }, JSON.stringify({ version: 4, done: [], ...save }))
  await page.goto('/#/' + to); await page.reload(); await canvas(page).waitFor()
}
const tally = (page: Page) => page.locator('.tally')
const say = (page: Page) => page.locator('.sayline')

test('ván dở của bản trước chơi tiếp bằng đề cũ; đổi sang đề mới thì sao vẫn giữ', async ({ page }) => {
  const old = puzzle(OLD + 6).target.map(() => null) as Board; old[2] = 5; old[4] = 1
  await load(page, { version: 3, studio: { level: 6, stars: [6], drafts: { 6: old }, sealed: [] } })
  await expect(tally(page)).toHaveText(`2/${old.length}`); await expect(say(page)).toContainText('đề cũ')
  await expect(page.getByRole('region', { name: 'Mẫu' })).toBeVisible()
  await more(page, 'Đổi sang đề mới')
  const g = puzzle(6), start = g.start.filter((x) => x !== null).length
  await expect(tally(page)).toHaveText(`${start}/${g.target.length}`); await expect(say(page)).toContainText(g.title)
  await page.waitForTimeout(500); const s = await saved<{ studio: { stars: number[]; drafts: Record<string, Board> } }>(page)
  expect(s.studio.stars).toEqual([6]); expect(s.studio.drafts[OLD + 6]).toBeUndefined()
})

test('món gói sẵn đã đứng trên tủ, đặt sai món bên cạnh không làm món gói sẵn bị tính sai', async ({ page }) => {
  await load(page, { studio: { level: 14 } })
  await expect(tally(page)).toHaveText('6/12'); expect(await inWorld(page, 'w.stats().things')).toBe(6)
  await page.getByRole('button', { name: 'Kiểm tra' }).click(); await expect(say(page)).toContainText('Đúng 6 món, còn 6 món')
  const g = puzzle(14), free = g.start.findIndex((x) => x === null), id = g.bag.findIndex((_, i) => !g.start.includes(i) && !grade(14, g.start.map((x, k) => (k === free ? i : x))).parts.length && grade(14, g.start.map((x, k) => (k === free ? i : x))).right === 6)
  await page.locator(`.goods3 [data-model="${g.bag[id]}"]`).or(page.getByLabel('Trang sau')).first().waitFor()
  while (!(await page.locator(`.goods3 [data-model="${g.bag[id]}"]`).count())) await page.getByLabel('Trang sau').click()
  await page.locator(`.goods3 [data-model="${g.bag[id]}"]`).click(); const q = await spot(page, free); await page.mouse.click(q.x, q.y)
  await expect(tally(page)).toHaveText('7/12'); await page.getByRole('button', { name: 'Kiểm tra' }).click(); await expect(say(page)).toContainText('Đúng 6 món, còn 6 món')
})

test('xong từng khoang thì báo khoang đó, tải lại vẫn nhớ', async ({ page }) => {
  const g = puzzle(91), all = solved(91), part = g.parts[0], half = all.map((x, i) => (i < part.n ? x : g.start[i]))
  await load(page, { studio: { level: 91, drafts: { 91: half } } })
  await page.getByRole('button', { name: 'Kiểm tra' }).click()
  await expect(say(page)).toContainText('Khoang Nơ xong rồi!'); await expect(page.getByRole('region', { name: 'Mẫu' })).toContainText('✓')
  await page.waitForTimeout(500); await page.reload(); await canvas(page).waitFor(); await expect(page.getByRole('region', { name: 'Mẫu' })).toContainText('✓')
})

test('hoàn thành màn thì phòng tiệc thêm một món, chụp được ảnh cùng Mây và Mochi, xem lại trong album', async ({ page }) => {
  test.setTimeout(60_000)
  await load(page, { studio: { level: 100, stars: [1, 2], drafts: { 100: solved(100) }, sealed: [] } })
  // Cửa tủ đang mở vẫn bấm được ngay.
  await page.getByRole('button', { name: 'Kiểm tra' }).click()
  await expect(say(page)).toContainText('Phòng tiệc của Mây có thêm một ngọn nến'); await expect(page.locator('.tally')).toHaveText(`${puzzle(100).target.length}/${puzzle(100).target.length}`)
  await page.getByRole('button', { name: 'Chụp ảnh' }).click(); await canvas(page).waitFor(); await page.waitForTimeout(500)
  await page.getByRole('button', { name: 'Chụp', exact: true }).click(); await page.getByRole('button', { name: 'Cất vào album' }).click()
  await page.getByRole('button', { name: 'Đóng' }).click(); await page.getByRole('button', { name: 'Quay lại màn' }).click(); await expect(page.getByRole('button', { name: 'Màn tiếp theo' })).toBeVisible()
  await page.goto('/#/'); await expect(page.locator('.logo')).toContainText('3/172'); await canvas(page).waitFor()
  await page.goto('/#/album'); await page.locator('.cards button').first().click(); await page.getByRole('button', { name: 'Xem lại trong 3D' }).click(); await canvas(page).waitFor()
})

test('màn có món dư: xong khi đủ mục tiêu, món dư ở lại giỏ', async ({ page }) => {
  const level = Array.from({ length: 110 }, (_, i) => i + 1).find((n) => puzzle(n).extra)!
  await load(page, { studio: { level, drafts: { [level]: solved(level) }, sealed: [] } })
  await page.getByRole('button', { name: 'Kiểm tra' }).click(); await expect(say(page)).toContainText('Tủ xinh quá')
})
