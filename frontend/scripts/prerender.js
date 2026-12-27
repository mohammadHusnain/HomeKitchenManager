// Runs after "vite build". Writes the public pages as HTML files with their content inside.
import { copyFile, readFile, rm, writeFile } from 'node:fs/promises'

const dist = new URL('../dist/', import.meta.url)
const drawn = new URL('../dist-prerender/', import.meta.url)
const { pages, renderPage } = await import(new URL('prerender.js', drawn))

// Pages behind the login start from an empty page.
await copyFile(new URL('index.html', dist), new URL('app.html', dist))
const template = await readFile(new URL('app.html', dist), 'utf8')

for (const [url, file] of Object.entries(pages)) {
  const { head, body } = await renderPage(url)
  const html = template.replace(/<title>.*?<\/title>/, () => head).replace('<div id="root"></div>', () => `<div id="root">${body}</div>`)
  if (!html.includes('<h1')) throw new Error(`${url} was drawn without its content`)
  await writeFile(new URL(file, dist), html)
}
await rm(drawn, { recursive: true })
console.log(`Prerendered ${Object.keys(pages).join(', ')}`)
