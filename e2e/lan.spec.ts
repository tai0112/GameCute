import { connect, createServer, type AddressInfo, type Socket } from 'node:net'
import { expect, test, type Browser, type BrowserContext, type Page } from '@playwright/test'
import { COSMETIC } from '../src/data/cosmetics'
import { itemsOf, puzzle, type Mode } from '../shared/protocol'

const MODE: Record<Mode, RegExp> = { coop: /Chung một kệ/, free: /Trang trí tự do/, race: /Đua xếp kệ/, blitz: /Đua 90 giây/ }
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
async function start(pages: Page[], mode: Mode, { size = 1, level = 1 } = {}) {
  await pages[0].getByRole('button', { name: MODE[mode] }).click()
  if (size > 1) await pages[0].getByLabel('Cỡ phòng').selectOption(String(size))
  if (mode !== 'free' && level !== 1) await pages[0].locator('.picks select').nth(1).selectOption(String(level))
  for (const p of pages) { await expect(p.getByRole('button', { name: MODE[mode] })).toHaveAttribute('aria-pressed', 'true'); if (level !== 1 || size > 1) await expect(p.getByLabel('Cỡ phòng')).toHaveValue(String(size)) }
  await Promise.all(pages.map((p) => p.getByRole('button', { name: 'Sẵn sàng', exact: true }).click()))
  await playing(pages)
}
const playing = (pages: Page[]) => Promise.all(pages.map(async (p) => { await expect(p.locator('.studio.net')).toBeVisible(); await expect(p.locator('.results')).toHaveCount(0); await expect(p.locator('.count3')).toHaveCount(0, { timeout: 25_000 }) }))
const grid = (p: Page) => p.getByRole('button', { name: 'Lưới', exact: true }).click()
const good = (p: Page, id: string) => p.locator('.net footer').getByRole('button', { name: COSMETIC.get(id)!.name, exact: true })
/** Lời giải theo lưới: mỗi món một ô. */
function solution(level: number) {
  const g = puzzle(level), board = Array<string | null>(g.target.length).fill(null)
  return itemsOf(level).map((id) => { const i = board.findIndex((v, i) => !v && g.fits(i, id)); board[i] = id; return { id, i } })
}
async function put(p: Page, s: { id: string; i: number }) { await good(p, s.id).click(); await p.locator(`.flat [data-i="${s.i}"]`).click(); await expect(p.locator(`.flat [data-i="${s.i}"] svg`)).toBeVisible() }
const board = (p: Page) => p.locator('.flat [data-i]').evaluateAll((l) => l.map((x) => x.getAttribute('title')))
const spot = (p: Page, i: number) => p.locator('canvas').evaluate((c, i) => { const at = (c as unknown as { locate: (i: number) => { x: number; y: number } | null }).locate(i), r = c.getBoundingClientRect(); return at && { x: at.x + r.x, y: at.y + r.y } }, i)
async function drag(p: Page, id: string, i: number) {
  await good(p, id).scrollIntoViewIfNeeded()
  const a = (await good(p, id).boundingBox())!, to = (await spot(p, i))!
  await p.mouse.move(a.x + a.width / 2, a.y + a.height / 2); await p.mouse.down()
  await p.mouse.move(a.x + a.width / 2 - 15, a.y - 20, { steps: 3 })
  await expect(p.locator('.floatingItem')).toBeVisible()
  await p.mouse.move(to.x, to.y, { steps: 6 }); await p.mouse.up()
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
  await expect(a.locator('.sayline small')).toContainText('1/12')
  await expect(b.locator('.sayline small')).toContainText('1/12')
  await expect(b.locator('.pawmark')).toBeVisible()
  await good(b, s[1].id).click()
  const at = (await spot(b, s[1].i))!
  await b.mouse.click(at.x, at.y)
  await expect(a.locator('.sayline small')).toContainText('2/12')
  // Sai ô thì báo cần gì và món còn trong giỏ.
  await good(b, s[2].id).click()
  const wrong = puzzle(1).target.findIndex((_, i) => !puzzle(1).fits(i, s[2].id) && i !== s[0].i && i !== s[1].i), no = (await spot(b, wrong))!
  await b.mouse.click(no.x, no.y)
  await expect(b.locator('.sayline b')).toContainText('Ô này cần')
  await b.getByLabel('Gửi tim cho cả phòng').click()
  await expect(a.locator('.love')).toBeVisible()
  await grid(a); await grid(b)
  await Promise.all([a, b].map(async (p, n) => { for (const x of s.slice(2).filter((_, i) => i % 2 === n)) await put(p, x) }))
  for (const p of [a, b]) await expect(p.getByText('Cả nhóm xếp xong rồi!')).toBeVisible()
  expect(await board(a)).toEqual(await board(b))
  await a.getByRole('button', { name: 'Chơi lại' }).click(); await b.getByRole('button', { name: 'Chơi lại' }).click()
  await playing([a, b])
  await expect(b.locator('.sayline small')).toContainText('0/12')
  // Chơi mạng không chạm vào bản lưu cá nhân.
  await a.getByLabel('Rời phòng').click(); await a.getByRole('dialog').getByRole('button', { name: 'Rời phòng' }).click()
  await a.goto('/#/studio')
  await expect(a.locator('.studio strong')).toContainText('0/12')
})

