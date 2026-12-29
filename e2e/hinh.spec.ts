import { expect, test, type Page } from '@playwright/test'
import { grade, puzzle, type Board } from '../src/engine/studio'
import { canvas, carry, fingers, grid, inPlane, inWorld, look, middle, more, page as turnTo, saved, settle, watch, where, type Point } from './tools'

/** Hai chế độ hình ảnh 2D | 3D: cùng một ván, chỉ khác cách vẽ. */
const errors: string[] = []
test.beforeEach(async ({ page }) => { errors.length = 0; watch(page, errors); await page.addInitScript(() => localStorage.setItem('bbisummer-huong-dan', '1')) })
test.afterEach(() => expect(errors).toEqual([]))
/** Mở máy với lựa chọn có sẵn, chỉ ghi một lần để tải lại vẫn theo lựa chọn mới nhất. */
const prefer = (p: Page, want: '2d' | '3d') => p.addInitScript((want) => { if (!localStorage.getItem('bbisummer-hinh')) localStorage.setItem('bbisummer-hinh', JSON.stringify({ want, grid: false })) }, want)
const tally = (p: Page) => p.locator('.tally'), phone = (n: string) => n === 'dien-thoai'
const spot2 = async (p: Page, i: number): Promise<Point> => { const q = await inPlane<Point>(p, `w.locate(${i})`), r = (await p.locator('svg.plane').boundingBox())!; return { x: q.x + r.x, y: q.y + r.y } }
async function load(page: Page, save: object, to = 'studio') {
  // Ghi từ trang trống cùng địa chỉ để bản game đang mở không ghi đè lúc rời trang.
  await page.goto('/icon.svg')
  await page.evaluate((s) => localStorage.setItem('bbisummer-princes-pending', s), JSON.stringify({ version: 4, done: [], ...save }))
  await page.goto('/#/' + to); await page.locator('.layer[data-at=top]').first().waitFor()
}
function solved(level: number): Board {
  const g = puzzle(level), used = new Set(g.start.filter((x) => x !== null)), out = g.target.map((m, i) => { if (g.start[i] !== null) return g.start[i]; const k = g.bag.findIndex((x, j) => x === m && !used.has(j)); used.add(k); return k })
  expect(grade(level, out).ok).toBe(true)
  return out
}
/** Món nào đang ở ô nào, đọc từ cảnh đang hiện. */
const where3 = (p: Page, n: number) => inWorld<(number | null)[]>(p, `(() => { const o = []; for (let i = 0; i < ${n}; i++) o.push(w.peek(i)?.cell ?? null); return o })()`)
const where2 = (p: Page, n: number) => inPlane<(number | null)[]>(p, `(() => { const o = []; for (let i = 0; i < ${n}; i++) o.push(w.peek(i)?.cell ?? null); return o })()`)

