import { createApp } from './app.js'
import { config } from './config.js'
import { closeDatabase } from './db/connection.js'
import { isBuilt } from './frontend.js'
import { outbox } from './lib/mail.js'
import { credentialsFile } from './lib/secrets.js'
import { attachLive } from './live/server.js'
import { ensureAdmin } from './services/accounts.js'
import { releaseUnanswered } from './services/deliveries.js'
import { renewDemoMenus } from './services/menu.js'
import { ensureRiders } from './services/riders.js'

if (ensureAdmin()) console.log(`An admin account was created. Its password is in ${credentialsFile}`)
if (ensureRiders()) console.log(`Every city has its rider now. The passwords are in ${credentialsFile}`)

renewDemoMenus()
setInterval(renewDemoMenus, 60 * 60 * 1000).unref()
setInterval(releaseUnanswered, 60 * 1000).unref()

if (!config.isDev && !isBuilt()) console.log('The pages are not built yet. Stop with Ctrl+C, run "npm run build" and start again.')

const server = createApp().listen(config.port, (error) => {
  if (error?.code === 'EADDRINUSE') {
    console.error(`Port ${config.port} is already in use. Close the other program, or choose another port with PORT.`)
    process.exit(1)
  }
  if (error) throw error
  console.log(`Backend ready on http://localhost:${server.address().port}`)
})

const closeLive = attachLive(server)
if (!config.mail.host) console.log(`Emails are not sent yet. They are saved in ${outbox}. See .env.example`)

/** Finishes the running requests and closes the database before stopping. */
function stop() {
  closeLive()
  server.close(() => { closeDatabase(); process.exit(0) })
  server.closeIdleConnections()
}
process.on('SIGINT', stop)
process.on('SIGTERM', stop)
