import { randomBytes } from 'node:crypto'
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import nodemailer from 'nodemailer'
import { config } from '../config.js'

export const outbox = join(config.dataDir, 'outbox')

function saveAsFile({ to, subject, text }) {
  mkdirSync(outbox, { recursive: true })
  const name = `${new Date().toISOString().replace(/[:.]/g, '-')}-${randomBytes(3).toString('hex')}.txt`
  writeFileSync(join(outbox, name), `To: ${to}\nSubject: ${subject}\n\n${text}\n`, { mode: 0o600 })
}

const isLocal = (host) => ['localhost', '127.0.0.1'].includes(host)

/** Sends one email through the mail server of the settings, or saves it as a file when there is none. */
export async function sendMail(message) {
  const { host, port, user, password, from } = config.mail
  if (!host) return saveAsFile(message)
  const server = nodemailer.createTransport({
    host, port, secure: port === 465, requireTLS: port !== 465 && !isLocal(host), auth: user ? { user, pass: password } : undefined,
    connectionTimeout: 10_000, greetingTimeout: 10_000, socketTimeout: 20_000,
  })
  return server.sendMail({ from, ...message })
}
