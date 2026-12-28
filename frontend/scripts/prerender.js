// Runs after "vite build". Writes the public pages as HTML files with their content inside.
import { readdir, readFile, rm, writeFile } from 'node:fs/promises'
import { brotliCompressSync } from 'node:zlib'

const dist = new URL('../dist/', import.meta.url)
const drawn = new URL('../dist-prerender/', import.meta.url)
const { pages, renderPage } = await import(new URL('prerender.js', drawn))

const template = await readFile(new URL('index.html', dist), 'utf8')

// All other pages start empty. They need the data code at once. The heading font can wait: a phone loads six files at a time.
const assets = await readdir(new URL('assets/', dist))
const dataFile = assets.find((file) => /^data-.*\.js$/.test(file))
if (!dataFile) throw new Error('The build has no data file. Look at the groups in vite.config.js.')
const empty = template
  .replace(/<link rel="preload"[^>]*bricolage[^>]*>/, '')
  .replace('</head>', `<link rel="modulepreload" crossorigin href="/assets/${dataFile}"></head>`)
await writeFile(new URL('app.html', dist), empty)

for (const [url, file] of Object.entries(pages)) {
  const { head, body } = await renderPage(url)
  const html = template.replace(/<title>.*?<\/title>/, () => head).replace('<div id="root"></div>', () => `<div id="root">${body}</div>`)
  if (!html.includes('<h1')) throw new Error(`${url} was drawn without its content`)
  await writeFile(new URL(file, dist), html)
}

// Scripts and styles are compressed once, as small as possible. The backend sends these copies (see frontend.js).
for (const file of assets.filter((name) => /\.(js|css)$/.test(name))) {
  const url = new URL(`assets/${file}`, dist)
  await writeFile(new URL(`${url}.br`), brotliCompressSync(await readFile(url)))
}
await rm(drawn, { recursive: true })
console.log(`Prerendered ${Object.keys(pages).join(', ')}`)
