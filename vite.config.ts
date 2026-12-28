import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Khi phát triển, chạy thêm npm run lan:start để thử chơi mạng qua npm run dev.
const LAN = 'http://localhost:4319'

// base tương đối để chạy được cả ở thư mục con trên Nginx.
export default defineConfig({
  base: './', plugins: [react()],
  // Bản xem thử phải giống bản tĩnh phát hành: không nối tới dịch vụ LAN.
  preview: { proxy: {} },
  server: { proxy: { '/api/lan': LAN, '/socket.io': { target: LAN, ws: true } } },
})
