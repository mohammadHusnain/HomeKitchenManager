import { fileURLToPath } from 'node:url'
import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

const fromHere = (path) => fileURLToPath(new URL(path, import.meta.url))

export default defineConfig(({ command, mode }) => {
  // Sample data must never reach real visitors.
  if (command === 'build' && loadEnv(mode, fromHere('.'), 'VITE_').VITE_USE_FIXTURES) {
    throw new Error('VITE_USE_FIXTURES is on. Switch it off before building.')
  }
  return {
    plugins: [react(), tailwindcss()],
    resolve: { alias: { '@shared': fromHere('../shared') } },
    server: {
      port: 5180,
      strictPort: true,
      fs: { allow: [fromHere('..')] },
      // changeOrigin stays false, so the backend sees the same address as the browser.
      proxy: { '/api': { target: 'http://localhost:3000', changeOrigin: false } },
    },
  }
})
