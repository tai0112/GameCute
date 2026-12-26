import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// base tương đối để chạy được cả ở thư mục con trên Nginx.
export default defineConfig({ base: './', plugins: [react()] })
