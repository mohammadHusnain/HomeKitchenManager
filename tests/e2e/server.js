// Starts the real backend for the browser tests, without the limits against flooding.
// All tests come from one address and create many kitchens. tests/api/limits.test.js checks the limits.
import { createApp } from '../../backend/src/app.js'
import { config } from '../../backend/src/config.js'
import { attachLive } from '../../backend/src/live/server.js'
import { ensureAdmin } from '../../backend/src/services/accounts.js'
import { ensureRiders } from '../../backend/src/services/riders.js'

// Hashing a password takes one second on purpose. The tests make many accounts at the same moment, so here it is quick.
config.passwordCost = 4
// The tests register addresses at example.com, which receives no mail. tests/api/places.test.js checks that rule.
config.checksEmailDomain = false
ensureAdmin()
ensureRiders()
attachLive(createApp({ hasLimits: false }).listen(config.port))
