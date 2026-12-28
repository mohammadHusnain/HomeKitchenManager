// Starts the real backend for the browser tests, without the limits against flooding.
// All tests come from one address and create many kitchens. tests/api/limits.test.js checks the limits.
import { createApp } from '../../backend/src/app.js'
import { config } from '../../backend/src/config.js'
import { ensureAdmin } from '../../backend/src/services/accounts.js'

ensureAdmin()
createApp({ hasLimits: false }).listen(config.port)
