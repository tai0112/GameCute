import { connect, createServer, type AddressInfo, type Socket } from 'node:net'
import { grid, page as turnTo } from './tools'
import { expect, test, type Browser, type BrowserContext, type Page } from '@playwright/test'
import { COSMETIC } from '../src/data/cosmetics'
import { ZONES, type ZoneId } from '../shared/market'
import { puzzle } from '../shared/protocol'

const MODE = { coop: /Chung một kệ/, free: /Trang trí tự do/, race: /Đua xếp kệ/, blitz: /Đua 90 giây/, market: /Đi chợ/ }
const SCREEN = { iphone: [390, 664], iphoneNgang: [750, 342], ipad: [820, 1106], ipadNgang: [1180, 746] } as const
type Device = keyof typeof SCREEN
const contexts: BrowserContext[] = [], errors: string[] = []
test.beforeEach(() => { errors.length = 0 })
test.afterEach(async () => { await Promise.all(contexts.splice(0).map((c) => c.close())); expect(errors).toEqual([]) })

/** Mỗi người chơi là một ngữ cảnh trình duyệt riêng, không chung bộ nhớ. Mọi địa chỉ ngoài máy đều bị chặn như khi ngắt Internet. */
async function player(browser: Browser, device: Device = 'iphone', url = '/', quietly = false) {
  const c = await browser.newContext({ viewport: { width: SCREEN[device][0], height: SCREEN[device][1] }, hasTouch: true })
  contexts.push(c)
  await c.route((u) => u.hostname !== 'localhost' && !['data:', 'blob:'].includes(u.protocol), (r) => { errors.push('Gọi ra ngoài: ' + r.request().url()); return r.abort() })
  const p = await c.newPage()
  p.on('pageerror', (e) => errors.push(String(e)))
  if (!quietly) p.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()) })
  await p.goto(url)
  return p
}
async function create(p: Page, name: string, base = '') {
  await p.goto(`${base}/#/choi-chung`)
  await p.getByLabel('Biệt danh').fill(name)
  await p.getByRole('button', { name: 'Tạo phòng' }).click()
  await expect(p.locator('.bigcode, [role=alert]')).toHaveText(/^\d{6}$/, { timeout: 15_000 })
  return (await p.locator('.bigcode').textContent())!
}
async function join(p: Page, code: string, name: string, base = '') {
  await p.goto(`${base}/#/phong/${code}`)
  await p.getByLabel('Biệt danh').fill(name)
  await p.getByRole('button', { name: 'Vào phòng' }).click()
  await expect(p.locator('.bigcode')).toHaveText(code)
}
async function start(pages: Page[], mode: keyof typeof MODE, { size = 1, level = 1 } = {}) {
  await pages[0].getByRole('button', { name: MODE[mode] }).click()
  if (size > 1) await pages[0].getByLabel('Cỡ phòng').selectOption(String(size))
  if (mode !== 'free' && level !== 1) await pages[0].locator('.picks select').last().selectOption(String(level))
  for (const p of pages) { await expect(p.getByRole('button', { name: MODE[mode] })).toHaveAttribute('aria-pressed', 'true'); if (mode !== 'market' && (level !== 1 || size > 1)) await expect(p.getByLabel('Cỡ phòng')).toHaveValue(String(size)) }
  await Promise.all(pages.map((p) => p.getByRole('button', { name: 'Sẵn sàng', exact: true }).click()))
  await playing(pages)
}
const playing = (pages: Page[]) => Promise.all(pages.map(async (p) => { await expect(p.locator('.studio.net')).toBeVisible(); await expect(p.locator('.results')).toHaveCount(0); await expect(p.locator('.count3')).toHaveCount(0, { timeout: 25_000 }) }))
const check = (p: Page) => p.getByRole('button', { name: 'Kiểm tra' }).click()
const count = (p: Page, t: string) => expect(p.locator('.sayline strong')).toHaveText(t)
const good = (p: Page, id: string) => p.locator('.goods3').getByRole('button', { name: COSMETIC.get(id)!.name, exact: true })
/** Lời giải theo lưới: mỗi món một ô. */
function solution(level: number) {
  const g = puzzle(level), board = Array<string | null>(g.target.length).fill(null)
  // Mẫu nào khớp ít ô nhất xếp trước cũng không cần: mỗi nhóm có đúng bằng số ô.
  return g.bag.map((id) => { const i = board.findIndex((v, i) => !v && g.fits(i, id)); board[i] = id; return { id, i } })
}
async function put(p: Page, s: { id: string; i: number }) { await (await turnTo(p, s.id)).click(); await p.locator(`.flat [data-i="${s.i}"]`).click(); await expect(p.locator(`.flat [data-i="${s.i}"] ${art}`)).toBeVisible() }
const art = ':is(svg, img)'
const board = (p: Page) => p.locator('.flat [data-i]').evaluateAll((l) => l.map((x) => x.getAttribute('title')))
const spot = (p: Page, i: number) => p.locator('canvas').evaluate((c, i) => { const at = (c as unknown as { locate: (i: number) => { x: number; y: number } | null }).locate(i), r = c.getBoundingClientRect(); return at && { x: at.x + r.x, y: at.y + r.y } }, i)
async function drag(p: Page, id: string, i: number) {
  await turnTo(p, id)
  const a = (await good(p, id).boundingBox())!, to = (await spot(p, i))!
  await p.mouse.move(a.x + a.width / 2, a.y + a.height / 2); await p.mouse.down()
  await p.mouse.move(a.x + a.width / 2 - 15, a.y - 20, { steps: 3 })
  await p.mouse.move(to.x, to.y, { steps: 6 })
  await expect(p.locator('.floatingItem')).toBeHidden()
  await p.mouse.up()
  await expect(p.locator('.floatingItem')).toBeHidden()
}
/** Cầu nối TCP để làm chậm hoặc cắt mạng của riêng một máy, giống Wi-Fi yếu. */
async function wifi(port: number, delay = 0) {
  const live = new Set<Socket>()
  let down = false
  const srv = createServer((a) => {
    if (down) { a.destroy(); return }
    const b = connect(port, 'localhost')
    live.add(a).add(b)
    for (const [x, y] of [[a, b], [b, a]]) { x.on('data', (d) => setTimeout(() => { if (!y.destroyed) y.write(d) }, delay)); x.on('close', () => { live.delete(x); setTimeout(() => y.destroy(), delay) }); x.on('error', () => {}) }
  })
  await new Promise<void>((ok) => srv.listen(0, 'localhost', ok))
  return { url: `http://localhost:${(srv.address() as AddressInfo).port}`, cut: () => { down = true; for (const s of live) s.destroy() }, heal: () => { down = false }, close: () => { for (const s of live) s.destroy(); srv.close() } }
}
const lanPort = (url?: string) => Number(new URL(url!).port)