test('mặc định 3D, đổi 2D tức thì, nhớ sau khi tải lại, không vào bản lưu và không thành bước hoàn tác', async ({ page }) => {
  await page.goto('/#/studio'); await canvas(page).waitFor()
  const sw = page.locator('.studio .view23 button')
  await expect(sw.nth(1)).toHaveAttribute('aria-pressed', 'true')
  for (let i = 0; i < 2; i++) { const b = (await sw.nth(i).boundingBox())!; expect(b.width).toBeGreaterThanOrEqual(44); expect(b.height).toBeGreaterThanOrEqual(44) }
  await look(page, '2D')
  await expect(page.getByRole('button', { name: 'Hoàn tác' })).toBeDisabled(); await expect(page).toHaveURL(/#\/studio$/)
  await page.reload(); await expect(page.locator('svg.plane')).toBeVisible(); await expect(canvas(page)).toHaveCount(0)
  await page.waitForTimeout(400); expect(JSON.stringify((await saved(page)) ?? null)).not.toContain('"want"')
  // Các màn khác theo cùng lựa chọn.
  for (const to of ['', 'tu-do', 'thu-moi', 'man', 'man/1', 'trang-tri', 'album']) { await page.goto('/#/' + to); await page.waitForTimeout(250); await expect(page.locator('canvas')).toHaveCount(0) }
  await page.goto('/#/'); await expect(page.locator('.room2 svg.room')).toBeVisible()
})

test('mở thẳng ở 2D thì không tải gói 3D; chuyển sang 3D mới tải', async ({ page }) => {
  await prefer(page, '2d'); const got: string[] = []; page.on('request', (r) => got.push(r.url()))
  await page.goto('/#/studio'); await expect(page.locator('svg.plane')).toBeVisible(); await page.waitForTimeout(500)
  expect(got.filter((u) => /deep-/.test(u))).toEqual([])
  await look(page, '3D'); expect(got.some((u) => /deep-/.test(u))).toBe(true)
})

test('đổi 20 lần trên tủ 144 món: không mất, không nhân đôi, góc máy giữ nguyên, bộ nhớ không phình', async ({ page }) => {
  test.setTimeout(90_000)
  const all = solved(106), n = puzzle(106).bag.length
  await load(page, { studio: { level: 106, drafts: { 106: all }, sealed: [] } }); await canvas(page).waitFor(); await page.waitForTimeout(700); await settle(page)
  const cells = Array.from({ length: n }, (_, id) => { const i = all.indexOf(id); return i < 0 ? null : i })
  await inWorld(page, 'w.aim({ yaw: 0.8, pitch: 0.35 }, true)'); await page.waitForTimeout(200); await settle(page)
  const cam = await where(page), cdp = await page.context().newCDPSession(page); await cdp.send('Performance.enable')
  const meter = async () => { await cdp.send('HeapProfiler.collectGarbage'); const m = Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map((x) => [x.name, x.value])), s = await inWorld<{ geometries: number; textures: number }>(page, 'w.stats()'); return { nghe: m.JSEventListeners, nut: m.Nodes, khoi: s.geometries, anh: s.textures } }
  const turn = async () => { await look(page, '2D'); expect(await where2(page, n)).toEqual(cells); expect(await page.locator('.thing2').count()).toBe(144); await look(page, '3D') }
  await turn(); await turn(); const first = await meter()
  for (let i = 0; i < 8; i++) await turn()
  const last = await meter()
  expect(await where3(page, n)).toEqual(cells); expect(await where(page)).toEqual(cam); await expect(page.locator('canvas')).toHaveCount(1); await expect(tally(page)).toHaveText('144/144')
  expect(last.khoi).toBeLessThanOrEqual(first.khoi); expect(last.anh).toBeLessThanOrEqual(first.anh)
  expect(last.nghe - first.nghe, JSON.stringify([first, last])).toBeLessThan(40); expect(last.nut - first.nut, JSON.stringify([first, last])).toBeLessThan(600)
})

test('bấm đổi liên tiếp thật nhanh: chỉ lựa chọn cuối cùng có hiệu lực', async ({ page }) => {
  await page.goto('/#/studio'); await canvas(page).waitFor()
  for (const last of [1, 2]) {
    await page.evaluate((last) => { const b = document.querySelectorAll<HTMLElement>('.view23 button'); for (let i = 0; i < 9; i++) b[i % 2].click(); b[last - 1].click() }, last)
    await page.waitForTimeout(900)
    await expect(page.locator('.layer')).toHaveCount(1); await expect(page.locator(`.layer[data-pic="${last + 1}d"][data-at=top]`)).toBeVisible()
  }
})

