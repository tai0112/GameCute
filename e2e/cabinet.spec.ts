import { expect, test, type Page } from '@playwright/test'
import { COSMETIC } from '../src/data/cosmetics'
import { inWorld, more, page as turnTo } from './tools'
import { grade, hintCell, modelOf, puzzle } from '../src/engine/studio'

const errors: string[] = []
test.beforeEach(async ({ page }) => {
  errors.length = 0
  page.on('pageerror', (e) => errors.push(String(e)))
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()) })
  await page.addInitScript(() => localStorage.setItem('bbisummer-huong-dan', '1'))
})
test.afterEach(() => expect(errors).toEqual([]))

interface Hook { locate: (i: number) => { x: number; y: number }; peek: (id: number) => { cell: number; move: string; x: number; y: number; z: number; s: number } | undefined; stats: () => { things: number; moving: number } }
const canvas = (p: Page) => p.locator('canvas')
const spot = (p: Page, i: number) => canvas(p).evaluate((c, i) => { const q = (c as unknown as Hook).locate(i), r = c.getBoundingClientRect(); return { x: q.x + r.x, y: q.y + r.y } }, i)
const peek = (p: Page, id: number) => canvas(p).evaluate((c, id) => (c as unknown as Hook).peek(id), id)
const things = (p: Page) => canvas(p).evaluate((c) => (c as unknown as Hook).stats().things)
const good = (p: Page, model: string) => p.locator(`.goods3 [data-model="${model}"]`)
const say = (p: Page) => p.locator('.sayline b')
const count = (p: Page, t: string) => expect(p.locator('.tally')).toHaveText(t)
const board = (p: Page, level: number) => p.evaluate(async (level) => {
  const old = localStorage.getItem('bbisummer-princes-pending')
  if (old) return JSON.parse(old).studio.drafts[level]
  const db = await new Promise<IDBDatabase>((ok) => { const r = indexedDB.open('bbisummer-princes'); r.onsuccess = () => ok(r.result) })
  return new Promise((ok) => { const r = db.transaction('save').objectStore('save').get('main'); r.onsuccess = () => { db.close(); ok(r.result.studio.drafts[level]) } })
}, level) as Promise<(number | null)[]>
async function open(p: Page, level: number) {
  await p.goto('/#/studio')
  await p.getByLabel('Chọn màn').selectOption(String(level))
  await canvas(p).waitFor()
  await p.waitForTimeout(600)
}
async function drag(p: Page, from: { x: number; y: number }, to: { x: number; y: number }, up = true) {
  await p.mouse.move(from.x, from.y); await p.mouse.down()
  await p.mouse.move(from.x + 2, from.y - 24, { steps: 3 }); await p.mouse.move(to.x, to.y, { steps: 8 })
  if (up) await p.mouse.up()
}
const middle = async (p: Page, model: string) => { const b = (await (await turnTo(p, model)).boundingBox())!; return { x: b.x + b.width / 2, y: b.y + b.height / 2 } }