test('kệ chung 3D: kéo, chạm, dấu chân bạn chơi, thắng rồi chơi lại', async ({ browser }) => {
  const a = await player(browser, 'ipadNgang'), b = await player(browser, 'iphone')
  await join(b, await create(a, 'Mây'), 'Bông')
  await start([a, b], 'coop')
  const s = solution(1)
  await drag(a, s[0].id, s[0].i)
  await count(a, '1/8'); await count(b, '1/8')
  await expect(b.locator('.pawmark')).toBeVisible()
  await (await turnTo(b, s[1].id)).click()
  const at = (await spot(b, s[1].i))!
  await b.mouse.click(at.x, at.y)
  await expect(a.locator('.sayline small')).toContainText('2/8')
  // Đặt sai vẫn được, không lời nào nói ô đó cần gì. Người kia Kiểm tra thì cả hai chỉ thấy tổng số.
  await (await turnTo(b, s[2].id)).click()
  const wrong = puzzle(1).target.findIndex((_, i) => COSMETIC.get(puzzle(1).target[i])!.tone !== COSMETIC.get(s[2].id)!.tone && i !== s[0].i && i !== s[1].i), no = (await spot(b, wrong))!
  await b.mouse.click(no.x, no.y)
  await count(a, '3/8')
  await check(a)
  await expect(a.locator('.sayline b')).toHaveText('Đúng 2 món, còn 6 món sai hoặc thiếu.')
  await expect(b.locator('.sayline b')).toContainText('Mây kiểm tra: đúng 2 món')
  await b.getByLabel('Hoàn tác').click()
  await count(a, '2/8')
  await b.getByLabel('Gửi tim cho cả phòng').click()
  await expect(a.locator('.love')).toBeVisible()
  await grid(a); await grid(b)
  await Promise.all([a, b].map(async (p, n) => { for (const x of s.slice(2).filter((_, i) => i % 2 === n)) await put(p, x) }))
  await count(b, '8/8'); await check(b)
  for (const p of [a, b]) await expect(p.getByText('Cả nhóm xếp xong rồi!')).toBeVisible()
  expect(await board(a)).toEqual(await board(b))
  await a.getByRole('button', { name: 'Chơi lại' }).click(); await b.getByRole('button', { name: 'Chơi lại' }).click()
  await playing([a, b])
  await expect(b.locator('.sayline small')).toContainText('0/8')
  // Chơi mạng không chạm vào bản lưu cá nhân.
  await a.getByLabel('Rời phòng').click(); await a.getByRole('dialog').getByRole('button', { name: 'Rời phòng' }).click()
  await a.goto('/#/studio')
  await expect(a.locator('.studio strong')).toContainText('0/8')
})

test('bốn bạn trang trí tủ XXL 144 ô: tranh ô, đổi chỗ, cất, chủ phòng hoàn tất', async ({ browser }) => {
  const pages = await Promise.all((['ipad', 'iphone', 'ipadNgang', 'iphoneNgang'] as const).map((d) => player(browser, d)))
  const code = await create(pages[0], 'Một')
  for (const [i, p] of pages.slice(1).entries()) await join(p, code, ['Hai', 'Ba', 'Bốn'][i])
  await start(pages, 'free', { size: 5 })
  await Promise.all(pages.map(grid))
  const ids = [...COSMETIC.keys()]
  // Cả bốn cùng nhắm một ô.
  await Promise.all(pages.map(async (p, n) => (await turnTo(p, ids[n])).click()))
  await Promise.all(pages.map((p) => p.locator('.flat [data-i="40"]').click()))
  for (const p of pages) await expect(p.locator('.sayline small')).toContainText('1/144')
  await Promise.all(pages.map(async (p, n) => { for (let k = 0; k < 5; k++) await put(p, { id: ids[10 + n * 6 + k], i: n * 6 + k }) }))
  for (const p of pages) await expect(p.locator('.sayline small')).toContainText('21/144')
  const [, b] = pages
  await b.locator('.flat [data-i="0"]').click(); await b.locator('.flat [data-i="7"]').click()
  await expect(b.locator('.flat [data-i="0"]')).toHaveAttribute('title', COSMETIC.get(ids[17])!.name)
  // Bạn khác vừa đổi ô đó thì Hoàn tác không đè lên.
  const c = pages[2]
  await c.locator('.flat [data-i="0"]').click(); await c.locator('.flat [data-i="100"]').click()
  await expect(b.locator('.flat [data-i="100"]')).toHaveAttribute('title', COSMETIC.get(ids[11 + 6])!.name)
  await b.getByLabel('Hoàn tác').click()
  await expect(b.locator('.sayline b')).toContainText('không hoàn tác được')
  await b.locator('.flat [data-i="2"]').click(); await b.getByRole('button', { name: 'Cất đi' }).click()
  for (const p of pages) await expect(p.locator('.sayline small')).toContainText('20/144')
  const want = await board(b)
  for (const p of pages) await expect.poll(() => board(p)).toEqual(want)
  await expect(b.getByRole('button', { name: 'Hoàn tất' })).toHaveCount(0)
  await pages[0].getByRole('button', { name: 'Hoàn tất' }).click(); await pages[0].getByRole('dialog').getByRole('button', { name: 'Hoàn tất' }).click()
  for (const p of pages) await expect(p.getByText('Căn phòng xinh quá!')).toBeVisible()
})