for (const [name, w, h, touch] of [['điện thoại dọc', 390, 664, true], ['điện thoại ngang', 750, 342, true], ['iPad chia đôi', 507, 1106, true], ['máy tính', 1280, 760, false]] as const)
  test(`kéo thẳng từ giỏ ở 2D và 3D: ${name}`, async ({ browser, baseURL }, info) => {
    test.skip(phone(info.project.name)); test.setTimeout(60_000)
    const c = await browser.newContext({ baseURL, viewport: { width: w, height: h }, hasTouch: touch, isMobile: touch }), page = await c.newPage(); watch(page, errors)
    await page.addInitScript(() => localStorage.setItem('bbisummer-huong-dan', '1')); await prefer(page, '2d')
    await page.goto('/#/studio'); await page.getByLabel('Chọn màn').selectOption('5'); await expect(page.locator('svg.plane')).toBeVisible(); await page.waitForTimeout(700)
    let n = 0
    for (const open of [false, true]) {
      if (open) { const b = page.getByLabel('Mở rộng giỏ'); if (!(await b.isVisible())) continue; await b.click(); await page.waitForTimeout(500) }
      for (const v of ['2D', '3D'] as const) {
        await look(page, v); await page.waitForTimeout(300); if (v === '3D') await settle(page)
        const at = n, card = (await page.locator('.goods3 button').first().boundingBox())!, q = v === '2D' ? await spot2(page, at) : await (async () => { const q = await inWorld<Point>(page, `w.locate(${at})`), r = (await canvas(page).boundingBox())!; return { x: q.x + r.x, y: q.y + r.y } })()
        await carry(page, { x: card.x + card.width / 2, y: card.y + card.height / 2 }, q, touch); n++
        await expect(tally(page), `${v} ${open ? 'giỏ mở' : 'giỏ thường'}`).toHaveText(`${n}/12`)
        await page.waitForTimeout(400); expect((v === '2D' ? await where2(page, 12) : await where3(page, 12)).filter((x) => x === at)).toHaveLength(1)
      }
    }
    await c.close()
  })

test('đổi chế độ giữa lúc kéo thì trả món về chỗ cũ; món đã chạm chọn và món đang soi không hỏng ván', async ({ page }, info) => {
  await prefer(page, '2d'); await page.goto('/#/studio'); await page.getByLabel('Chọn màn').selectOption('5'); await expect(page.locator('svg.plane')).toBeVisible(); await page.waitForTimeout(600)
  await page.locator('.goods3 button').first().click(); const q = await spot2(page, 3); await page.mouse.click(q.x, q.y); await expect(tally(page)).toHaveText('1/12'); await page.waitForTimeout(500)
  const id = (await where2(page, 12)).findIndex((c) => c === 3)
  for (const [k, from] of [['2D', '3D'], ['3D', '2D']].entries()) {
    const [now, next] = from, a = now === '2D' ? await spot2(page, 3) : await (async () => { await settle(page); const q = await inWorld<Point>(page, 'w.locate(3)'), r = (await canvas(page).boundingBox())!; return { x: q.x + r.x, y: q.y + r.y } })()
    const f = phone(info.project.name) ? await fingers(page) : null
    if (f) { await f.down(a); for (let i = 1; i < 6; i++) await f.move({ x: a.x + i * 8, y: a.y + i * 14 }) } else { await page.mouse.move(a.x, a.y); await page.mouse.down(); await page.mouse.move(a.x + 40, a.y + 70, { steps: 6 }) }
    await page.evaluate((i) => document.querySelectorAll<HTMLElement>('.view23 button')[i].click(), next === '2D' ? 0 : 1)
    await expect(page.locator(`.layer[data-pic="${next.toLowerCase()}"][data-at=top]`)).toBeVisible({ timeout: 15_000 }); if (f) await f.up(); else await page.mouse.up()
    await page.waitForTimeout(500); await expect(tally(page), `lượt ${k}`).toHaveText('1/12'); await expect(page.locator('.floatingItem')).toBeHidden()
    const cells = next === '2D' ? await where2(page, 12) : await where3(page, 12); expect(cells[id]).toBe(3)
    await expect(page.locator('.goods3 [aria-pressed=true]')).toHaveCount(0)
  }
  // Món đã chạm chọn vẫn còn trên tay ở chế độ kia và đặt được ngay.
  await page.locator('.goods3 button').first().click(); await look(page, '3D'); await expect(page.locator('.goods3 [aria-pressed=true]')).toHaveCount(1); await look(page, '2D')
  const r = await spot2(page, 1); await page.mouse.click(r.x, r.y); await expect(tally(page)).toHaveText('2/12')
  await page.getByRole('button', { name: 'Hoàn tác' }).click(); await expect(tally(page)).toHaveText('1/12'); await page.getByRole('button', { name: 'Hoàn tác' }).click(); await expect(tally(page)).toHaveText('0/12')
})

