import { defineConfig } from 'vite'

// Gói dịch vụ LAN riêng, không trộn vào dist/ để bản tĩnh vẫn phát hành như cũ.
export default defineConfig({ publicDir: false, build: { ssr: 'server/main.ts', outDir: 'dist-server', target: 'node22', emptyOutDir: true } })