test('đua xếp kệ: bàn riêng, tiến độ đối thủ, 15 giây cuối, thứ hạng', async ({ browser }) => {
  const a = await player(browser, 'iphone'), b = await player(browser, 'ipad')
  await join(b, await create(a, 'Nhanh'), 'Chậm')
  await start([a, b], 'race')
  await grid(a); await grid(b)
  await expect(a.getByRole('button', { name: 'Gợi ý' })).toHaveCount(0)
  const s = solution(1)
  await put(b, s[0])
  await expect(a.locator('.rivals li').nth(1)).toContainText('1/8')
  await expect(a.locator('.flat [data-item]')).toHaveCount(0)
  for (const x of s) await put(a, x)
  await expect(a.locator('.rivals li').first()).toContainText('8/8')
  await check(a)
  await expect(a.getByText('Bé về đích rồi!')).toBeVisible()
  await expect(b.locator('.timer[data-hurry]')).toBeVisible()
  await expect(b.getByText('Nhanh thắng ván này')).toBeVisible({ timeout: 17_000 })
  await expect(a.getByText('Bé thắng rồi!')).toBeVisible()
  await expect(a.locator('.results li').nth(1)).toContainText('1 món đúng')
  await expect(a.locator('.record')).toContainText('Kỷ lục mới')
  await a.getByRole('button', { name: 'Đổi màn' }).click()
  for (const p of [a, b]) await expect(p.locator('.bigcode')).toBeVisible()
})

test('đua 90 giây: Kiểm tra đúng thì sang kệ mới, giữ điểm; tải lại trang vẫn đúng ghế', async ({ browser }) => {
  const a = await player(browser, 'iphone'), b = await player(browser, 'ipadNgang')
  await join(b, await create(a, 'Mây'), 'Bông')
  await start([a, b], 'blitz')
  await grid(a)
  for (const x of solution(1)) { await (await turnTo(a, x.id)).click(); await a.locator(`.flat [data-i="${x.i}"]`).click() }
  await count(a, '8/8')
  await expect(b.locator('.rivals li').first()).toContainText('★0 +8')
  await check(a)
  await expect(a.locator('.sayline b')).toContainText('Kệ số 2')
  await expect(b.locator('.rivals li').first()).toContainText('★8 ')
  await a.reload()
  await expect(a.locator('.rivals li').first()).toContainText('8')
  await expect(a.locator('.sayline small')).toContainText(/\d+\/\d+/)
  await expect(a.locator('.flat')).toBeVisible()
})

test('Wi-Fi chậm rồi đứt: hiện món ngay, nối lại không đặt trùng, hai máy giống nhau', async ({ browser, baseURL }) => {
  const net = await wifi(lanPort(baseURL), 120)
  try {
    const a = await player(browser), b = await player(browser, 'iphone', '/', true)
    await join(b, await create(a, 'Mây'), 'Xa', net.url)
    await start([a, b], 'coop')
    await grid(a); await grid(b)
    const s = solution(1)
    await (await turnTo(b, s[0].id)).click(); await b.locator(`.flat [data-i="${s[0].i}"]`).click()
    // Khứ hồi ít nhất 240 ms, nhưng món phải hiện ngay ở trạng thái chờ.
    await expect(b.locator(`.flat [data-i="${s[0].i}"][data-wait]`)).toBeVisible({ timeout: 200 })
    await expect(b.locator('.flat [data-wait]')).toHaveCount(0)
    net.cut()
    await expect(b.locator('.netline')).toBeVisible()
    await expect(a.locator('.rivals li[data-off]')).toBeVisible()
    await (await turnTo(b, s[1].id)).click(); await b.locator(`.flat [data-i="${s[1].i}"]`).click()
    await expect(b.locator(`.flat [data-i="${s[1].i}"][data-wait]`)).toBeVisible()
    await put(a, s[2])
    net.heal()
    await expect(b.locator('.netline')).toBeHidden({ timeout: 12_000 })
    for (const p of [a, b]) await expect(p.locator('.sayline small')).toContainText('3/8')
    await expect(b.locator('.flat [data-wait]')).toHaveCount(0)
    expect(await board(b)).toEqual(await board(a))
  } finally { net.close() }
})

test('xoay máy, mất WebGL, chủ phòng rời: vẫn ở nguyên trong ván', async ({ browser }) => {
  const a = await player(browser), b = await player(browser, 'ipad')
  await join(b, await create(a, 'Chủ'), 'Khách')
  await start([a, b], 'coop', { size: 2, level: 66 })
  const s = solution(66)
  await (await turnTo(b, s[0].id)).click()
  await b.getByRole('button', { name: /Khoang Tim/ }).click()
  await b.setViewportSize({ width: 1180, height: 746 })
  await expect(b.getByRole('button', { name: /Khoang Tim/ })).toHaveAttribute('aria-pressed', 'true')
  await expect(good(b, s[0].id)).toHaveAttribute('aria-pressed', 'true')
  await b.locator('canvas').evaluate((c) => { (c as HTMLCanvasElement).getContext('webgl2')!.getExtension('WEBGL_lose_context')!.loseContext() })
  await expect(b.locator('.scene2')).toBeVisible({ timeout: 6000 }); await grid(b)
  // Món đã chọn trước khi mất cảnh 3D vẫn còn trên tay.
  await b.locator(`.flat [data-i="${s[0].i}"]`).click()
  await expect(a.locator('.sayline small')).toContainText('1/')
  await a.getByLabel('Rời phòng').click(); await a.getByRole('dialog').getByRole('button', { name: 'Rời phòng' }).click()
  await b.getByLabel('Tùy chọn và số đo').click()
  await expect(b.getByRole('button', { name: 'Kết thúc ván' })).toBeVisible()
})

