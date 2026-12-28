import { spawn } from 'node:child_process'
import { existsSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { parseArgs } from 'node:util'
import qrcode from 'qrcode-generator'
import { addresses } from './address'
import { startHub } from './hub'

const PORT = 4319
const { values } = parseArgs({ options: { port: { type: 'string' }, ip: { type: 'string' }, open: { type: 'boolean' } }, strict: false, allowPositionals: true })
const wanted = Number(values.port ?? process.env.PORT)
const ip = typeof values.ip === 'string' ? values.ip : process.env.LAN_IP
const dist = join(dirname(fileURLToPath(import.meta.url)), '..', 'dist')

function terminalQr(text: string) {
  const q = qrcode(0, 'L')
  q.addData(text); q.make()
  const n = q.getModuleCount(), dark = (r: number, c: number) => r >= 0 && c >= 0 && r < n && c < n && q.isDark(r, c)
  let out = ''
  // Nền sáng, chấm tối, viền hai ô để máy ảnh đọc được trên cửa sổ lệnh nền đen.
  for (let r = -2; r < n + 2; r += 2) {
    let line = ''
    for (let c = -2; c < n + 2; c++) line += dark(r, c) ? (dark(r + 1, c) ? ' ' : '▄') : dark(r + 1, c) ? '▀' : '█'
    out += `   ${line}\n`
  }
  return out
}
async function start() {
  if (!existsSync(join(dist, 'index.html'))) throw new Error('Chưa có bản build. Bạn chạy "npm run lan" để game tự build trước nhé.')
  const first = wanted || PORT
  // Cổng tự chọn thì giữ đúng; cổng mặc định bận thì thử vài cổng kế tiếp.
  for (let port = first; port <= first + (wanted ? 0 : 9); port++) {
    try { return await startHub({ dist, port, ip }) } catch (e) {
      const code = (e as NodeJS.ErrnoException).code
      if (code !== 'EADDRINUSE' && code !== 'EACCES') throw e
      console.log(`Cổng ${port} đang được chương trình khác dùng.`)
    }
  }
  throw new Error('Không mở được cổng nào. Bạn thử: npm run lan -- --port 5000')
}
try {
  const hub = await start()
  const list = addresses()
  const best = ip ?? list[0]?.ip
  const home = `http://localhost:${hub.port}/#/may-chu`
  console.log('\n  bbisummer princes · Chơi chung qua Wi-Fi\n')
  if (best) {
    const url = `http://${best}:${hub.port}/`
    console.log(terminalQr(url))
    console.log(`  iPhone, iPad cùng Wi-Fi: quét mã trên hoặc mở  ${url}`)
  } else console.log('  Máy này chưa nối mạng nội bộ nào. Bạn nối Wi-Fi rồi chạy lại nhé.')
  console.log(`  Trang quản lý trên máy này:                    ${home}`)
  if (list.length > 1) {
    console.log('\n  Không vào được? Thử địa chỉ khác của máy này:')
    for (const a of list) console.log(`   ${a.ip === best ? '→' : ' '} http://${a.ip}:${hub.port}/   ${a.name} · ${a.note}`)
  }
  console.log('\n  Giữ cửa sổ này mở khi chơi. Nhấn Ctrl+C để dừng.\n')
  if (values.open) {
    const [cmd, args] = process.platform === 'win32' ? ['cmd', ['/c', 'start', '', home]] as const : process.platform === 'darwin' ? ['open', [home]] as const : ['xdg-open', [home]] as const
    spawn(cmd, [...args], { stdio: 'ignore', detached: true }).on('error', () => { /* Không mở được trình duyệt thì vẫn còn địa chỉ ở trên. */ }).unref()
  }
  const stop = () => { void hub.close().finally(() => process.exit(0)); setTimeout(() => process.exit(0), 1500).unref() }
  process.on('SIGINT', stop); process.on('SIGTERM', stop)
} catch (e) { console.error(`\n${(e as Error).message}\n`); process.exit(1) }