test('bốn bạn trang trí 72 ô: tranh ô, đổi chỗ, cất, chủ phòng hoàn tất', async ({ browser }) => {
  const pages = await Promise.all((['ipad', 'iphone', 'ipadNgang', 'iphoneNgang'] as const).map((d) => player(browser, d)))
  const code = await create(pages[0], 'Một')
  for (const [i, p] of pages.slice(1).entries()) await join(p, code, ['Hai', 'Ba', 'Bốn'][i])
  await start(pages, 'free', { size: 3 })
  await Promise.all(pages.map(grid))
  const ids = [...COSMETIC.keys()]
  // Cả bốn cùng nhắm một ô.
  await Promise.all(pages.map((p, n) => good(p, ids[n]).click()))
  await Promise.all(pages.map((p) => p.locator('.flat [data-i="40"]').click()))
  for (const p of pages) await expect(p.locator('.sayline small')).toContainText('1/72')
  await Promise.all(pages.map(async (p, n) => { for (let k = 0; k < 5; k++) await put(p, { id: ids[10 + n * 6 + k], i: n * 6 + k }) }))
  for (const p of pages) await expect(p.locator('.sayline small')).toContainText('21/72')
  const [, b] = pages
  await b.locator('.flat [data-i="0"]').click(); await b.locator('.flat [data-i="1"]').click()
  await expect(b.locator('.flat [data-i="0"]')).toHaveAttribute('title', COSMETIC.get(ids[11])!.name)
  await b.locator('.flat [data-i="2"]').click(); await b.getByRole('button', { name: 'Cất đi' }).click()
  for (const p of pages) await expect(p.locator('.sayline small')).toContainText('20/72')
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
  await expect(a.locator('.rivals li').nth(1)).toContainText('1/12')
  await expect(a.locator('.flat svg')).toHaveCount(0)
  for (const x of s) await put(a, x)
  await expect(a.getByText('Bạn về đích rồi!')).toBeVisible()
  await expect(b.locator('.timer[data-hurry]')).toBeVisible()
  await expect(b.getByText('Nhanh thắng ván này')).toBeVisible({ timeout: 17_000 })
  await expect(a.getByText('Bạn thắng rồi!')).toBeVisible()
  await expect(a.locator('.results li').nth(1)).toContainText('1 món')
  await expect(a.locator('.record')).toContainText('Kỷ lục mới')
  await a.getByRole('button', { name: 'Đổi màn' }).click()
  for (const p of [a, b]) await expect(p.locator('.bigcode')).toBeVisible()
})

test('đua 90 giây: đầy kệ thì sang kệ mới, giữ điểm; tải lại trang vẫn đúng ghế', async ({ browser }) => {
  const a = await player(browser, 'iphone'), b = await player(browser, 'ipadNgang')
  await join(b, await create(a, 'Mây'), 'Bông')
  await start([a, b], 'blitz')
  await grid(a)
  for (const x of solution(1)) { await good(a, x.id).click(); await a.locator(`.flat [data-i="${x.i}"]`).click() }
  await expect(a.locator('.sayline b')).toContainText('Kệ số 2')
  await expect(b.locator('.rivals li').first()).toContainText('12')
  await a.reload()
  await expect(a.locator('.rivals li').first()).toContainText('12')
  await expect(a.locator('.sayline small')).toContainText('0/')
  await expect(a.locator('canvas')).toBeVisible()
})

test('Wi-Fi chậm rồi đứt: hiện món ngay, nối lại không đặt trùng, hai máy giống nhau', async ({ browser, baseURL }) => {
  const net = await wifi(lanPort(baseURL), 120)
  try {
    const a = await player(browser), b = await player(browser, 'iphone', '/', true)
    await join(b, await create(a, 'Mây'), 'Xa', net.url)
    await start([a, b], 'coop')
    await grid(a); await grid(b)
    const s = solution(1)
    await good(b, s[0].id).click(); await b.locator(`.flat [data-i="${s[0].i}"]`).click()
    // Khứ hồi ít nhất 240 ms, nhưng món phải hiện ngay ở trạng thái chờ.
    await expect(b.locator(`.flat [data-i="${s[0].i}"][data-wait]`)).toBeVisible({ timeout: 200 })
    await expect(b.locator('.flat [data-wait]')).toHaveCount(0)
    net.cut()
    await expect(b.locator('.netline')).toBeVisible()
    await expect(a.locator('.rivals li[data-off]')).toBeVisible()
    await good(b, s[1].id).click(); await b.locator(`.flat [data-i="${s[1].i}"]`).click()
    await expect(b.locator(`.flat [data-i="${s[1].i}"][data-wait]`)).toBeVisible()
    await put(a, s[2])
    net.heal()
    await expect(b.locator('.netline')).toBeHidden({ timeout: 12_000 })
    for (const p of [a, b]) await expect(p.locator('.sayline small')).toContainText('3/12')
    await expect(b.locator('.flat [data-wait]')).toHaveCount(0)
    expect(await board(b)).toEqual(await board(a))
  } finally { net.close() }
})