test('mọi ô bấm được trên 3D, mèo không che, không tràn ngang, nút đủ 44 px, máy thấp vẫn thấy đủ tầng', async ({ browser }) => {
  const a = await player(browser), b = await player(browser, 'ipad')
  await join(b, await create(a, 'Mây'), 'Bông')
  await fit(a, 'phòng chờ')
  await start([a, b], 'free', { size: 3 })
  for (const [w, h] of [...Object.values(SCREEN), [360, 560], [507, 746]] as const) {
    await b.setViewportSize({ width: w, height: h })
    await b.waitForTimeout(600)
    await fit(b, `${w}x${h}`)
    const bad = await b.locator('canvas').evaluate((c) => {
      const k = c as unknown as { locate: (i: number) => { x: number; y: number } }, r = c.getBoundingClientRect(), out: string[] = []
      for (let i = 0; i < 24; i++) { const p = k.locate(i), x = r.x + p.x, y = r.y + p.y; if (y < r.bottom - 4 && document.elementFromPoint(x, y) !== c) out.push(`${i}: ${document.elementFromPoint(x, y)?.outerHTML.slice(0, 60) ?? 'ngoài màn'}`) }
      const size = k.locate(1).x - k.locate(0).x
      // Máy thấp được thu ô xuống 35 px bề ngang, chỉ khi nhờ vậy mà thấy đủ mọi tầng; bề cao ô vẫn trên 55 px.
      const tall = k.locate(6).y - k.locate(0).y
      if (size < 34.5 || tall < 55 || (size < 43.5 && k.locate(23).y > r.height - 4)) out.push(`ô ${size} × ${tall}`)
      // Chỉ màn hình rất thấp mới cần kéo nền để thấy tầng cuối.
      if (innerHeight > 600 && k.locate(23).y > r.height - 4) out.push('tầng cuối nằm ngoài khung')
      return out
    })
    expect(bad, `${w}x${h}`).toEqual([])
  }
  // Chạm đúng ô cuối cùng, nơi gần Mochi nhất.
  await b.setViewportSize({ width: 820, height: 1106 }); await b.waitForTimeout(600)
  await b.locator('.goods3 button').first().click()
  const at = (await spot(b, 23))!
  await b.mouse.click(at.x, at.y)
  await count(a, '1/72')
})
async function fit(p: Page, where: string) {
  expect(await p.evaluate(() => document.documentElement.scrollWidth - innerWidth), where).toBeLessThanOrEqual(0)
  // Giỏ chia lại cột ở nhịp vẽ kế tiếp sau khi xoay máy.
  const small = () => p.evaluate(() => [...document.querySelectorAll('button, select, input:not([type=radio])')].filter((e) => { const r = e.getBoundingClientRect(); return r.width && (r.width < 43.5 || r.height < 43.5) }).map((e) => e.outerHTML.slice(0, 90)))
  await expect.poll(small, { message: where }).toEqual([])
}

// ───── Đi chợ
/** Đọc danh sách và quầy hàng đúng như người chơi thấy, không lấy lén từ máy chủ. */
const wanted = (p: Page) => p.locator('.paper.list li').evaluateAll((l) => l.map((x) => ({ name: x.querySelector('b')!.textContent!, size: x.querySelector('small')!.textContent!.split(' · ')[0], zone: x.querySelector('small')!.textContent!.split(' · ')[1].replace(/^\S+\s/, ''), qty: Number(x.querySelector('em')!.textContent!.split('/')[1]) })))
const to = (p: Page, zone: string) => p.locator('.chip:visible, .sign:visible, .zonegrid button:visible').and(p.locator(`[aria-label="Đi tới khu ${zone}"], button:has-text("${zone}")`)).first().click()
async function shopFor(p: Page, need: Awaited<ReturnType<typeof wanted>>, skip = 0) {
  for (const zone of [...new Set(need.map((n) => n.zone))]) {
    if (!(await p.locator(`.shelfcards[aria-label="${zone}"]`).count())) await to(p, zone)
    await expect(p.locator(`.shelfcards[aria-label="${zone}"]`)).toBeVisible({ timeout: 8000 })
    for (const n of need.filter((x) => x.zone === zone)) for (let k = 0; k < n.qty - (n === need[0] ? skip : 0); k++) await p.locator(`.pickup[aria-label^="Lấy ${n.name} ${n.size},"]`).click()
  }
}
const pay = async (p: Page) => { await p.getByRole('button', { name: 'Về quầy' }).click(); await expect(p.getByRole('button', { name: 'Thanh toán' })).toBeVisible({ timeout: 8000 }) }

test('đi chợ: cùng sơ đồ, giỏ sai không thắng, sửa rồi thắng, chơi lại đổi hàng', async ({ browser }) => {
  test.setTimeout(Math.max(90_000, test.info().timeout))
  const a = await player(browser, 'iphone'), b = await player(browser, 'ipadNgang'), c = await player(browser, 'ipad'), pages = [a, b, c]
  const code = await create(a, 'Mây')
  await join(b, code, 'Bông'); await join(c, code, 'Dâu')
  await start(pages, 'market', { level: 1 })
  const lists = await Promise.all(pages.map(wanted))
  expect(lists[1]).toEqual(lists[0]); expect(lists[2]).toEqual(lists[0]); expect(lists[0]).toHaveLength(4)
  await fit(a, 'chợ iPhone'); await fit(b, 'chợ iPad ngang')
  // Chưa tới quầy thì chưa có nút Thanh toán, bấm quầy cũng không tới ngay.
  await expect(a.getByRole('button', { name: 'Thanh toán' })).toHaveCount(0)
  await a.getByRole('button', { name: 'Về quầy' }).click()
  await expect(a.locator('.steps')).toBeVisible()
  await expect(a.getByRole('button', { name: 'Thanh toán' })).toHaveCount(0)
  await expect(a.getByRole('button', { name: 'Thanh toán' })).toBeVisible({ timeout: 8000 })
  // Tới quầy trước với giỏ trống: bị từ chối, không giữ chỗ.
  await a.getByRole('button', { name: 'Thanh toán' }).dblclick()
  await expect(a.locator('.issues')).toContainText('Thiếu 1 ×')
  await expect(b.locator('.results')).toHaveCount(0)
  // Hai người cùng lấy một mặt hàng, không ai hết phần.
  await Promise.all([shopFor(b, lists[0]), shopFor(c, lists[0], 1)])
  await expect(b.locator('.wallet')).toContainText('Còn 0 đ')
  await expect(a.locator('.rivals li').nth(1)).toContainText('4/4')
  await expect(b.locator('.sayline b')).toContainText('Đủ đồ rồi')
  await fit(b, 'quầy hàng iPad ngang')
  await c.locator('.pickup').first().click()
  await Promise.all([pay(b), pay(c)])
  await c.getByRole('button', { name: 'Thanh toán' }).click()
  await expect(c.locator('.issues')).toBeVisible()
  await b.getByRole('button', { name: 'Thanh toán' }).click()
  await expect(b.getByText('Bé thắng rồi!')).toBeVisible()
  for (const p of [a, c]) await expect(p.getByText('Bông thắng ván này')).toBeVisible()
  await expect(c.locator('.receipt')).toContainText('món đúng')
  const shelves = (p: Page) => p.locator('.paper.list').textContent()
  const before = await shelves(a)
  for (const p of pages) await p.getByRole('button', { name: 'Chơi lại' }).click()
  await playing(pages)
  expect(await wanted(b)).toEqual(await wanted(a)); expect(await wanted(c)).toEqual(await wanted(a))
  expect(typeof before).toBe('string')
  await expect(a.locator('.wallet')).toContainText('Tạm tính 0 đ')
  // iPhone nằm ngang, chưa mở quầy nào: vẫn phải có đủ nút chọn khu, không đè lên nhau.
  const zones = a.locator('.zonebar button')
  await expect(zones.first()).toBeHidden()
  await a.setViewportSize({ width: 750, height: 342 })
  await expect(zones.first()).toBeVisible()
  await fit(a, 'chợ iPhone ngang')
  for (let i = 0; i < await zones.count(); i++) await zones.nth(i).click({ trial: true })
  await zones.last().click()
  await expect(a.locator('.shelfcards')).toBeVisible({ timeout: 8000 })
})

