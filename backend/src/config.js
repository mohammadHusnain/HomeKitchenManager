import { fileURLToPath } from 'node:url'

const fromRoot = (path) => fileURLToPath(new URL(`../../${path}`, import.meta.url))

/** Everything that may differ between computers. All of it works without changes. */
export const config = {
  port: Number(process.env.PORT ?? 3000),
  dataDir: process.env.DATA_DIR ?? fromRoot('data'),
  frontendDir: fromRoot('frontend/dist'),
  // Set SITE_HTTPS=true when the site is hosted behind HTTPS.
  isHttps: process.env.SITE_HTTPS === 'true',
  isDev: process.argv.includes('--dev'),
}
