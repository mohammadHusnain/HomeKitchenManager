// Starts the real backend for the browser tests, without the limits against flooding.
// All tests come from one address and create many kitchens. tests/api/limits.test.js checks the limits.
import { createApp } from '../../backend/src/app.js'
import { config } from '../../backend/src/config.js'
import { attachLive } from '../../backend/src/live/server.js'
import { ensureAdmin } from '../../backend/src/services/accounts.js'

// Hashing a password takes one second on purpose. The tests make many accounts at the same moment, so here it is quick.
config.passwordCost = 4
ensureAdmin()
attachLive(createApp({ hasLimits: false }).listen(config.port))
