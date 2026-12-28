import { defineConfig } from '@playwright/test'

// 4319 để dành cho npm run lan, nên kiểm thử dùng cổng riêng và chạy được cả khi đang mở phòng.
const STATIC = 4329, LAN = 4330
// Tắt loa khi thử tự động. WebKit không có cờ này nên trỏ âm thanh vào chỗ không tồn tại.
// GPU=1 dùng card đồ họa thật trên Linux; mặc định trình duyệt thử vẽ bằng CPU nên chậm hơn nhiều.
const gpu = process.env.GPU ? ['--enable-gpu', '--use-angle=vulkan', '--enable-features=Vulkan', '--ignore-gpu-blocklist'] : []
const chromium = { launchOptions: { args: ['--mute-audio', ...gpu] } }
const quiet = { ...(process.env as Record<string, string>), PULSE_SERVER: 'unix:/khong-co', PIPEWIRE_REMOTE: 'khong-co' }
const lan = { testMatch: 'lan.spec.ts', timeout: 60_000 }
export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  use: { baseURL: `http://localhost:${STATIC}`, browserName: 'chromium' },
  projects: [
    { name: 'may-tinh', testIgnore: 'lan.spec.ts', use: { ...chromium, viewport: { width: 1280, height: 760 } } },
    { name: 'dien-thoai', testIgnore: 'lan.spec.ts', use: { ...chromium, viewport: { width: 360, height: 640 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 } },
    { ...lan, name: 'lan-chromium', use: { ...chromium, baseURL: `http://localhost:${LAN}` } },
    // Bộ máy của Safari. Không thay cho việc thử trên iPhone và iPad thật.
    // Trên Linux WebKit vẽ bằng CPU nên bốn trang 3D cùng lúc chậm hơn máy thật nhiều; cho thêm thời gian chờ.
    { ...lan, timeout: 180_000, expect: { timeout: 20_000 }, name: 'lan-webkit', use: { baseURL: `http://localhost:${LAN}`, browserName: 'webkit', launchOptions: { executablePath: process.env.WEBKIT_PATH || undefined, env: quiet } } },
  ],
  webServer: [
    { command: `npm run build && npm run build:server && npx vite preview --port ${STATIC} --strictPort`, port: STATIC, reuseExistingServer: false },
    // Playwright mở lần lượt nên lúc này cả hai bản build đã sẵn sàng.
    { command: 'node dist-server/main.js', env: { PORT: String(LAN) }, port: LAN, reuseExistingServer: false },
  ],
})
