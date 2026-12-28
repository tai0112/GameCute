import { expect, test, type Page } from '@playwright/test'
import { grade, puzzle, type Board } from '../src/engine/studio'
import { canvas, carry, fingers, inPlane, inWorld, look, middle, more, saved, watch, type Point } from './tools'

/** 120 màn nâng cao 111–230. */
const errors: string[] = []
test.beforeEach(({ page }) => { errors.length = 0; watch(page, errors) })
test.afterEach(() => expect(errors).toEqual([]))
function solved(level: number): Board {
  const g = puzzle(level), used = new Set(g.start.filter((x) => x !== null)), out = g.target.map((m, i) => { if (g.start[i] !== null) return g.start[i]; const k = g.bag.findIndex((x, j) => x === m && !used.has(j)); used.add(k); return k })
  expect(grade(level, out).ok).toBe(true)
  return out
}
const run = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, k) => from + k)
async function load(page: Page, studio: object, want: '2d' | '3d' = '2d', rest: object = {}) {
  await page.goto('/icon.svg')
  await page.evaluate(([s, want]) => { localStorage.setItem('bbisummer-huong-dan', '1'); localStorage.setItem('bbisummer-hinh', JSON.stringify({ want, grid: false })); localStorage.setItem('bbisummer-princes-pending', s) }, [JSON.stringify({ version: 4, done: [], ...rest, studio }), want])
  await page.goto('/#/studio'); await (want === '2d' ? page.locator('svg.plane') : canvas(page)).waitFor()
}
const tally = (p: Page) => p.locator('.tally'), pick = (p: Page) => p.locator('.studio > header select').first(), check = (p: Page) => p.getByRole('button', { name: 'Kiểm tra' }).click()
const say = (p: Page) => p.locator('.sayline')
/** Khoang đang xem, theo nút tên khoang. */
const bay = (p: Page) => p.locator('.bays button[aria-pressed=true] b')

for (const [from, to, name] of [[110, 111, 'Tiệm Nơ Đôi'], [220, 221, 'Dạ Hội XXL'], [100, 101, 'Tủ lớn']] as const) test(`xong màn ${from} thì sang màn ${to}`, async ({ page }) => {
  await load(page, { level: from, drafts: { [from]: solved(from) }, sealed: [] })
  await check(page); await page.getByRole('button', { name: 'Màn tiếp theo' }).click()
  await expect(pick(page)).toHaveValue(String(to)); await expect(say(page)).toContainText(name)
  await expect(tally(page)).toHaveText(`${puzzle(to).start.filter((x) => x !== null).length}/${puzzle(to).target.length}`)
})

test('đặt món cuối của màn 230: chốt từng chặng, trao kỷ vật chương một lần, chơi lại không trao nữa', async ({ page }, info) => {
  test.setTimeout(60_000)
  const g = puzzle(230), all = solved(230), last = g.target.length - 1, almost = all.map((x, i) => (i === last ? null : x))
  await load(page, { level: 230, stars: run(221, 229), drafts: { 230: almost }, sealed: [] })
  await expect(tally(page)).toHaveText('143/144')
  await check(page); await expect(page.locator('.bays button').first()).toContainText('✓')
  await page.getByRole('button', { name: 'Tới khoang chưa xong: Mây' }).click(); await expect(bay(page)).toContainText('Mây'); await page.waitForTimeout(900)
  const from = await middle(page, g.bag[all[last]!]), q = await inPlane<Point>(page, `w.locate(${last})`), r = (await page.locator('svg.plane').boundingBox())!
  await carry(page, from, { x: q.x + r.x, y: q.y + r.y }, info.project.name === 'dien-thoai')
  await expect(tally(page)).toHaveText('144/144'); await check(page)
  await expect(say(page)).toContainText('vương miện'); await expect(page.getByRole('button', { name: 'Về màn 1' })).toBeVisible()
  await page.goto('/#/'); await expect(page.locator('.logo')).toContainText('1/172')
  // Chơi lại rồi hoàn thành lần nữa: sao và kỷ vật không đếm thêm.
  await page.goto('/#/studio'); await page.getByRole('button', { name: 'Chơi lại' }).click()
  await expect(tally(page)).toHaveText(`${g.start.filter((x) => x !== null).length}/144`)
  await page.waitForTimeout(400); const s = (await saved<{ studio: { stars: number[] } }>(page)).studio.stars
  expect(s.filter((n) => n === 230)).toEqual([230])
})

test('đang chơi dở: đổi khoang, đổi 2D và 3D, mở Luật rồi tải lại, mọi thứ còn nguyên', async ({ page }) => {
  test.setTimeout(60_000)
  const all = solved(220), g = puzzle(220), half = all.map((x, i) => (i % 3 === 0 || g.start[i] !== null ? x : null)), n = `${half.filter((x) => x !== null).length}/96`
  await load(page, { level: 220, drafts: { 220: half }, sealed: [] })
  await page.locator('.bays button').nth(2).click(); await expect(bay(page)).toContainText('Thỏ')
  for (const v of ['3D', '2D'] as const) { await look(page, v); await expect(tally(page)).toHaveText(n); await expect(bay(page)).toContainText('Thỏ') }
  // Luật mở đúng khoang đang xem.
  const rules = page.getByRole('dialog')
  await page.locator('.pinned .rulesButton').click()
  await expect(rules.locator('details[open] summary')).toHaveCount(1); await expect(rules.locator('details[open] summary')).toContainText(g.parts[2].name!)
  await expect(rules).toContainText('Khi nào thắng'); await expect(rules).toContainText(`Đặt đủ ${96 - g.start.filter((x) => x !== null).length} món`)
  await rules.getByRole('button', { name: 'Tới khoang Dâu' }).click(); await expect(rules).toHaveCount(0); await expect(bay(page)).toContainText('Dâu')
  await page.locator('.pinned .rulesButton').click(); await expect(rules.locator('details[open] summary')).toContainText(g.parts[3].name!)
  await page.keyboard.press('Escape'); await page.waitForTimeout(400); await page.reload(); await expect(tally(page)).toHaveText(n)
  expect((await saved<{ studio: { drafts: Record<string, Board> } }>(page)).studio.drafts[220]).toEqual(half)
})