test('đổi chế độ lúc đang soi món: bảng soi đóng gọn, ván giữ nguyên, soi lại được ở chế độ kia', async ({ page }) => {
  await prefer(page, '2d'); await page.goto('/#/studio'); await expect(page.locator('svg.plane')).toBeVisible(); await page.waitForTimeout(500)
  await page.locator('.goods3 button').first().click(); const q = await spot2(page, 2); await page.mouse.click(q.x, q.y); await expect(tally(page)).toHaveText('1/8'); await page.waitForTimeout(500)
  for (const v of ['3D', '2D', '3D'] as const) {
    await page.locator('.goods3 button').first().click(); await page.getByRole('button', { name: /Xem gần|Soi/ }).first().click(); await expect(page.locator('.lookBar')).toBeVisible(); await page.waitForTimeout(300)
    await page.evaluate((i) => document.querySelectorAll<HTMLElement>('.view23 button')[i].click(), v === '2D' ? 0 : 1); await expect(page.locator(`.layer[data-pic="${v.toLowerCase()}"][data-at=top]`)).toBeVisible({ timeout: 15_000 }); await page.waitForTimeout(400)
    await expect(page.locator('.lookBar')).toHaveCount(0); await expect(page.locator('.goods3')).toBeVisible(); await expect(tally(page)).toHaveText('1/8'); expect((v === '2D' ? await where2(page, 8) : await where3(page, 8)).filter((c) => c !== null)).toEqual([2])
  }
})

test('đang ở khoang khác tại 2D thì sang 3D vẫn ở khoang đó, góc xoay giữ nguyên; trang giỏ và mẫu ghim không đổi', async ({ page }) => {
  await page.goto('/#/studio'); await page.getByLabel('Chọn màn').selectOption('106'); await canvas(page).waitFor(); await page.waitForTimeout(700); await settle(page)
  await inWorld(page, 'w.aim({ yaw: 0.5, pitch: 0.3 }, true)'); await page.waitForTimeout(150); await settle(page); const old = await where(page)
  await page.getByLabel('Trang sau').click(); const strip = await page.locator('.strip').textContent()
  await look(page, '2D'); await page.getByRole('button', { name: /Khoang Thỏ/ }).click(); await page.waitForTimeout(500)
  await look(page, '3D'); await settle(page); await expect(page.getByRole('button', { name: /Khoang Thỏ/ })).toHaveAttribute('aria-pressed', 'true')
  const now = await where(page); expect(now.yaw).toBeCloseTo(old.yaw, 2); expect(now.pitch).toBeCloseTo(old.pitch, 2); expect(now.span).toBeCloseTo(old.span, 1); expect(Math.abs(now.x - old.x)).toBeGreaterThan(2)
  expect(await page.locator('.strip').textContent()).toBe(strip)
})

test('máy không có WebGL: chơi bằng 2D, có nút Thử lại 3D, lựa chọn đã nhớ không bị đổi', async ({ page }) => {
  await prefer(page, '3d')
  await page.addInitScript(() => { const old = HTMLCanvasElement.prototype.getContext; (window as unknown as { hong: boolean }).hong = true; HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, k: string, ...a: unknown[]) { return /webgl/.test(k) && (window as unknown as { hong: boolean }).hong ? null : (old as (...a: unknown[]) => unknown).call(this, k, ...a) } as typeof old })
  await page.goto('/#/studio'); await expect(page.locator('svg.plane')).toBeVisible()
  await expect(page.getByText('Thử lại 3D')).toBeVisible(); expect(await page.evaluate(() => JSON.parse(localStorage['bbisummer-hinh']).want)).toBe('3d')
  await page.locator('.goods3 button').first().click(); await page.waitForTimeout(400); const q = await spot2(page, 0); await page.mouse.click(q.x, q.y); await expect(tally(page)).toHaveText('1/8')
  // Hết hỏng cũng không tự nhảy lại; bấm thử lại mới quay về 3D.
  await page.evaluate(() => { (window as unknown as { hong: boolean }).hong = false }); await page.waitForTimeout(600); await expect(page.locator('svg.plane')).toBeVisible()
  await page.getByRole('button', { name: 'Thử lại 3D' }).first().click(); await canvas(page).waitFor(); await expect(tally(page)).toHaveText('1/8')
})

