import { expect, test, type Page } from '@playwright/test'
import { puzzle } from '../src/engine/studio'
import { canvas, fingers, inWorld, more, page as turnTo, settle, spot, watch, type Point } from './tools'

const errors: string[] = []
test.beforeEach(async ({ page }) => { errors.length = 0; watch(page, errors); await page.addInitScript(() => localStorage.setItem('bbisummer-huong-dan', '1')) })
test.afterEach(() => expect(errors).toEqual([]))

const LIFT = 46
const tally = async (p: Page) => Number((await p.locator('.tally').textContent())!.split('/')[0])
const cellOf = (p: Page, id: number) => inWorld<number | null>(p, `w.peek(${id})?.cell ?? null`)
async function studio(p: Page, level: number) { await p.goto('/#/studio'); if (level) await p.getByLabel('Chọn màn').selectOption(String(level)); else await more(p, 'Tự do'); await canvas(p).waitFor(); await p.waitForTimeout(700); await settle(p) }
type Way = 'thang' | 'cheo' | 'nhanh' | 'cham' | 'giu'
/** Một lượt kéo bằng ngón tay thật của trình duyệt, không chọn món trước. */
async function pull(p: Page, f: Awaited<ReturnType<typeof fingers>>, from: Point, to: Point, way: Way) {
  const end = { x: to.x, y: to.y + LIFT }, n = way === 'nhanh' ? 3 : way === 'cham' ? 26 : 10
  await f.down(from)
  if (way === 'giu') await p.waitForTimeout(600)
  for (let i = 1; i <= n; i++) {
    // Thẳng: lên hết rồi mới sang. Chéo: qua ngang các thẻ bên cạnh trước.
    const k = i / n, kx = way === 'thang' ? Math.max(0, k * 2 - 1) : way === 'cheo' ? Math.min(1, k * 1.6) : k, ky = way === 'thang' ? Math.min(1, k * 2) : way === 'cheo' ? k * k : k
    await f.move({ x: from.x + (end.x - from.x) * kx, y: from.y + (end.y - from.y) * ky })
    if (way === 'cham') await p.waitForTimeout(16)
  }
  await f.up()
}
const WAYS: Way[] = ['thang', 'cheo', 'nhanh', 'cham', 'giu']

for (const [name, level, open] of [['giỏ thường, 12 món', 5, false], ['giỏ mở, 12 món', 5, true], ['giỏ thường, 144 món', 106, false], ['giỏ mở, 144 món', 106, true], ['tự do, giỏ mở', 0, true]] as const)
  test(`kéo thẳng món chưa chọn bằng một ngón: ${name}`, async ({ page }, info) => {
    test.skip(info.project.name !== 'dien-thoai'); test.setTimeout(90_000)
    await studio(page, level)
    if (open) { await page.getByLabel('Mở rộng giỏ').click(); await page.waitForTimeout(350); await settle(page) }
    await page.evaluate(() => { const w = window as unknown as { huy: number }; w.huy = 0; addEventListener('pointercancel', () => w.huy++, true) })
    const f = await fingers(page), n = level ? Math.min(24, puzzle(level).target.length) : 24, missed: string[] = []
    for (let k = 0; k < 20; k++) {
      const cards = page.locator('.goods3 button'), card = cards.nth((k * 3) % (await cards.count())), b = (await card.boundingBox())!, cell = (k * 7 + 2) % n, before = await tally(page)
      const q = await spot(page, cell), box = (await canvas(page).boundingBox())!
      // Trên máy thấp tủ bốn tầng không lọt hết; chỉ thả vào ô đang thấy.
      const to = q.y > box.y + box.height - 12 ? await spot(page, cell % 12) : q, at = to === q ? cell : cell % 12
      await pull(page, f, { x: b.x + b.width / 2, y: b.y + b.height / 2 }, to, WAYS[k % 5])
      const ok = await expect.poll(() => tally(page), { timeout: 900 }).toBe(before + 1).then(() => true, () => false)
      const right = ok && (await inWorld<boolean>(page, `(() => { for (let i = 0; i < 9000; i++) { const t = w.peek(i); if (t && t.cell === ${at}) return true } return false })()`))
      if (!right) missed.push(`${k}:${WAYS[k % 5]}`)
      await expect(page.locator('.floatingItem')).toBeHidden(); await expect(page.locator('.goods3 [aria-pressed=true]')).toHaveCount(0); await expect(page.locator('.lookBar')).toHaveCount(0)
      if (ok) await page.getByRole('button', { name: 'Hoàn tác' }).click()
      await expect.poll(() => tally(page)).toBe(before); await page.waitForTimeout(230)
    }
    expect(missed).toEqual([])
    expect(await page.evaluate(() => (window as unknown as { huy: number }).huy)).toBe(0)
  })

