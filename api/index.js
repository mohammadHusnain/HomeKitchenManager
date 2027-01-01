// Vercel runs this file for every request to /api and /uploads. The pages themselves come directly from Vercel.
import { createServer } from 'node:http'
import { Sandbox } from '@vercel/sandbox'
import { NAME, startBackend } from '../hosting/computer.js'
import { createForwarder } from '../hosting/forward.js'

const MINUTE = 60_000
const key = process.env.GATE_KEY
if (!key) throw new Error('GATE_KEY is not set. See docs/DEPLOYMENT.md')
const siteUrl = `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`

let sleepsAt = 0
let waking = null
async function start() {
  const sandbox = await Sandbox.get({ name: NAME, resume: true })
  const address = await startBackend(sandbox, { key, siteUrl })
  sleepsAt = sandbox.expiresAt?.getTime() ?? 0
  return address
}
/** Visitors who arrive together wait for the same start. */
const wake = () => waking ??= start().finally(() => { waking = null })

/** The computer goes to sleep some minutes after it was last needed. Each visit near that moment adds time, up to Vercel's limit of 45 minutes. */
async function stayAwake() {
  if (sleepsAt === 0 || sleepsAt - Date.now() > 5 * MINUTE) return
  sleepsAt = 0
  try {
    const sandbox = await Sandbox.get({ name: NAME, resume: false })
    const left = sandbox.expiresAt.getTime() - Date.now()
    if (sandbox.status === 'running' && left < 5 * MINUTE) await sandbox.extendTimeout(10 * MINUTE)
    sleepsAt = sandbox.expiresAt.getTime()
  } catch (error) { console.error('Staying awake', error.message) }
}

const { handle, handleUpgrade } = createForwarder({ wake, key })
const server = createServer(async (request, response) => { await stayAwake(); await handle(request, response) })
server.on('upgrade', async (request, socket, head) => { await stayAwake(); await handleUpgrade(request, socket, head) })

export default server
