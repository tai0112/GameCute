import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  use: { baseURL: 'http://localhost:4319', browserName: 'chromium' },
  projects: [
    { name: 'may-tinh', use: { viewport: { width: 1280, height: 760 } } },
    { name: 'dien-thoai', use: { viewport: { width: 360, height: 640 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 } },
  ],
  webServer: { command: 'npm run build && npx vite preview --port 4319 --strictPort', port: 4319, reuseExistingServer: false },
})
