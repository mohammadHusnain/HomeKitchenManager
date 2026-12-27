import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

const fromHere = (path) => fileURLToPath(new URL(path, import.meta.url))

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: { alias: { '@shared': fromHere('../shared') } },
  server: {
    port: 5180,
    strictPort: true,
    fs: { allow: [fromHere('..')] },
    // changeOrigin stays false, so the backend sees the same address as the browser.
    proxy: { '/api': { target: 'http://localhost:3000', changeOrigin: false } },
  },
})
