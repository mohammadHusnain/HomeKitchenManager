// Brings the backend to its computer on Vercel: npm run publish-backend. The data there always stays as it is.
// Only the very first time, when there is no data yet, it copies the folder that is named behind the command:
//   npm run publish-backend -- data/online
import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { Sandbox } from '@vercel/sandbox'
import { FOLDER, LOCK, NAME, PORT } from './computer.js'

const MINUTE = 60_000
const env = '.vercel/.env.production.local'
if (!existsSync(env)) throw new Error(`Run this first: vercel env pull ${env} --environment=production`)
process.loadEnvFile(env)

const code = ['package.json', 'package-lock.json', 'frontend/package.json', 'backend/package.json', 'backend/src', 'shared']
const archive = execFileSync('tar', ['-czf', '-', ...code], { maxBuffer: 64 * 1024 * 1024 })

const sandbox = await Sandbox.getOrCreate({
  // Mumbai is the nearest place to Pakistan. One processor is the smallest size, and enough.
  name: NAME, region: 'bom1', resources: { vcpus: 1 }, ports: [PORT], timeout: 15 * MINUTE,
  // Every sleep makes a copy of all files. Three are kept and never expire, so there is always an older one to go back to.
  snapshotExpiration: 0, keepLastSnapshots: { count: 3, expiration: 0 },
  resume: true,
})

async function work(title, script) {
  console.log(title)
  const done = await sandbox.runCommand({ cmd: 'bash', args: ['-ec', script], cwd: '/vercel/sandbox' })
  const text = await done.output('both')
  if (done.exitCode !== 0) throw new Error(`${title} failed:\n${text}`)
  return text.trim()
}

await sandbox.writeFiles([{ path: '/vercel/sandbox/new.tgz', content: archive }])
// The running backend finishes its requests first ([b] keeps this command from finding itself). While we hold its lock, no visitor can start it again.
await work('Installing the new version', `
  pkill -TERM -f '[b]ackend/src/server.js' || true
  exec 9>${LOCK}
  flock -w 30 9
  rm -rf next && mkdir next && tar -xzf new.tgz -C next && rm new.tgz
  cd next && npm ci --omit=dev -w backend --include-workspace-root --no-audit --no-fund
  cd .. && mkdir -p ${FOLDER}/data && mv ${FOLDER}/data next/data && rm -rf ${FOLDER} && mv next ${FOLDER}`)

const hasData = await work('Looking for data', `test -f ${FOLDER}/data/kitchen.db && echo yes || echo no`) === 'yes'
const first = process.argv[2]
if (hasData && first) console.log('There is data already. Nothing was copied.')
if (!hasData && !first) throw new Error('There is no data yet. Name the folder to copy: npm run publish-backend -- data/online')
if (!hasData) {
  await sandbox.writeFiles(['kitchen.db', 'secrets.json'].map((name) => ({ path: `${FOLDER}/data/${name}`, content: readFileSync(join(first, name)), mode: 0o600 })))
  console.log('The first data is there.')
}

// Going to sleep saves everything. The next visitor wakes it, with the new version.
console.log('Saving')
await sandbox.stop()
console.log('Ready. Now bring the website itself: vercel deploy --prod')