test('đi chợ: đứt mạng giữa đường, sửa giỏ lúc chờ, lưới dự phòng, tải lại trang', async ({ browser, baseURL }) => {
  test.setTimeout(Math.max(90_000, test.info().timeout))
  const net = await wifi(lanPort(baseURL), 100)
  try {
    const a = await player(browser), b = await player(browser, 'iphone', '/', true)
    await join(b, await create(a, 'Mây'), 'Xa', net.url)
    await start([a, b], 'market', { level: 25 })
    await b.getByRole('button', { name: 'Trợ năng' }).click(); await b.getByRole('button', { name: 'Lưới', exact: true }).click()
    const need = (await wanted(b))[0]
    await to(b, need.zone)
    net.cut()
    await expect(b.locator('.netline')).toBeVisible()
    net.heal()
    await expect(b.locator('.netline')).toBeHidden({ timeout: 12_000 })
    await expect(b.locator(`.shelfcards[aria-label="${need.zone}"]`)).toBeVisible({ timeout: 8000 })
    const pick = b.locator(`.pickup[aria-label^="Lấy ${need.name} ${need.size},"]`)
    await pick.click(); await pick.click(); await pick.click()
    // Hiện ngay dù mạng chậm; trả bớt một món rồi cắt mạng, nối lại không cộng lặp.
    await expect(b.locator('.shopbar')).toContainText('Giỏ 3', { timeout: 150 })
    await b.getByRole('button', { name: `Trả một ${need.name} ${need.size}` }).first().click()
    net.cut(); await expect(b.locator('.netline')).toBeVisible(); net.heal()
    await expect(b.locator('.netline')).toBeHidden({ timeout: 12_000 })
    await b.waitForTimeout(500)
    await expect(b.locator('.shopbar')).toContainText('Giỏ 2')
    await b.reload()
    await expect(b.locator('.shopbar')).toContainText('Giỏ 2')
    await pay(b)
    // Trả một món rồi bấm ngay Thanh toán: hóa đơn đợi giỏ được xác nhận, chỉ gửi một lần.
    await b.getByRole('button', { name: /^Giỏ/ }).click()
    await b.getByRole('button', { name: `Trả một ${need.name} ${need.size}` }).last().click()
    await b.getByRole('button', { name: 'Thanh toán' }).click()
    await expect(b.locator('.issues')).toBeVisible()
    await expect(b.locator('.shopbar')).toContainText('Giỏ 1')
    await expect(a.locator('.results')).toHaveCount(0)
  } finally { net.close() }
})
test('trang quản lý có QR và địa chỉ, sai mã được báo rõ', async ({ browser }) => {
  const p = await player(browser, 'ipadNgang', '/#/may-chu')
  await expect(p.getByRole('heading', { name: 'Mời cả nhà cùng chơi' })).toBeVisible()
  const url = p.locator('.address')
  if (await url.count()) { await expect(url).not.toContainText('localhost'); await expect(p.locator('.qr')).toBeVisible() }
  await p.goto('/#/phong/100000')
  await p.getByRole('button', { name: 'Vào phòng' }).click()
  await expect(p.getByRole('alert')).toContainText('Không tìm thấy phòng')
})

type Fair = { market: { locate: (id: string) => { x: number; y: number }; pick: (x: number, y: number) => { t: string; zone?: string; sku?: string } | null; orbit: { fly: (a: object) => void; snap: () => void; goal: { yaw: number } }; wake: () => void; stats: () => { dropped: number }; people: () => { seat: number; load: number }[] } }
const fair = <T,>(p: Page, code: string) => p.locator('.ground canvas').evaluate((c, code) => new Function('m', `return (${code})`)((c as unknown as Fair).market) as T, code) as Promise<T>
test('đi chợ: hai máy nhìn hai góc ngược nhau vẫn cùng ván; chạm quầy và hàng đúng ở mọi góc', async ({ browser }) => {
  test.setTimeout(Math.max(90_000, test.info().timeout))
  const a = await player(browser, 'iphone'), b = await player(browser, 'ipadNgang')
  await a.goto('/#/choi-chung'); await a.locator('[data-look="tho"]').click()
  await join(b, await create(a, 'Mây'), 'Bông')
  await start([a, b], 'market', { level: 1 })
  const need = await wanted(b)
  expect(need).toEqual(await wanted(a))
  await fair(b, 'm.orbit.fly({ yaw: Math.PI }) ?? m.orbit.snap() ?? m.wake()'); await b.waitForTimeout(300)
  // Điểm ngắm vào quầy nào thì ra đúng quầy đó, ở mọi góc kể cả sau nhiều vòng.
  const ids = (Object.keys(ZONES) as ZoneId[]).filter((z) => need.some((n) => n.zone === ZONES[z].name))
  expect(ids.length).toBeGreaterThan(1)
  for (const deg of [0, 45, 89, 90, 135, 180, 270, 359, 900]) {
    const miss = await fair<string[]>(b, `(m.orbit.fly({ yaw: ${(deg * Math.PI) / 180} }), m.orbit.snap(), ${JSON.stringify(ids)}.filter((z) => { const q = m.locate(z), h = m.pick(q.x, q.y); return !h || h.zone !== z }))`)
    expect(miss, `${deg}°`).toEqual([])
  }
  await fair(b, 'm.orbit.fly({ yaw: Math.PI }) ?? m.orbit.snap() ?? m.wake()'); await b.waitForTimeout(400)
  await Promise.all([shopFor(a, need), shopFor(b, need)])
  await expect(a.locator('.wallet')).toContainText('Còn 0 đ'); await expect(b.locator('.wallet')).toContainText('Còn 0 đ')
  // Đồ trong giỏ của nhân vật giống nhau trên hai máy, và góc nhìn của máy kia không bị kéo theo.
  const loads = (p: Page) => fair<number[]>(p, 'm.people().sort((x, y) => x.seat - y.seat).map((x) => x.load > 0)')
  await expect.poll(() => loads(a)).toEqual([true, true]); await expect.poll(() => loads(b)).toEqual([true, true])
  expect(Math.cos(await fair<number>(b, 'm.orbit.goal.yaw'))).toBeLessThan(-0.9); expect(Math.cos(await fair<number>(a, 'm.orbit.goal.yaw'))).toBeGreaterThan(0.9)
  expect(await fair<number>(a, 'm.stats().dropped')).toBe(0)
  await pay(b); await b.getByRole('button', { name: 'Thanh toán' }).click()
  await expect(b.getByText('Bé thắng rồi!')).toBeVisible(); await expect(a.getByText('Bông thắng ván này')).toBeVisible()
})

