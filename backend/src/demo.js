// npm run demo: the website with example data. It has its own folder and its own address, so the real data is never touched.
import { fileURLToPath } from 'node:url'

process.env.DATA_DIR ??= fileURLToPath(new URL('../../data/demo-shahkot', import.meta.url))
process.env.PORT ??= '3001'

// These read the two settings above, so they may only be loaded now.
const { createDemoData } = await import('./demo-data.js')
const { credentialsFile } = await import('./lib/secrets.js')
await createDemoData()
console.log(`The emails and passwords of the demo accounts are in ${credentialsFile}`)
await import('./server.js')
