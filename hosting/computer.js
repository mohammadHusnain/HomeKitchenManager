// The computer on Vercel that runs the backend: a "sandbox". It keeps its files while it sleeps, and sleeping is free.
// Exactly one backend runs there, so everybody sees the same data.
import { setTimeout as pause } from 'node:timers/promises'

export const NAME = 'home-kitchen-backend'
export const FOLDER = '/vercel/sandbox/app'
export const PORT = 3000
// Only one program can hold this lock: the running backend, or the work of bringing a new version.
export const LOCK = '/tmp/backend.lock'

const LONGEST_START = 40_000

const isReady = async (address, key) => {
  const answer = await fetch(`${address}/api/health`, { headers: { 'x-gate-key': key }, signal: AbortSignal.timeout(5000) }).catch(() => null)
  return answer?.ok === true
}

/** Starts the backend on a computer that is awake, and waits until it answers. Starting it twice does no harm, because of the lock. */
export async function startBackend(sandbox, { key, siteUrl }) {
  const address = sandbox.domain(PORT)
  const giveUp = Date.now() + LONGEST_START
  let isStarted = false
  while (!(await isReady(address, key))) {
    if (Date.now() > giveUp) throw new Error('The backend did not start in time.')
    if (!isStarted) await sandbox.runCommand({
      cmd: 'flock', args: ['-n', LOCK, 'node', '--disable-warning=ExperimentalWarning', 'backend/src/server.js'], cwd: FOLDER, detached: true,
      env: { NODE_ENV: 'production', PORT: String(PORT), SITE_HTTPS: 'true', SITE_URL: siteUrl, GATE_KEY: key },
    })
    isStarted = true
    await pause(150)
  }
  return address
}