for (const level of [1, 5, 14, 100, 101, 106]) test(`màn ${level}: không lộ đáp án, đặt sai được, tải lại giữ nguyên, Kiểm tra chỉ báo số`, async ({ page }) => {
  await open(page, level)
  const g = puzzle(level), n = g.target.length
  await expect(page.locator('.goods3 [aria-pressed=true]')).toHaveCount(0)
  const id = g.bag.findIndex((_, i) => !g.start.includes(i)), model = modelOf(level, id), start = g.start.filter((x) => x !== null).length, wrong = g.target.findIndex((_, i) => i < 24 && g.start[i] === null && grade(level, g.start.map((x, k) => (k === i ? id : x))).right === start), shot = () => canvas(page).evaluate((c) => (c as unknown as Hook).stats().things)
  await (await turnTo(page, model)).click()
  // Chọn món không làm hiện vị trí, tên khoang hay dấu sao nào.
  await expect(say(page)).toContainText(COSMETIC.get(model)!.name)
  await expect(say(page)).not.toContainText(/tầng \d|vị trí|ô \d/i)
  await expect(page.getByText('✦')).toHaveCount(0)
  expect(await shot()).toBe(start)
  const at = await spot(page, wrong)
  await page.mouse.click(at.x, at.y)
  await count(page, `${start + 1}/${n}`)
  await expect(say(page)).not.toContainText(/cần|sai/i)
  await page.waitForTimeout(500)
  await page.reload(); await canvas(page).waitFor(); await page.waitForTimeout(500)
  await count(page, `${start + 1}/${n}`)
  expect((await board(page, level))[wrong]).not.toBeNull()
  // Tải lại thì món đứng yên, không diễn hoạt lại.
  expect((await peek(page, (await board(page, level))[wrong]!))!.move).toBe('still')
  await page.getByRole('button', { name: 'Kiểm tra' }).click()
  await expect(say(page)).toHaveText(`Đúng ${start} món, còn ${n - start} món sai hoặc thiếu.`)
  // Gợi ý: lần đầu mở bảng luật, lần hai chỉ một vị trí trong hai giây.
  await page.getByRole('button', { name: 'Gợi ý' }).click()
  await expect(page.getByRole('dialog')).toContainText(g.parts[0].note); await page.getByRole('dialog').getByRole('button', { name: 'Đóng', exact: true }).click()
  const other = modelOf(level, g.bag.findIndex((_, i) => i !== id && !g.start.includes(i)))
  await (await turnTo(page, other)).click()
  await page.getByRole('button', { name: 'Gợi ý' }).click()
  await expect(say(page)).toContainText('vị trí đang sáng')
  await expect(say(page)).not.toContainText('đang sáng', { timeout: 3000 })
  expect(hintCell(level, await board(page, level), other)).toBeDefined()
})

test('cùng một món: lên tủ, nhấc lại 10 lần, qua tầng, đổi chỗ, sang khoang, hoàn tác', async ({ page }, info) => {
  await open(page, 101)
  const id = 0, model = modelOf(101, id), all = puzzle(101).bag
  await drag(page, await middle(page, model), await spot(page, 8), false)
  await expect(page.locator('.floatingItem')).toBeHidden()
  expect((await peek(page, id))!.move).toBe('drag')
  await page.mouse.up()
  // Trượt tiếp từ điểm thả, không về giỏ rồi bay lại.
  expect(['drop', 'still']).toContain((await peek(page, id))!.move)
  await count(page, '1/96')
  await page.waitForTimeout(450)
  for (let k = 0; k < 10; k++) {
    const to = [14, 20, 3, 9, 16, 22, 2, 10, 13, 8][k]
    const before = (await peek(page, id))!, from = await spot(page, before.cell)
    await page.mouse.move(from.x, from.y); await page.mouse.down()
    await expect.poll(async () => (await peek(page, id))!.move).toMatch(/lift|hold/)
    await drag(page, from, await spot(page, to), false)
    const held = (await peek(page, id))!
    expect(held.move).toBe('drag'); expect(held.s).toBeGreaterThan(1.03); expect(await things(page)).toBe(1)
    await page.mouse.up()
    const moves = await canvas(page).evaluate(async (c, id) => { const out: string[] = []; for (let i = 0; i < 30; i++) { out.push((c as unknown as Hook).peek(id)!.move); await new Promise(requestAnimationFrame) } return [...new Set(out)] }, id)
    expect(moves, `lần ${k + 1}`).toContain('drop')
    await expect.poll(async () => (await peek(page, id))!.move).toBe('still')
    expect((await peek(page, id))!.cell).toBe(to)
  }
  // Chỉ chạm rồi chạm lại: vẫn nhấc rồi hạ, không đổi ô.
  const here = await spot(page, 8)
  await page.mouse.click(here.x, here.y); await expect.poll(async () => (await peek(page, id))!.move).toBe('hold')
  await page.waitForTimeout(350)
  await page.mouse.click(here.x, here.y); await expect.poll(async () => (await peek(page, id))!.move).toBe('still')
  // Đổi chỗ với món khác.
  const second = all.findIndex((m, i) => i > 0 && m !== model)
  await (await turnTo(page, all[second])).click()
  const free = await spot(page, 9); await page.mouse.click(free.x, free.y); await count(page, '2/96')
  const id2 = (await board(page, 101))[9]!
  await page.waitForTimeout(500)
  await drag(page, await spot(page, 8), await spot(page, 9))
  expect((await peek(page, id2))!.move).toBe('arc')
  await expect.poll(async () => [(await peek(page, id))!.cell, (await peek(page, id2))!.cell]).toEqual([9, 8])
  await page.waitForTimeout(450)
  // Giữ sát mép để sang khoang bên cạnh, thả ở đó.
  const box = (await canvas(page).boundingBox())!, bay = info.project.name === 'dien-thoai' ? 1 : 2
  await drag(page, await spot(page, 9), { x: box.x + box.width - 8, y: box.y + box.height * 0.4 }, false)
  await expect(page.locator('.bays button').nth(bay)).toHaveAttribute('aria-pressed', 'true')
  await page.waitForTimeout(200)
  const far = await spot(page, bay * 24 + 8)
  await page.mouse.move(far.x, far.y, { steps: 6 }); await page.mouse.up()
  await expect.poll(async () => (await board(page, 101))[bay * 24 + 8]).toBe(id)
  await page.getByLabel('Hoàn tác').click()
  await expect.poll(async () => (await board(page, 101))[9]).toBe(id)
  await page.getByLabel('Hoàn tác').click()
  await expect.poll(async () => (await board(page, 101))[8]).toBe(id)
  await page.waitForTimeout(500)
  expect(await things(page)).toBe(2)
  // Bấm Esc giữa lúc kéo thì trả về chỗ cũ.
  await page.locator('.bays button').first().click(); await page.waitForTimeout(500)
  await drag(page, await spot(page, 8), await spot(page, 20), false); await page.keyboard.press('Escape'); await page.mouse.up()
  await expect.poll(async () => (await peek(page, id))!).toMatchObject({ cell: 8, move: 'still' })
  // Kéo về giỏ để cất, đặt từ giỏ lên món khác thì món cũ về giỏ.
  await drag(page, await spot(page, 8), await middle(page, all[5])); await count(page, '1/96')
  await drag(page, await middle(page, all[5]), await spot(page, 9)); await count(page, '1/96')
  await page.waitForTimeout(500); expect(await things(page)).toBe(1)
})