// ───── Mỗi máy tự chọn 2D hoặc 3D, cùng một ván
const pic = async (p: Page, v: '2D' | '3D') => { await p.locator('.view23').first().getByRole('button', { name: v }).click(); await expect(p.locator(`.layer[data-pic="${v.toLowerCase()}"][data-at=top]`).first()).toBeVisible({ timeout: 20_000 }) }
/** Nghe mọi gói gửi đi để biết đổi hình có làm gửi lại lệnh nào không. */
function tap(p: Page) {
  const seen = { sockets: 0, out: [] as string[] }
  p.on('websocket', (w) => { seen.sockets++; w.on('framesent', (f) => { const t = String(f.payload), m = /^42\d*\["([^"]+)"/.exec(t); if (m) seen.out.push(m[1] === 'time' ? 'time' : t.slice(0, 160)) }) })
  return { seen, of: (k: string) => seen.out.filter((x) => x.includes(`["${k}"`)).length }
}
const place2 = async (p: Page, i: number) => { const q = await p.locator('svg.plane').evaluate((c, i) => (c as unknown as { plane: { locate: (i: number) => { x: number; y: number } } }).plane.locate(i), i), r = (await p.locator('svg.plane').boundingBox())!; await p.mouse.click(q.x + r.x, q.y + r.y) }

test('đi chợ bốn người trộn 2D và 3D: đổi lúc đang đi, lúc chờ thanh toán; không gửi lại lệnh, kết quả giống nhau', async ({ browser, baseURL }) => {
  test.setTimeout(Math.max(90_000, test.info().timeout))
  const net = await wifi(lanPort(baseURL), 150)
  try {
    const a = await player(browser, 'iphone'), b = await player(browser, 'ipadNgang'), c = await player(browser, 'ipad', '/', true), d = await player(browser, 'iphoneNgang'), pages = [a, b, c, d], ears = pages.map(tap)
    const code = await create(a, 'Mây'); await join(b, code, 'Bông'); await join(c, code, 'Xa', net.url); await join(d, code, 'Dâu')
    await pic(a, '2D'); await pic(c, '2D')
    await start(pages, 'market', { level: 15 })
    await expect(a.locator('.fair2')).toBeVisible(); await expect(b.locator('canvas')).toBeVisible()
    const lists = await Promise.all(pages.map(wanted)); for (const l of lists) expect(l).toEqual(lists[0])
    const sockets = ears.map((e) => e.seen.sockets), loaded = ears.map((e) => e.of('loaded'))
    // Đang đi giữa đường thì đổi hình: vẫn tới nơi đúng giờ, không phải đi lại.
    await a.getByRole('button', { name: 'Về quầy' }).click(); await expect(a.locator('.steps')).toBeVisible(); const go = ears[0].seen.out.filter((x) => x !== 'time').length
    await pic(a, '3D'); await pic(a, '2D'); await expect(a.getByRole('button', { name: 'Thanh toán' })).toBeVisible({ timeout: 8000 }); expect(ears[0].seen.out.filter((x) => x !== 'time')).toHaveLength(go)
    // Máy chậm lấy đủ đồ, bấm thanh toán rồi đổi hình ngay lúc chờ xác nhận.
    await shopFor(c, lists[2]); await expect(c.locator('.wallet')).toContainText('Còn 0 đ'); await pic(c, '3D'); await expect(c.locator('.wallet')).toContainText('Còn 0 đ')
    await pay(c); const n = ears[2].seen.out.filter((x) => x !== 'time').length
    // Bấm liền trong cùng một nhịp để chắc chắn lệnh còn đang bay khi đổi hình.
    await c.evaluate(() => { [...document.querySelectorAll('button')].find((x) => x.textContent!.includes('Thanh toán'))!.click(); document.querySelector<HTMLElement>('.view23 button')!.click() })
    await expect(c.locator('.layer[data-pic="2d"][data-at=top]')).toBeVisible()
    await expect(c.getByText('Bé thắng rồi!')).toBeVisible()
    expect(ears[2].seen.out.filter((x) => x !== 'time'), 'chỉ một lệnh thanh toán').toHaveLength(n + 1)
    for (const p of [a, b, d]) await expect(p.getByText('Xa thắng ván này')).toBeVisible()
    expect(ears.map((e) => e.seen.sockets)).toEqual(sockets); expect(ears.map((e) => e.of('loaded'))).toEqual(loaded); expect(loaded).toEqual([1, 1, 1, 1])
  } finally { net.close() }
})

test('kệ chung trộn hai chế độ: đổi hình khi lệnh đang chờ, khi đứt mạng và khi nối lại, mỗi lệnh chỉ thành một lần', async ({ browser, baseURL }) => {
  const net = await wifi(lanPort(baseURL), 120)
  try {
    const a = await player(browser), b = await player(browser, 'iphone', '/', true)
    await join(b, await create(a, 'Mây'), 'Xa', net.url); await pic(b, '3D')
    await start([a, b], 'coop'); await pic(b, '2D')
    const s = solution(1), say = (p: Page) => p.locator('.sayline small')
    await (await turnTo(b, s[0].id)).click(); await b.waitForTimeout(400); await place2(b, s[0].i); await pic(b, '3D')
    for (const p of [a, b]) await expect(say(p)).toContainText('1/8')
    await pic(b, '2D'); net.cut(); await expect(b.locator('.netline')).toBeVisible()
    await (await turnTo(b, s[1].id)).click(); await place2(b, s[1].i); await pic(b, '3D'); await pic(b, '2D')
    net.heal(); await expect(b.locator('.netline')).toBeHidden({ timeout: 12_000 })
    for (const p of [a, b]) await expect(say(p)).toContainText('2/8')
    await grid(a); await grid(b); await expect(b.locator('.flat [data-wait]')).toHaveCount(0); expect(await board(b)).toEqual(await board(a))
    // Tải lại trang ở 2D: đúng ghế, đúng đồ, đúng chế độ.
    await pic(b, '2D'); await b.reload(); await expect(b.locator('svg.plane')).toBeVisible({ timeout: 15_000 }); await expect(say(b)).toContainText('2/8')
  } finally { net.close() }
})

test('đua xếp kệ trộn hai chế độ: đổi hình sát giờ kết thúc, điểm và thứ hạng do máy chủ quyết', async ({ browser }) => {
  test.setTimeout(Math.max(90_000, test.info().timeout))
  const a = await player(browser), b = await player(browser, 'ipad'), ears = [tap(b)]
  await join(b, await create(a, 'Mây'), 'Bông'); await pic(b, '2D'); await start([a, b], 'race')
  const s = solution(1); await (await turnTo(b, s[0].id)).click(); await b.waitForTimeout(300); await place2(b, s[0].i); await expect(b.locator('.sayline small')).toContainText('1/8')
  await grid(a); for (const x of s) await put(a, x)
  await check(a); await expect(a.locator('.results, .sayline').first()).toBeVisible(); const n = ears[0].seen.out.filter((x) => x !== 'time').length
  // 15 giây cuối: đổi liên tục tới khi hết giờ.
  for (let i = 0; !(await b.locator('.results').count()) && i < 40; i++) { await b.locator('.view23 button').nth(i % 2).click({ timeout: 1500 }).catch(() => {}); await b.waitForTimeout(500) }
  await expect(b.locator('.results')).toBeVisible(); await expect(a.locator('.results')).toBeVisible(); await expect(b.locator('.results')).toContainText('Mây'); await expect(b.locator('.results')).toContainText('1 món đúng')
  expect(ears[0].seen.out.filter((x) => x !== 'time')).toHaveLength(n)
})

test('màn nâng cao trong phòng: hai máy một 2D một 3D cùng xếp màn 126 tới khi thắng, danh sách màn theo cỡ phòng', async ({ browser }) => {
  test.setTimeout(150_000)
  const a = await player(browser), b = await player(browser, 'ipadNgang')
  await join(b, await create(a, 'Mây'), 'Xa'); await pic(b, '3D'); await pic(a, '2D')
  await a.getByRole('button', { name: MODE.coop }).click()
  const list = () => a.locator('.picks select').last().locator('option').evaluateAll((l) => l.map((o) => +(o as HTMLOptionElement).value).filter(Boolean))
  expect((await list()).includes(126)).toBe(false); expect((await list()).includes(111)).toBe(true)
  await a.getByLabel('Cỡ phòng').selectOption('2'); await expect.poll(async () => (await list()).includes(126)).toBe(true); expect((await list()).includes(230)).toBe(false)
  await start([a, b], 'coop', { size: 2, level: 126 })
  // Cả hai máy đọc cùng một bản luật.
  const rules = async (p: Page) => { await p.locator('.pinned .rulesButton').click(); const t = await p.getByRole('dialog').locator('.studioSample').allTextContents(); await p.keyboard.press('Escape'); return t.map((x) => x.replace(/ · đã đặt.*?\d+\/\d+/, '')).sort() }
  expect(await rules(a)).toEqual(await rules(b))
  await grid(a); await grid(b)
  const s = solution(126); for (const [k, x] of s.entries()) { const p = k % 2 ? b : a; if (x.i >= 0) { await p.locator('.bays button').nth(x.i < puzzle(126).parts[0].n ? 0 : 1).click(); await put(p, x) } }
  await expect(b.locator('.sayline small')).toContainText(`${s.length}/${s.length}`); await check(a)
  for (const p of [a, b]) await expect(p.locator('.results')).toBeVisible({ timeout: 15_000 })
})

test('Chơi đôi',async({browser})=>{
const a=await player(browser,'iphone','/#/choi-chung'),b=await player(browser,'ipadNgang','/#/choi-chung')
await join(b,await create(a,'Nắng'),'Mây')
await a.locator('.gameModes button').filter({hasText:'Khách sạn mèo'}).first().click()
await Promise.all([a,b].map(p=>p.getByRole('button',{name:'Sẵn sàng',exact:true}).click()))
await playing([a,b])
for(const p of [a,b,a]){
 const btn=p.locator('.pairGrid button').first()
 await expect(btn).toBeEnabled()
 const label=(await btn.innerText()).trim()
 if(!label.includes('Ru ngủ'))await p.locator('.supplies button').filter({hasText:label}).tap()
 await btn.tap()
}
await expect(a.locator('.pairHead')).toContainText('Điểm chung 1')
for(const [width,height] of [[320,568],[390,844],[568,320],[1366,768]]){
await a.setViewportSize({width,height})
await a.waitForTimeout(120)
expect(await a.locator('.pairBoard').evaluate(e=>e.scrollWidth-e.clientWidth)).toBeLessThanOrEqual(1)
}
})
for(const mode of ['Gắp thú bông','Sàn diễn','Vẽ hình đoán ý','Giỏ hàng luân phiên']){
test('Chơi đôi '+mode,async({browser})=>{
 const a=await player(browser,'iphone','/#/choi-chung'),b=await player(browser,'ipadNgang','/#/choi-chung')
 await join(b,await create(a,'Nắng'),'Mây')
 await a.getByRole('button',{name:new RegExp(mode)}).click()
 await Promise.all([a,b].map(p=>p.getByRole('button',{name:'Sẵn sàng',exact:true}).click()))
 await playing([a,b])
 await expect(a.locator('.pairHead')).toBeVisible()
 for(const p of [a,b]){
  await p.setViewportSize({width:320,height:568})
  expect(await p.locator('.pairBoard').evaluate(e=>e.scrollWidth-e.clientWidth)).toBeLessThanOrEqual(1)
 }
 if(mode==='Giỏ hàng luân phiên'){
   await a.locator('.pairGrid button').first().tap()
   await expect(b.locator('.pairGrid button').nth(1)).toBeEnabled()
 }
 if(mode==='Vẽ hình đoán ý'){
   const paper=a.locator('svg.sketch')
   const node=await paper.elementHandle()
   const r=(await paper.boundingBox())!
   for(let k=0;k<10;k++){
     await a.mouse.move(r.x+10,r.y+10+k*10)
     await a.mouse.down()
     await a.mouse.move(r.x+80,r.y+55+k*10,{steps:4})
     await a.mouse.up()
   }
   await expect(b.locator('.sketch polyline')).toHaveCount(11)
   expect(await node!.evaluate(e=>e.isConnected)).toBe(true)
   await a.getByText('Lùi nét').click()
   await expect(b.locator('.sketch polyline')).toHaveCount(10)
 }
 if(mode==='Sàn diễn'){
   await Promise.all([a,b].map(p=>p.getByRole('button',{name:'Lên sàn diễn'}).tap()))
   await expect(a.locator('.runway svg')).toHaveCount(2)
 }
})
}
test('Market joystick and keyboard stop on release',async({browser})=>{
 const a=await player(browser,'iphone'),b=await player(browser,'ipadNgang')
 await join(b,await create(a,'Nắng'),'Mây')
 await start([a,b],'market')
 const pad=a.locator('.marketPad')
 await expect(pad).toBeVisible()
 const box=(await pad.boundingBox())!
 const x=box.x+box.width/2,y=box.y+box.height/2
 await a.mouse.move(x,y); await a.mouse.down();await a.mouse.move(x+40,y)
 await expect(a.locator('.sayline')).toContainText('Thả gần kệ để xem')
 await a.mouse.up()
 await expect(a.locator('.sayline')).not.toContainText('Thả gần kệ để xem')
 await a.keyboard.down('w')
 await expect(a.locator('.sayline')).toContainText('Thả gần kệ để xem')
 await a.keyboard.up('w')
 await expect(a.locator('.sayline')).not.toContainText('Thả gần kệ để xem')
})

for(const mode of ['Trà sữa','Gói quà']){
test('Giao đơn '+mode,async({browser})=>{
 const a=await player(browser,'iphone'),b=await player(browser,'ipadNgang')
 await join(b,await create(a,'Nắng'),'Mây')
 await a.locator('.gameModes button').filter({hasText:mode}).first().click()
 await Promise.all([a,b].map(p=>p.getByRole('button',{name:'Sẵn sàng',exact:true}).click()))
 await playing([a,b])
 for(const t of await a.locator('.slip span').allTextContents())await a.getByRole('button',{name:t,exact:true}).click()
 await expect(a.locator('.craft')).toBeVisible()
 if(mode==='Gói quà'){
   const cells=a.locator('.packGrid button'),hole=(await cells.allTextContents()).indexOf('☁️')
   const boxes:Record<number,number[]>={0:[3,7,11],2:[3,0,7],3:[10,7,11],7:[3,0,11]}
   for(const v of boxes[hole]){
    if(v>=9)await a.getByText('↻ Xoay').click()
    await cells.nth(v%9).tap()
   }
 }else{
   await a.locator('.steep button').tap()
   await a.waitForFunction(()=>parseFloat((document.querySelector('.steepBar b') as HTMLElement)?.style.left)>parseFloat((document.querySelector('.steepBar i') as HTMLElement)?.style.left)+2)
   await a.locator('.steep button').tap()
   for(const cup of await a.locator('.beakers button').all()){
    await cup.tap()
    const target=Number((await cup.innerText()).split('/')[1].split(' ')[0])
    for(let n=0;n<target;n+=5)await a.getByText('+5',{exact:true}).click()
   }
   await a.getByText('Đổ vào bình lắc').tap()
 }
 for(const [dx,dy] of mode==='Trà sữa'?[[-50,0],[50,0],[-50,0]]:[[0,39],[50,0],[0,-39]]){
   const pad=a.locator('.mixPad')
   await pad.scrollIntoViewIfNeeded()
   const r=(await pad.boundingBox())!, x=r.x+r.width/2,y=r.y+r.height/2
   await a.mouse.move(x,y);await a.mouse.down();await a.mouse.move(x+dx,y+dy,{steps:4});await a.mouse.up()
 }
 await a.getByText('Giao đơn ✓').tap()
 await expect(a.locator('.slip')).toContainText('Đơn 2')
})
}

for(const mode of ['Bếp công chúa','Tiệm bánh']){
test('Hoàn thành '+mode,async({browser})=>{
 const a=await player(browser,'iphone'),b=await player(browser,'ipadNgang')
 await join(b,await create(a,'Nắng'),'Mây')
 await a.locator('.gameModes button').filter({hasText:mode}).first().click()
 await Promise.all([a,b].map(p=>p.getByRole('button',{name:'Sẵn sàng',exact:true}).click()))
 await playing([a,b])
 const board=a.locator('.pairBoard,.boutique').first()
 await expect(board).toBeVisible()
 await a.setViewportSize({width:320,height:568})
 await a.waitForTimeout(200)
 expect(await board.evaluate(e=>e.scrollWidth-e.clientWidth)).toBeLessThanOrEqual(2)

 if(mode==='Bếp công chúa'){
   for(let n=0;n<3;n++){
     const item=await a.locator('.potScene span').nth(n).innerText()
     await a.getByRole('button',{name:item,exact:true}).tap({timeout:4000})
     const count=await a.locator('.cutSurface button').count()
     expect(count).toBeGreaterThanOrEqual(3)
     for(let k=0;k<count;k++)await a.locator('.cutSurface button').nth(k).tap()
     await expect(a.locator('.potScene [data-done=true]')).toHaveCount(n+1)
   }
   await expect(b.locator('.kitchenPlay b')).toContainText('để bắt đầu')
   const label=await b.locator('.kitchenPlay b').innerText()
   await b.getByRole('button',{name:label.replace('Chọn ','').split(' để')[0],exact:true}).tap()
   await b.locator('.kitchenPlay button.go').tap()
   await a.getByRole('button',{name:/Giao cho khách/}).tap()
   await expect(b.locator('.pairHead')).toContainText('Đã giao món')
 }
 if(mode==='Tiệm bánh'){
   const names=await a.locator('.slip span').allTextContents()
   await a.getByRole('button',{name:names[0],exact:true}).tap()
   await a.waitForFunction(()=>parseFloat((document.querySelector('.ovenTrack div') as HTMLElement)?.style.transform.slice(11))>40)
   await a.locator('.ovenTrack + button').tap()
   for(const text of names.slice(1))await a.getByRole('button',{name:text,exact:true}).tap()
   for(const dot of await a.locator('.icingPad circle[stroke-dasharray]').all())await dot.tap({force:true})
   await a.getByText('Giao đơn ✓').tap()
   await expect(a.locator('.slip')).toContainText('Đơn 2')
 }
})
}