test('đổi trang 20 lượt không nhấc nhầm món; lấy một món thì các món khác đứng yên', async ({ page }, info) => {
  test.skip(info.project.name !== 'dien-thoai')
  await studio(page, 106)
  const f = await fingers(page), strip = (await page.locator('.strip').boundingBox())!, y = strip.y + strip.height / 2, at = () => page.locator('.strip').textContent()
  for (let k = 0; k < 20; k++) {
    const way = k < 10 ? -1 : 1, x = strip.x + strip.width / 2 - way * 26, old = await at()
    if (k % 2) { await f.down({ x, y }); for (let i = 1; i <= 5; i++) await f.move({ x: x + way * i * 11, y }); await f.up() } else await page.getByLabel(way < 0 ? 'Trang sau' : 'Trang trước').tap()
    if (k < 9 || k > 10) await expect.poll(at, { message: `lượt ${k}` }).not.toBe(old)
    expect(await tally(page)).toBe(0); expect(await inWorld(page, 'w.stats().things')).toBe(0)
  }
  // Vuốt dọc trên dải để mở và thu giỏ.
  const cards = () => page.locator('.goods3 > *').evaluateAll((l) => l.map((x) => x.getAttribute('data-model'))), x = strip.x + strip.width / 2, few = (await cards()).length
  await f.down({ x, y }); for (let i = 1; i <= 5; i++) await f.move({ x, y: y - i * 12 }); await f.up()
  await expect(page.getByLabel('Thu giỏ về cỡ thường')).toBeVisible(); await expect.poll(async () => (await cards()).length).toBe(few * 2)
  await page.getByLabel('Thu giỏ về cỡ thường').tap(); await page.waitForTimeout(300); await settle(page)
  // Lấy hết ba bản của món giữa trang: chỗ đó trống, món khác và số trang không đổi.
  const first = await cards(), many = first.find((m) => m && puzzle(106).bag.filter((x) => x === m).length === 3)!, mid = many, page0 = await at()
  for (let k = 0; k < 3; k++) { const b = (await page.locator(`.goods3 [data-model="${mid}"]`).boundingBox())!; await pull(page, f, { x: b.x + b.width / 2, y: b.y + b.height / 2 }, await spot(page, k), 'thang'); await expect.poll(() => tally(page)).toBe(k + 1) }
  expect(await cards()).toEqual(first.map((m) => (m === mid ? null : m))); expect(await at()).toBe(page0)
})

test('hủy giữa chừng, thả trượt và giữ yên đều không mất hay nhân đôi món', async ({ page }, info) => {
  test.skip(info.project.name !== 'dien-thoai')
  await studio(page, 1)
  const f = await fingers(page), card = async (i = 0) => { const b = (await page.locator('.goods3 button').nth(i).boundingBox())!; return { x: b.x + b.width / 2, y: b.y + b.height / 2 } }
  const things = () => inWorld<number>(page, 'w.stats().things'), a = await card(1), mid = await spot(page, 2), up = async () => { await f.down(a); for (let i = 1; i <= 6; i++) await f.move({ x: a.x + ((mid.x - a.x) * i) / 6, y: a.y + ((mid.y + LIFT - a.y) * i) / 6 }) }
  await up(); await f.cancel(); await expect.poll(things).toBe(0)
  await up(); await page.evaluate(() => dispatchEvent(new Event('blur'))); await f.up(); await expect.poll(things).toBe(0)
  await up(); await page.evaluate(() => dispatchEvent(new Event('resize'))); await f.up(); await expect.poll(things).toBe(0)
  expect(await tally(page)).toBe(0)
  // Đặt xong rồi thả trượt ra sàn: món về đúng ô cũ và có lời nhắn ngắn.
  await up(); await f.up(); await expect.poll(() => tally(page)).toBe(1); await page.waitForTimeout(400)
  const at = await spot(page, 2), box = (await canvas(page).boundingBox())!
  await f.down(at); for (let i = 1; i <= 6; i++) await f.move({ x: at.x, y: at.y + ((box.y + box.height - 4 - at.y) * i) / 6 }); await f.up()
  await expect(page.locator('.dropNote')).toContainText('Thả món lên một chỗ'); expect(await tally(page)).toBe(1); await expect.poll(things).toBe(1)
  // Giữ yên không mở chế độ soi; nhả ra là chọn món, rồi chạm ô để đặt.
  await page.waitForTimeout(300); const b = await card(2); await f.down(b); await page.waitForTimeout(900); await f.up()
  await expect(page.locator('.lookBar')).toHaveCount(0); await expect(page.locator('.goods3 [aria-pressed=true]')).toHaveCount(1)
  await page.getByLabel('Soi món đang chọn').tap(); await expect(page.locator('.lookBar')).toBeVisible(); await page.getByRole('button', { name: 'Đặt lại' }).tap(); await expect(page.locator('.lookBar')).toHaveCount(0)
  expect(await tally(page)).toBe(1)
})