test('mất WebGL giữa ván: tạm về 2D, giữ ván, thử lại được', async ({ page }) => {
  await page.goto('/#/studio'); await canvas(page).waitFor(); await page.waitForTimeout(500)
  await canvas(page).evaluate((c) => { (c as HTMLCanvasElement).getContext('webgl2')!.getExtension('WEBGL_lose_context')!.loseContext() })
  await expect(page.locator('svg.plane')).toBeVisible({ timeout: 6000 }); await page.waitForTimeout(600); await expect(canvas(page)).toHaveCount(0)
  await page.getByRole('button', { name: 'Thử lại 3D' }).first().click(); await canvas(page).waitFor(); await expect.poll(() => inWorld<boolean>(page, 'w.ready() && !!w.locate(0)')).toBe(true)
})

test('trang trí tự do ở 2D: đặt liền mạch, lật dán mặt sau, hoàn tác, sang 3D vẫn đúng chỗ', async ({ page }, info) => {
  const small = page.locator('.sayline small'), now = async () => (await saved<{ layouts: { items: { u: number }[]; stickers: { back?: boolean }[] }[] }>(page)).layouts[0], mobile = phone(info.project.name)
  const at = async (x: number, y: number) => { const q = await inPlane<Point>(page, `w.project(${x}, ${y})`), r = (await page.locator('svg.plane').boundingBox())!; return { x: q.x + r.x, y: q.y + r.y } }
  await prefer(page, '2d'); await page.goto('/#/trang-tri'); await expect(page.locator('svg.plane')).toBeVisible(); await page.waitForTimeout(600)
  await carry(page, await middle(page, 'son-tho'), await at(-1.2, 0.5), mobile); await expect(small).toContainText('1 món')
  await (await turnTo(page, 'son-la')).click(); const p = await at(1.3, 0.5); await page.mouse.click(p.x, p.y); await expect(small).toContainText('2 món')
  await page.getByRole('button', { name: 'Hoàn tác' }).click(); await expect(small).toContainText('1 món'); await page.getByRole('button', { name: 'Làm lại' }).click(); await expect(small).toContainText('2 món')
  await page.getByRole('button', { name: 'Trang trí', exact: true }).click(); await page.getByRole('button', { name: 'Lật', exact: true }).click(); await page.waitForTimeout(300)
  await page.locator('.goods3 button').first().click(); const b = await at(0.5, 2.2); await page.mouse.click(b.x, b.y); await expect(small).toContainText('1 hình dán')
  await expect.poll(async () => (await now()).stickers[0]?.back).toBe(true)
  const before = JSON.stringify(await now()); await look(page, '3D'); await look(page, '2D'); await page.waitForTimeout(400); expect(JSON.stringify(await now())).toBe(before)
})

