import { randomBytes } from 'node:crypto'
import { appendFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { config } from '../config.js'

const secretsFile = join(config.dataDir, 'secrets.json')
export const credentialsFile = join(config.dataDir, 'demo-credentials.txt')

function loadSecrets() {
  mkdirSync(config.dataDir, { recursive: true })
  try {
    // "wx" refuses to overwrite, so the secret is made only once.
    writeFileSync(secretsFile, JSON.stringify({ login_secret: randomBytes(48).toString('hex') }), { flag: 'wx', mode: 0o600 })
  } catch (error) {
    if (error.code !== 'EEXIST') throw error
  }
  return JSON.parse(readFileSync(secretsFile, 'utf8'))
}

/** Signs the note of a login with Google. It never leaves this computer, and Git ignores its folder. */
export const loginSecret = loadSecrets().login_secret

export const newPassword = () => randomBytes(9).toString('base64url')

/** Generated passwords are saved here once, because the database keeps only their hashes. */
export function saveCredentials(name, email, password) {
  appendFileSync(credentialsFile, `${name}\n  Email:    ${email}\n  Password: ${password}\n\n`, { mode: 0o600 })
}