test('mẫu ghim: xếp liền 6 món không mở hộp thoại, theo tầng vừa chạm, ghim được tầng, nhớ cách bày', async ({ page }, info) => {
  const phone = info.project.name === 'dien-thoai', mau = page.getByRole('region', { name: 'Mẫu' })
  await studio(page, 106)
  const g = puzzle(106), used = new Set<number>()
  await page.evaluate(() => { const w = window as unknown as { mo: number }; w.mo = 0; new MutationObserver((l) => { for (const m of l) for (const n of m.addedNodes) if (n instanceof HTMLElement && (n.matches('dialog') || n.querySelector('dialog'))) w.mo++ }).observe(document.body, { childList: true, subtree: true }) })
  for (let i = 6; i < 12; i++) {
    const id = g.bag.findIndex((m, k) => !used.has(k) && g.fits(i, m)); used.add(id)
    await (await turnTo(page, g.bag[id])).click(); const q = await spot(page, i); await page.mouse.click(q.x, q.y); await expect.poll(() => tally(page)).toBe(i - 5)
  }
  expect(await page.evaluate(() => (window as unknown as { mo: number }).mo)).toBe(0)
  if (phone) {
    await expect(mau.locator('.cap')).toContainText('Tầng 2')
    await expect(mau.locator('.face')).toHaveCount(6)
    // Ghim tầng 3 rồi đặt ở tầng 1: mẫu vẫn đứng ở tầng 3.
    await mau.locator('.num').click(); await expect(mau.locator('.cap')).toContainText('Tầng 3')
    await page.locator('.goods3 button').first().click(); const q = await spot(page, 0); await page.mouse.click(q.x, q.y); await expect.poll(() => tally(page)).toBe(7)
    await expect(mau.locator('.cap')).toContainText('Tầng 3')
    await mau.getByLabel('Xem trọn khoang mẫu').click(); await page.waitForTimeout(300)
  }
  await expect(mau.locator('.face')).toHaveCount(24); await expect(mau).toContainText(/đã đặt [67]\/24/)
  // Chọn món không đổi gì trên bảng mẫu.
  const before = await mau.innerHTML(); await page.locator('.goods3 button').nth(1).click(); expect(await mau.innerHTML()).toBe(before)
  await page.locator('.bays button').nth(3).click(); await expect(mau).toContainText(puzzle(106).parts[3].rule)
  // Toàn cảnh: sáu khoang nhỏ, chạm khoang nào thì tủ và mẫu cùng sang đó.
  await page.getByLabel('Khung nhìn').click(); await page.getByRole('button', { name: 'Toàn cảnh' }).click(); await page.getByLabel('Khung nhìn').click()
  await expect(mau.locator('.minis button')).toHaveCount(6); await mau.getByLabel(/Mẫu khoang Thỏ/).click()
  await expect(mau).toContainText(puzzle(106).parts[2].rule); await expect(page.locator('.bays button').nth(2)).toHaveAttribute('aria-pressed', 'true')
  await mau.getByLabel('Thu gọn mẫu').click(); await page.reload(); await canvas(page).waitFor()
  await expect(page.locator('.pinned[data-shut]')).toBeVisible(); await mau.getByRole('button', { name: /^Mẫu/ }).click(); await expect(mau.locator('.face').first()).toBeVisible()
})

test('màn ảnh bóng: phóng to vẫn chỉ là bóng, không có tên món ở đâu trong mẫu', async ({ page }) => {
  await page.goto('/#/man/8'); await canvas(page).waitFor(); await page.waitForTimeout(600)
  const mau = page.getByRole('region', { name: 'Mẫu' })
  await mau.locator('.face').first().click(); await expect(mau.locator('.peek')).toContainText('Đoán theo bóng')
  expect(await mau.locator('.peek img').evaluate((i) => getComputedStyle(i).filter)).toContain('brightness(0)')
  expect(await mau.innerHTML()).not.toMatch(/Sơn móng|Mascara|Kẻ mắt|Phấn|Nước hoa|Dưỡng|mong-|mascara-/)
})