test('hai bản sao cùng mẫu không lẫn vào nhau', async ({ page }) => {
  await open(page, 101)
  const bag = puzzle(101).bag, a = bag.findIndex((m, i) => bag.indexOf(m, i + 1) > 0), b = bag.indexOf(bag[a], a + 1), rest = bag.map((_, i) => i).filter((i) => bag[i] === bag[a])
  expect(b).toBeGreaterThan(a)
  for (const cell of [0, 1]) { await (await turnTo(page, bag[a])).click(); const q = await spot(page, cell); await page.mouse.click(q.x, q.y); await page.waitForTimeout(400)
    if (cell) continue
    // Nhấc bản trên tủ thì ảnh bản còn lại trong giỏ vẫn hiện.
    const h = await spot(page, 0); await page.mouse.move(h.x, h.y); await page.mouse.down(); await page.mouse.move(h.x + 30, h.y + 6, { steps: 4 })
    await expect(page.locator('footer[data-drop]')).toBeVisible()
    await expect(good(page, bag[a])).not.toHaveAttribute('data-gone')
    await page.mouse.move(h.x, h.y, { steps: 4 }); await page.mouse.up(); await page.waitForTimeout(400)
  }
  const [x, y] = await board(page, 101)
  expect(rest).toContain(x); expect(rest).toContain(y); expect(x).not.toBe(y)
  await drag(page, await spot(page, 0), await spot(page, 1))
  await expect.poll(async () => (await board(page, 101)).slice(0, 2)).toEqual([y, x])
  await expect.poll(async () => [(await peek(page, x!))!.cell, (await peek(page, y!))!.cell]).toEqual([1, 0])
  expect(await things(page)).toBe(2)
})

