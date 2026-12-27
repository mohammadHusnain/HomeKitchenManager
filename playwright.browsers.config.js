// The same tests in the other browsers and on a tablet: npm run test:browsers
import { devices } from '@playwright/test'
import { computer, configFor } from './playwright.config.js'

const tablet = { width: 768, height: 1024 }
const small = { width: 360, height: 740 }
const firefox = { ...devices['Desktop Firefox'], viewport: computer.viewport }
const webkit = { ...devices['Desktop Safari'], viewport: computer.viewport }

export default configFor([
  { name: 'tablet', port: 3103, use: { ...computer, viewport: tablet } },
  { name: 'firefox-computer', port: 3104, use: firefox },
  { name: 'firefox-tablet', port: 3105, use: { ...firefox, viewport: tablet } },
  { name: 'firefox-phone', port: 3106, use: { ...firefox, viewport: small } },
  { name: 'webkit-computer', port: 3107, use: webkit },
  { name: 'webkit-tablet', port: 3108, use: { ...webkit, viewport: tablet } },
  { name: 'webkit-phone', port: 3109, use: { ...webkit, viewport: small, isMobile: true, hasTouch: true } },
])
