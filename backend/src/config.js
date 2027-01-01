import { existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const fromRoot = (path) => fileURLToPath(new URL(`../../${path}`, import.meta.url))

// Private settings, such as the password of the mail account, are in the file .env. Git ignores it. The tests never read it.
if (process.env.NODE_ENV !== 'test' && existsSync(fromRoot('.env'))) process.loadEnvFile(fromRoot('.env'))
const env = process.env

const isDev = process.argv.includes('--dev')
const port = Number(env.PORT ?? 3000)

/** Everything that may differ between computers. All of it works without changes. */
export const config = {
  port,
  dataDir: env.DATA_DIR ?? fromRoot('data'),
  frontendDir: fromRoot('frontend/dist'),
  // Set SITE_HTTPS=true when the site is hosted behind HTTPS.
  isHttps: env.SITE_HTTPS === 'true',
  isDev,
  // Set by hosting/computer.js. Requests without this key are refused.
  gateKey: env.GATE_KEY || null,
  // Links in emails start with this. It is never taken from a request, because a request can lie about it.
  siteUrl: (env.SITE_URL || `http://localhost:${isDev ? 5180 : port}`).replace(/\/+$/, ''),
  // Without a mail server, emails are saved as files in data/outbox.
  mail: { host: env.SMTP_HOST || null, port: Number(env.SMTP_PORT || 587), user: env.SMTP_USER || null, password: env.SMTP_PASSWORD || null, from: env.MAIL_FROM || env.SMTP_USER || 'Home Kitchen Manager <no-reply@homekitchen.test>' },
  // Off: a new customer can log in right after registering. On: only after opening the link in an email. See D163.
  confirmsEmail: env.EMAIL_CONFIRMATION === 'true',
  // Without a client ID there is no Google button.
  google: { clientId: env.GOOGLE_CLIENT_ID || null, clientSecret: env.GOOGLE_CLIENT_SECRET || null },
  // Asks the internet whether the part behind the @ can receive mail. The tests use made-up addresses.
  checksEmailDomain: env.NODE_ENV !== 'test',
  // Each step up makes guessing passwords twice as slow. The tests use the smallest one to stay fast.
  passwordCost: env.NODE_ENV === 'test' ? 4 : 12,
}