test('chạm đúng món ở bốn góc: vừa khung, phóng 2,5 lần, góc nghiêng, xoay máy, toàn màn hình', async ({ page }) => {
  await open(page, 101)
  const corners = async (name: string, list = [0, 5, 18, 23]) => {
    for (const i of list) {
      const q = await spot(page, i)
      const hit = await page.evaluate(({ x, y }) => document.elementFromPoint(x, y)?.tagName, q)
      expect(hit, `${name}: ô ${i} bị che ở ${JSON.stringify(q)}`).toBe('CANVAS')
      const before = await page.locator('.tally').textContent()
      await page.locator('.goods3 button').first().click()
      await page.mouse.click(q.x, q.y)
      await expect.poll(async () => (await board(page, 101))?.[i] ?? null, { message: `${name}: ô ${i}` }).not.toBeNull()
      await page.getByLabel('Hoàn tác').click()
      await expect(page.locator('.tally')).toHaveText(before!)
      await page.waitForTimeout(330)
    }
  }
  await corners('vừa khung')
  const tool = (name: string) => page.locator('.viewTools').getByRole('button', { name, exact: true }).click()
  await tool('Khung nhìn'); await tool('Xoay trái'); await tool('Khung nhìn'); await page.waitForTimeout(500)
  // Nghiêng 45° về bên trái thì thành tủ che cột trái, nên chỉ chạm các cột còn thấy.
  await corners('nghiêng', [2, 5, 20, 23])
  await tool('Khung nhìn'); await tool('Toàn màn hình tủ'); await tool('Khung nhìn'); await page.waitForTimeout(500)
  await expect(page.locator('.studio > header')).toBeHidden()
  await corners('toàn màn hình', [2, 5, 20, 23])
  const v = page.viewportSize()!
  await page.setViewportSize({ width: v.height, height: v.width }); await page.waitForTimeout(600)
  await tool('Khung nhìn'); await tool('Thu lại'); await tool('Vừa khung'); await page.locator('.viewTools').getByRole('button', { name: /Chính diện|Góc trước/ }).click(); await inWorld(page, 'w.front()'); await tool('Khung nhìn'); await page.waitForTimeout(500)
  await page.setViewportSize(v); await page.waitForTimeout(600)
  // Phóng tối đa rồi dời nền (chuột phải, hoặc hai ngón) tới từng góc.
  await tool('Khung nhìn'); for (let k = 0; k < 5; k++) await tool('Phóng to'); await tool('Khung nhìn'); await page.waitForTimeout(500)
  const box = (await canvas(page).boundingBox())!, mid = { x: box.x + box.width / 2, y: box.y + box.height / 2 }
  for (const [i, dx, dy] of [[0, 1, 1], [5, -1, 0], [23, 0, -1], [18, 1, 0]]) {
    for (let k = 0; k < 6; k++) {
      const q = await spot(page, i)
      if (q.x > box.x + 60 && q.x < box.x + box.width - 60 && q.y > box.y + 60 && q.y < box.y + box.height - 20) break
      await page.mouse.move(mid.x, mid.y); await page.mouse.down({ button: 'right' }); await page.mouse.move(mid.x + dx * 60 + Math.sign(mid.x - q.x) * 90, mid.y + dy * 60 + Math.sign(mid.y - q.y) * 90, { steps: 4 }); await page.mouse.up({ button: 'right' }); await page.waitForTimeout(150)
    }
    await corners('phóng 2,5', [i])
  }
})

test('cỡ tủ XXL thu nhỏ rồi mở lại không mất đồ, kể cả sau khi tải lại', async ({ page }) => {
  await page.goto('/#/studio')
  await more(page, 'Tự do')
  await page.getByLabel('Cỡ phòng').selectOption('5')
  await page.waitForTimeout(500)
  await page.getByRole('button', { name: /Khoang Mây/ }).click(); await page.waitForTimeout(600)
  await page.locator('.goods3 button').first().click()
  const q = await spot(page, 143); await page.mouse.click(q.x, q.y)
  await count(page, '1/144')
  await page.getByLabel('Cỡ phòng').selectOption('1'); await count(page, '0/24')
  await page.reload()
  await more(page, 'Tự do'); await count(page, '0/24')
  await page.getByLabel('Cỡ phòng').selectOption('5'); await count(page, '1/144')
})