test('xoay máy, mất WebGL, chủ phòng rời: vẫn ở nguyên trong ván', async ({ browser }) => {
  const a = await player(browser), b = await player(browser, 'ipad')
  await join(b, await create(a, 'Chủ'), 'Khách')
  await start([a, b], 'coop', { size: 2, level: 40 })
  const s = solution(40)
  await good(b, s[0].id).click()
  await b.getByRole('button', { name: 'Kệ 2' }).click()
  await b.setViewportSize({ width: 1180, height: 746 })
  await expect(b.getByRole('button', { name: /Kệ 2/ })).toHaveAttribute('aria-pressed', 'true')
  await expect(good(b, s[0].id)).toHaveAttribute('aria-pressed', 'true')
  await b.locator('canvas').evaluate((c) => { (c as HTMLCanvasElement).getContext('webgl2')!.getExtension('WEBGL_lose_context')!.loseContext() })
  await expect(b.locator('.flat')).toBeVisible({ timeout: 6000 })
  await put(b, s[0])
  await expect(a.locator('.sayline small')).toContainText('1/')
  await a.getByLabel('Rời phòng').click(); await a.getByRole('dialog').getByRole('button', { name: 'Rời phòng' }).click()
  await b.getByLabel('Tùy chọn và số đo').click()
  await expect(b.getByRole('button', { name: 'Kết thúc ván' })).toBeVisible()
})

test('mọi ô bấm được trên 3D, mèo không che, không tràn ngang, nút đủ 44 px', async ({ browser }) => {
  const a = await player(browser), b = await player(browser, 'ipad')
  await join(b, await create(a, 'Mây'), 'Bông')
  const fit = async (p: Page, where: string) => {
    expect(await p.evaluate(() => document.documentElement.scrollWidth - innerWidth), where).toBeLessThanOrEqual(0)
    const small = await p.evaluate(() => [...document.querySelectorAll('button, select, input:not([type=radio])')].filter((e) => { const r = e.getBoundingClientRect(); return r.width && (r.width < 43.5 || r.height < 43.5) }).map((e) => e.outerHTML.slice(0, 90)))
    expect(small, where).toEqual([])
  }
  await fit(a, 'phòng chờ')
  await start([a, b], 'free', { size: 3 })
  for (const [w, h] of [...Object.values(SCREEN), [360, 560], [507, 746]] as const) {
    await b.setViewportSize({ width: w, height: h })
    await b.waitForTimeout(700)
    await fit(b, `${w}x${h}`)
    const upper = b.getByRole('button', { name: 'Xem nửa dưới của kệ' }), zoom = await upper.isVisible()
    for (const part of zoom ? [0, 1] : [2]) {
      if (part === 1) { await upper.click(); await b.waitForTimeout(700) }
      const bad = await b.locator('canvas').evaluate((c, part) => {
        const k = c as unknown as { locate: (i: number) => { x: number; y: number } }, r = c.getBoundingClientRect(), out: string[] = []
        const list = Array.from({ length: 24 }, (_, i) => i).filter((i) => part === 2 || (part === 0 ? i < 12 : i >= 12))
        for (const i of list) { const p = k.locate(i), x = r.x + p.x, y = r.y + p.y; if (document.elementFromPoint(x, y) !== c) out.push(`${i}: ${document.elementFromPoint(x, y)?.className ?? 'ngoài màn'}`) }
        const w = k.locate(list[1]).x - k.locate(list[0]).x
        if (w < 43.5) out.push(`ô rộng ${w}`)
        return out
      }, part)
      expect(bad, `${w}x${h} phần ${part}`).toEqual([])
    }
    if (zoom) await b.getByRole('button', { name: 'Xem nửa trên của kệ' }).click()
  }
  // Chạm đúng ô cuối cùng, nơi gần Mochi nhất.
  await b.setViewportSize({ width: 820, height: 1106 }); await b.waitForTimeout(700)
  await b.locator('.net footer button').first().click()
  const at = (await spot(b, 23))!
  await b.mouse.click(at.x, at.y)
  await expect(a.locator('.sayline small')).toContainText('1/72')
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
