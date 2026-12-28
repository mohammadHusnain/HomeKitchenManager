// The same tests on a tablet and in other browsers: npm run test:browsers
// Only some of them: npm run test:browsers -- --project tablet --project edge-computer
import { devices } from '@playwright/test'
import { computer, configFor, phone } from './playwright.config.js'

const tablet = { width: 768, height: 1024 }
const small = { width: 360, height: 740 }
const firefox = { ...devices['Desktop Firefox'], viewport: computer.viewport }
const webkit = { ...devices['Desktop Safari'], viewport: computer.viewport }

export default {
  ...configFor([
    { name: 'tablet', port: 3103, use: { ...computer, viewport: tablet } },
    // The browser that comes with Windows.
    { name: 'edge-computer', port: 3110, use: { ...computer, channel: 'msedge' } },
    { name: 'edge-phone', port: 3111, use: { ...phone, channel: 'msedge' } },
    // Windows Smart App Control blocks these two. See docs/TEST_REPORT.md.
    { name: 'firefox-computer', port: 3104, use: firefox },
    { name: 'firefox-tablet', port: 3105, use: { ...firefox, viewport: tablet } },
    { name: 'firefox-phone', port: 3106, use: { ...firefox, viewport: small } },
    { name: 'webkit-computer', port: 3107, use: webkit },
    { name: 'webkit-tablet', port: 3108, use: { ...webkit, viewport: tablet } },
    { name: 'webkit-phone', port: 3109, use: { ...webkit, viewport: small, isMobile: true, hasTouch: true } },
  ]),
  // A browser that cannot start would fail every test, one after the other.
  maxFailures: 10,
}
