// The WebSocket at /api/live. It uses the same login, the same rules and the same services as the normal API.
import { WebSocketServer } from 'ws'
import { conversationIdSchema, locationSchema, messageSchema, readSchema } from '../../../shared/schemas.js'
import { config } from '../config.js'
import { check } from '../lib/check.js'
import { AppError } from '../lib/errors.js'
import { passGate } from '../lib/gate.js'
import { createLimiter } from '../lib/limiter.js'
import { isOwnPage } from '../middleware/same-origin.js'
import { readSession } from '../middleware/session.js'
import * as conversations from '../services/conversations.js'
import { shareLocation, tellPresence } from '../services/riders.js'
import { addSocket, LOGGED_OUT, removeSocket, socketsOf } from './connections.js'

const HEARTBEAT = 30_000
const MOST_PAGES = 10

const conversationOf = (event) => check(conversationIdSchema, event).conversation_id

/** What a browser may send. Everything else is refused. */
const events = {
  'message:send': (user, event) => ({ type: 'message:saved', client_id: event.client_id, message: conversations.send(user, conversationOf(event), check(messageSchema, event)) }),
  'message:read': (user, event) => { conversations.markRead(user, conversationOf(event), check(readSchema, event).message_id) },
  'message:got': (user, event) => { conversations.arrived(user, conversationOf(event), check(readSchema, event).message_id) },
  'typing:start': (user, event) => { conversations.tellTyping(user, conversationOf(event), true) },
  'typing:stop': (user, event) => { conversations.tellTyping(user, conversationOf(event), false) },
  'location:share': (user, event) => {
    if (user.role !== 'rider') throw new AppError(403, 'NOT_ALLOWED', 'Your account cannot open this page.')
    shareLocation(user, check(locationSchema, event))
  },
}

function readEvent(data) {
  try {
    const event = JSON.parse(data)
    if (Object.hasOwn(events, event?.type)) return event
  } catch { /* Not JSON. Refused below. */ }
  throw new AppError(400, 'UNKNOWN_EVENT', 'This event is not known.')
}

function answer(user, socket, data) {
  let event
  try {
    event = readEvent(data)
    const reply = events[event.type](user, event)
    if (reply) socket.send(JSON.stringify(reply))
  } catch (error) {
    if (!(error instanceof AppError)) console.error('Live event', error)
    const { code, message } = error instanceof AppError ? error : { code: 'SERVER_ERROR', message: 'Something went wrong on our side. Please try again.' }
    socket.send(JSON.stringify({ type: 'error', client_id: typeof event?.client_id === 'string' ? event.client_id.slice(0, 64) : null, code, message }))
  }
}

const tokenOf = (request) => request.headers.cookie?.match(/(?:^|;\s*)session=([^;]+)/)?.[1]

/** Adds the WebSocket to a running server. Returns a function that closes every connection. */
export function attachLive(server, gateKey = config.gateKey) {
  const live = new WebSocketServer({ noServer: true, maxPayload: 16 * 1024 })
  const allow = createLimiter(60, 10_000)

  server.on('upgrade', (request, socket, head) => {
    socket.on('error', () => socket.destroy())
    const refuse = (status) => socket.end(`HTTP/1.1 ${status}\r\nConnection: close\r\nContent-Length: 0\r\n\r\n`)
    if (!passGate(request, gateKey)) return refuse('403 Forbidden')
    if (request.url.split('?')[0] !== '/api/live') return refuse('404 Not Found')
    // Without this, another website could connect with the cookie of its visitor.
    if (!isOwnPage(request.headers.origin, request.headers.host)) return refuse('403 Forbidden')
    const token = tokenOf(request)
    const login = readSession(token)
    if (!login) return refuse('401 Unauthorized')
    return live.handleUpgrade(request, socket, head, (page) => welcome(page, token, login.user))
  })

  function welcome(page, token, user) {
    if (socketsOf(user.id).length >= MOST_PAGES) socketsOf(user.id)[0].close(1008, 'too many pages')
    addSocket(user.id, page)
    page.isAlive = true
    page.stillLoggedIn = () => readSession(token) !== null
    page.on('pong', () => { page.isAlive = true })
    page.on('error', () => page.terminate())
    page.on('close', () => { removeSocket(user.id, page); if (user.role === 'rider') tellPresence(user.id) })
    page.on('message', (data) => {
      if (!page.stillLoggedIn()) page.close(LOGGED_OUT, 'logged out')
      else if (!allow(user.id)) page.close(1008, 'too many events')
      else answer(user, page, data)
    })
    page.send(JSON.stringify({ type: 'ready' }))
    // What was written while this person was away has arrived now.
    conversations.arrivedAll(user)
    // A rider who comes or goes, for the admin's list.
    if (user.role === 'rider') tellPresence(user.id)
  }

  // A lost connection does not always say goodbye, and a login can end while the page is open.
  const heartbeat = setInterval(() => {
    for (const page of live.clients) {
      if (!page.isAlive) page.terminate()
      else if (!page.stillLoggedIn()) page.close(LOGGED_OUT, 'logged out')
      else { page.isAlive = false; page.ping() }
    }
  }, HEARTBEAT)
  heartbeat.unref()

  return () => {
    clearInterval(heartbeat)
    for (const page of live.clients) page.terminate()
    live.close()
  }
}