test('ghi chú đang mở không bị đóng khi đổi 2D và 3D', async ({ page }) => {
  await load(page, { level: 126 })
  const face = page.locator('.pinned .face').first(); await face.click(); await expect(page.locator('.peek')).toBeVisible(); const text = await page.locator('.peek').textContent()
  await look(page, '3D'); await expect(page.locator('.peek')).toHaveText(text!); await look(page, '2D'); await expect(page.locator('.peek')).toHaveText(text!)
})

test('chọn chương: vào thẳng màn chưa mở, đọc mục tiêu trước khi chơi, không tràn ngang', async ({ page }) => {
  await load(page, { level: 1 })
  await more(page, 'Chọn chương'); const d = page.getByRole('dialog'); await expect(d.locator('.chapters button')).toHaveCount(23)
  await d.getByRole('button', { name: /Kho Pha Lê/ }).click(); await expect(d.locator('.chapterLevels li')).toHaveCount(10); await expect(d).toContainText('Chuyên gia')
  await expect(d).toContainText(puzzle(191).guide!.goal)
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0)
  for (const b of await d.locator('.chapterLevels button').all()) { const r = (await b.boundingBox())!; expect(Math.min(r.width, r.height)).toBeGreaterThanOrEqual(44) }
  await d.getByRole('button', { name: 'Chơi' }).nth(3).click(); await expect(pick(page)).toHaveValue('194')
})

test('bản lưu cũ giữ màn, sao, quà; màn mới chưa có quà', async ({ page }) => {
  await load(page, { level: 57, stars: run(1, 110), drafts: { 57: puzzle(57).start } }, '2d', { done: run(1, 20), fairs: run(1, 30) })
  await expect(pick(page)).toHaveValue('57'); await page.goto('/#/'); await expect(page.locator('.logo')).toContainText('160/172')
})

test('mọi màn mới mở được: mẫu không tràn khung, không lỗi trang', async ({ page }) => {
  test.setTimeout(240_000)
  const wide: string[] = []; await load(page, { level: 111 })
  for (const n of run(111, 230)) {
    await pick(page).selectOption(String(n)); await expect(say(page)).toContainText(puzzle(n).title)
    for (let k = 0; k < puzzle(n).lines.length; k++) {
      if (puzzle(n).lines.length > 1) await page.locator('.bays button').nth(k).click()
      const bad = await page.locator('.pinned').evaluate((el) => [...el.querySelectorAll<HTMLElement>('.cond, .cond b, .pic')].filter((x) => { const r = x.getBoundingClientRect(), f = x.closest('.face')!.getBoundingClientRect(); return r.right > f.right + 2 || r.left < f.left - 2 }).map((x) => x.textContent))
      if (bad.length) wide.push(`${n}.${k + 1}: ${bad.join('|')}`)
    }
  }
  expect(wide).toEqual([])
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0)
})

test('máy thấp: vuốt dọc ở 2D thì ở lại tầng dưới, bấm Tầng thì 2D và 3D đều đưa tới tầng đó', async ({ page }, info) => {
  test.skip(info.project.name !== 'dien-thoai')
  await load(page, { level: 220 }); await page.locator('.bays button').nth(1).click(); await page.waitForTimeout(600)
  const last = 47, seen = async (v: '2d' | '3d') => { const q = await (v === '2d' ? inPlane<Point>(page, `w.locate(${last})`) : inWorld<Point>(page, `w.locate(${last})`)), r = (await page.locator(v === '2d' ? 'svg.plane' : '.scene3 canvas').boundingBox())!; return q.y > 0 && q.y < r.height }
  expect(await seen('2d')).toBe(false)
  const a = (await page.locator('.studioStage').boundingBox())!, f = await fingers(page), x = a.x + 90
  await f.down({ x, y: a.y + a.height - 30 }); for (let i = 1; i <= 10; i++) await f.move({ x, y: a.y + a.height - 30 - i * 18 }); await f.up(); await page.waitForTimeout(900)
  expect(await seen('2d')).toBe(true); await expect(bay(page)).toContainText('Tim')
  for (const v of ['2d', '3d'] as const) {
    if (v === '3d') await look(page, '3D')
    const next = page.getByRole('button', { name: /^Đang xem tầng/ }); await next.click(); while (!/Đang xem tầng 1 /.test((await next.getAttribute('aria-label'))!)) await next.click()
    await page.waitForTimeout(900)
    if (v === '2d') expect(await seen(v)).toBe(false)
    for (let k = 0; k < 3; k++) await next.click(); await expect.poll(() => seen(v)).toBe(true)
  }
})