test('ảnh chụp ở 2D vào album không có nút bấm; ảnh cũ giữ nguyên; thay đồ và lời mời ở 2D', async ({ page }) => {
  const old = { id: 'cu', title: 'Ảnh ngày xưa', at: 1, type: 'outfit', outfit: {}, backdrop: 'dau' }
  await load(page, { album: [old] }, ''); await look(page, '2D')
  await page.getByRole('button', { name: 'Chụp căn phòng' }).click(); await expect(page.locator('dialog .photo svg')).toBeVisible(); expect(await page.locator('dialog .photo svg [role=button]').count()).toBe(0)
  const file = page.waitForEvent('download'); await page.getByRole('button', { name: 'Lưu ảnh PNG' }).click(); await file
  await page.getByRole('button', { name: 'Cất vào album' }).click(); await page.waitForTimeout(400)
  const album = (await saved<{ album: Record<string, unknown>[] }>(page)).album; expect(album).toHaveLength(2); expect(album[0]).toMatchObject({ type: 'room', tranh: true }); expect(album[1]).toMatchObject({ id: 'cu', at: 1 }); expect(album[1].tranh).toBeUndefined()
  await page.goto('/#/tu-do'); await page.getByRole('button', { name: 'Công chúa sao' }).click(); await page.waitForTimeout(300); const worn = JSON.stringify((await saved<{ outfit: object }>(page)).outfit)
  await look(page, '3D'); await look(page, '2D'); expect(JSON.stringify((await saved<{ outfit: object }>(page)).outfit)).toBe(worn)
})

test('Mochi ở 2D: phân biệt trán, má trái, má phải, cằm, lưng; tim được cộng', async ({ page }) => {
  await prefer(page, '2d'); await page.goto('/#/studio'); await expect(page.locator('svg.plane')).toBeVisible(); await page.waitForTimeout(400); await page.getByLabel('Tới chỗ Mochi').click()
  const svg = page.locator('.nook2 > svg'), box = (await svg.boundingBox())!, k = Math.min(box.width / 5.4, box.height / 4.7), at = (x: number, y: number) => ({ x: box.x + box.width / 2 + x * k, y: box.y + box.height / 2 + (y + 0.75) * k }), say = page.locator('.catBar p')
  for (const [text, x, y] of [['lim dim', -0.4, -1.62], ['má trái', -0.02, -1.15], ['má phải', -0.8, -1.15], ['ngẩng cằm', -0.4, -0.86], ['cong lưng', 0.4, -0.62]] as const) {
    const a = at(x, y); await page.mouse.move(a.x, a.y); await page.mouse.down()
    for (let i = 0; i < 70; i++) { await page.mouse.move(a.x + Math.sin(i / 2) * 0.05 * k, a.y + Math.cos(i / 2) * 0.03 * k); await page.waitForTimeout(16) }
    await expect.soft(say, text).toContainText(new RegExp(`${text}|thích lắm`)); await page.mouse.up(); await page.waitForTimeout(500)
  }
  await page.getByRole('button', { name: 'Xong' }).click(); await expect(page.locator('.nook2')).toHaveCount(0)
})

test('lưới trợ năng nằm riêng, mở được từ hai chế độ và từ Cài đặt', async ({ page }) => {
  await page.goto('/#/studio'); await canvas(page).waitFor(); await grid(page); await look(page, '2D'); await grid(page); await look(page, '3D')
  await page.goto('/#/'); await page.getByRole('button', { name: 'Cài đặt' }).click(); await page.getByLabel(/Lưới trợ năng/).check(); await page.goto('/#/studio'); await expect(page.locator('.flat')).toBeVisible()
})

