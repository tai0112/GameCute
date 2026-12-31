import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Khi phát triển, chạy thêm npm run lan:start để thử chơi mạng qua npm run dev.
const LAN = 'http://localhost:4319'

// base tương đối để chạy được cả ở thư mục con trên Nginx.
export default defineConfig({
  base: './', plugins: [react()],
  build: {
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            { name: 'react', test: /node_modules[\\/](react|react-dom|scheduler)[\\/]/, priority: 20 },
            { name: 'three', test: /node_modules[\\/]three[\\/]/, priority: 20 },
            { name: 'socketio', test: /node_modules[\\/](socket\.io-client|engine\.io-client|@socket\.io)[\\/]/, priority: 20 },
          ],
        },
      },
    },
  },
  // Bản xem thử phải giống bản tĩnh phát hành: không nối tới dịch vụ LAN.
  preview: { proxy: {} },
  server: { proxy: { '/api/lan': LAN, '/socket.io': { target: LAN, ws: true } } },
})
