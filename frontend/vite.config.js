import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

const fromHere = (path) => fileURLToPath(new URL(path, import.meta.url))

// Without these groups the browser would ask for more than thirty tiny files, and it fetches only six at a time.
// Pages stay separate files. A file belongs to the first group that matches, together with everything it imports.
// So "parts" comes before "data" and "forms", which the public pages never download.
const isData = /@tanstack|lib[\\/](queries|live|messages|useLiveUpdates|share-place)\.js|DataLayout|RequireRole/
const isForm = /node_modules[\\/]zod[\\/]|shared[\\/]schemas|lib[\\/](useForm|finished)|PasswordCard/
const isPart = /src[\\/](components|lib|layouts[\\/]SkipLink)|lucide-react|shared[\\/]/
// The two maps share their base and Leaflet. Only a page with a map downloads them.
const isMap = /node_modules[\\/]leaflet|lib[\\/]map-base|styles[\\/]map\.css/
const groups = [
  { name: 'react', test: /node_modules[\\/](react|react-dom|react-router|scheduler|cookie)[\\/]|preload-helper|rolldown.runtime/, priority: 4 },
  { name: 'map', test: isMap, priority: 5 },
  { name: 'parts', test: (file) => isPart.test(file) && !isMap.test(file) && !isData.test(file) && !isForm.test(file), minShareCount: 2, priority: 3 },
  { name: 'data', test: isData, priority: 2 },
  { name: 'forms', test: isForm, priority: 1 },
]

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: { alias: { '@shared': fromHere('../shared') } },
  build: { rolldownOptions: { output: { codeSplitting: { groups } } } },
  server: {
    port: 5180,
    strictPort: true,
    fs: { allow: [fromHere('..')] },
    // changeOrigin stays false, so the backend sees the same address as the browser.
    proxy: { '/api': { target: 'http://localhost:3000', changeOrigin: false, ws: true }, '/uploads': 'http://localhost:3000' },
  },
})