// ───── Đủ màn: cùng một đường đi, hai chế độ phải ra cùng một kết quả.
for (let c = 0; c < 11; c++) test(`màn phòng ${c * 10 + 1} tới ${c * 10 + 10}: bàn đã xếp hiện đúng ở cả hai chế độ, chấm giống nhau`, async ({ page }, info) => {
  test.skip(phone(info.project.name)); test.setTimeout(120_000)
  for (let n = c * 10 + 1; n <= c * 10 + 10; n++) {
    const g = puzzle(n), all = solved(n), free = g.start.flatMap((x, i) => (x === null ? [i] : [])), half = all.map((x, i) => (i === free[0] ? null : x)), size = g.bag.length
    await page.goto('/icon.svg'); await page.evaluate((s) => { localStorage.setItem('bbisummer-huong-dan', '1'); localStorage.setItem('bbisummer-hinh', '{"want":"2d","grid":false}'); localStorage.setItem('bbisummer-princes-pending', s) }, JSON.stringify({ version: 4, done: [], studio: { level: n, drafts: { [n]: half }, sealed: [] } }))
    await page.goto('/#/studio'); await expect(page.locator('svg.plane')).toBeVisible(); await expect(tally(page)).toHaveText(new RegExp(`/${all.length}$`))
    const two = await where2(page, size); await page.getByRole('button', { name: 'Kiểm tra' }).click(); const say = await page.locator('.sayline b').first().textContent()
    await look(page, '3D'); await expect.poll(() => where3(page, size), { message: `màn ${n}` }).toEqual(two); await page.getByRole('button', { name: 'Kiểm tra' }).click(); expect(await page.locator('.sayline b').first().textContent(), `màn ${n}`).toBe(say)
    // Món cuối đặt ở 2D cho màn lẻ, ở 3D cho màn chẵn; cả hai đều phải xong màn.
    await look(page, '2D'); const mode = n % 2 ? '2D' : '3D'; await look(page, mode)
    const parts = g.parts.findIndex((p) => free[0] < p.from + p.n); if (g.parts.length > 1) await page.locator('.bays button, [aria-label^="Khoang"]').nth(parts).click().catch(() => {}); await page.waitForTimeout(350); if (mode === '3D') await settle(page)
    await (await turnTo(page, g.bag[all[free[0]]!])).click()
    const q = mode === '2D' ? await inPlane<Point>(page, `w.locate(${free[0]})`) : await inWorld<Point>(page, `w.locate(${free[0]})`), r = (await page.locator(mode === '2D' ? 'svg.plane' : '.scene3 canvas').boundingBox())!
    await page.mouse.click(q.x + r.x, q.y + r.y); await expect(tally(page), `màn ${n} ${mode}`).toHaveText(`${all.length}/${all.length}`)
    await page.getByRole('button', { name: 'Kiểm tra' }).click(); await expect(page.locator('.sayline'), `màn ${n} ${mode}`).toContainText('Tủ xinh quá')
  }
})
for (const v of ['2D', '3D'] as const) test(`20 màn mẫu đặt bằng ${v} đều xong`, async ({ page }, info) => {
  test.skip(phone(info.project.name)); test.setTimeout(170_000)
  const { LEVELS } = await import('../src/data/levels'); await prefer(page, v.toLowerCase() as '2d')
  for (const l of LEVELS) {
    await page.goto('/#/man'); await page.goto(`/#/man/${l.id}`); const el = page.locator(v === '2D' ? 'svg.plane' : '.scene3 canvas'); await el.waitFor(); await page.waitForTimeout(v === '2D' ? 150 : 500); if (v === '3D') await settle(page)
    let i = 0
    for (const model of l.solution.flat()) {
      await (await turnTo(page, model)).click(); const n = i++, q = v === '2D' ? await inPlane<Point>(page, `w.locate(${n})`) : await inWorld<Point>(page, `w.locate(${n})`), r = (await el.boundingBox())!
      await page.mouse.click(q.x + r.x, q.y + r.y); await expect(page.locator('.tally'), `màn ${l.id} ô ${n}`).toHaveText(`${n + 1}/${l.solution.flat().length}`)
    }
    await page.getByRole('button', { name: /Kiểm tra|Xong/ }).first().click(); await expect(page.getByRole('heading', { name: 'Xếp xong rồi!' })).toBeVisible()
  }
})
void more

test('giấy dán tường đã chọn vẫn hiện khi chuyển sang 2D và về phòng chính', async ({ page }) => {
  await page.goto('/#/trang-tri')
  await look(page, '2D')
  const decor = page.locator('.layer[data-at=top] .scene2')
  await page.getByRole('button', { name: 'Kệ và tường', exact: true }).click()
  await page.getByRole('button', { name: 'Bạc hà', exact: true }).click()
  await page.getByRole('button', { name: 'Đóng', exact: true }).click()
  await expect(decor).toHaveCSS('background-color', 'rgb(224, 246, 238)')
  await look(page, '3D')
  await look(page, '2D')
  await expect(decor).toHaveCSS('background-color', 'rgb(224, 246, 238)')
  await page.goto('/#/')
  await expect(page.locator('.room2 svg.room rect[fill="#E0F6EE"]').first()).toBeVisible()
})

test('màn tổng hợp giải thích luật riêng từng khoang và mở khoang đang chơi trước', async ({ page }) => {
  await prefer(page, '2d')
  await page.goto('/#/studio')
  const select = page.getByLabel('Chọn màn')
  const option = select.locator('option').filter({ hasText: 'Bữa tiệc dưới trăng' })
  await select.selectOption((await option.getAttribute('value'))!)
  await page.getByRole('navigation', { name: 'Các khoang' }).getByRole('button', { name: /Khoang Tim/ }).click()
  await page.getByRole('button', { name: 'Gợi ý', exact: true }).click()
  const guide = page.getByRole('dialog')
  await expect(guide.locator('.studioSample h3').first()).toContainText('Khoang Tim')
  await expect(guide.getByText(/Các ô có cùng chữ cái phải cùng nắp/).first()).toBeVisible()
  // Tủ nhiều khoang: khoang đang xem mở sẵn, khoang khác chạm tên mới mở.
  const shut = guide.locator('details:not([open]) summary'); while (await shut.count()) await shut.first().click()
  await expect(guide.getByText(/Lấy đủ số món ghi trên phiếu/).first()).toBeVisible()
  await expect(guide.getByText(/So từng ô với ảnh mẫu/).first()).toBeVisible()
  await guide.getByRole('button', { name: 'Đóng', exact: true }).click()
  await page.locator('.pinned .rulesButton').click()
  await expect(guide.getByText(/Đếm tầng từ trên xuống/)).toBeVisible()
})

test('Phòng 2D và Phòng 3D ở trang chủ và danh sách màn: vào đúng kiểu hình, chung màn và tiến độ', async ({ page }) => {
  const g = puzzle(111), half = solved(111).map((x, i) => (i < 4 ? x : null)), n = `4/${g.target.length}`
  await load(page, { studio: { level: 111, drafts: { 111: half }, sealed: [] } }); await canvas(page).waitFor()
  for (const from of ['', 'man']) for (const v of ['2D', '3D'] as const) {
    await page.goto('/#/' + from); const b = page.getByRole('button', { name: new RegExp(`^Phòng ${v}`) }), r = (await b.boundingBox())!
    expect(r.height).toBeGreaterThanOrEqual(44); expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0)
    await b.click(); await expect(page).toHaveURL(/#\/studio$/); await expect(page.locator(`.layer[data-pic="${v.toLowerCase()}"][data-at=top]`).first()).toBeVisible({ timeout: 20_000 })
    await expect(tally(page)).toHaveText(n); await expect(page.getByLabel('Chọn màn')).toHaveValue('111')
  }
})

for (const mode of ['2d', '3d'] as const) {
  test(`cho Mochi ăn bằng nút Đưa bánh và thấy hướng dẫn chăm sóc trong ${mode}`, async ({ page }) => {
    await prefer(page, mode)
    await page.goto('/#/studio')
    await page.getByRole('button', { name: 'Tới chỗ Mochi', exact: true }).click()
    const care = page.getByRole('region', { name: 'Chơi với Mochi' }).first()
    await care.getByRole('button', { name: 'Lau mặt', exact: true }).click()
    await expect(care.getByText(/Vuốt khăn nhẹ/)).toBeVisible()
    await care.getByRole('button', { name: 'Chải lông', exact: true }).click()
    await expect(care.getByText(/từ vai về phía đuôi/)).toBeVisible()
    await care.getByRole('button', { name: 'Cho ăn', exact: true }).click()
    await care.getByRole('button', { name: 'Đưa bánh', exact: true }).click()
    await expect(care.getByText(/Ngon quá/)).toBeVisible({ timeout: 15_000 })
  })
}
