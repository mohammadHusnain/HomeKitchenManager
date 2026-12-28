// The only file that talks to the backend's WebSocket. It connects again by itself after a lost connection.
import { useSyncExternalStore } from 'react'

const LOGGED_OUT = 4401
const LONGEST_WAIT = 30_000
const ANSWER_TIME = 8_000

let socket = null
let isWanted = false
let status = 'connecting'
let tries = 0
let timer = null
const statusListeners = new Set()
const eventListeners = new Set()
// Messages that wait for "message:saved", by their client_id.
const waiting = new Map()

function setStatus(next) {
  status = next
  statusListeners.forEach((listener) => listener())
}
const emit = (event) => eventListeners.forEach((listener) => listener(event))

function finish(clientId, work) {
  const entry = waiting.get(clientId)
  if (!entry) return
  clearTimeout(entry.timer)
  waiting.delete(clientId)
  work(entry)
}

function receive(event) {
  if (event.type === 'ready') {
    tries = 0
    setStatus('open')
  }
  if (event.type === 'message:saved') finish(event.client_id, ({ resolve }) => resolve(event.message))
  if (event.type === 'error') finish(event.client_id, ({ reject }) => reject(Object.assign(new Error(event.message), { code: event.code })))
  emit(event)
}

function connect() {
  clearTimeout(timer)
  if (!isWanted || socket) return
  const mine = new WebSocket(`${window.location.origin.replace('http', 'ws')}/api/live`)
  socket = mine
  mine.onmessage = ({ data }) => { if (socket === mine) receive(JSON.parse(data)) }
  mine.onclose = ({ code }) => {
    if (socket !== mine) return
    socket = null
    setStatus('lost')
    for (const clientId of [...waiting.keys()]) finish(clientId, ({ reject }) => reject(new Error('lost')))
    emit({ type: code === LOGGED_OUT ? 'logged-out' : 'lost' })
    // 1, 2, 4 … 30 seconds, and a little by chance, so that not everybody comes back in the same moment.
    timer = setTimeout(connect, Math.min(LONGEST_WAIT, 1000 * 2 ** tries) * (0.75 + Math.random() / 2))
    tries += 1
  }
}

/** The network is back, or the person looks at the page again: do not wait any longer. */
function hurry() {
  if (document.visibilityState !== 'visible' || socket) return
  tries = 0
  connect()
}

export function startLive() {
  isWanted = true
  window.addEventListener('online', hurry)
  document.addEventListener('visibilitychange', hurry)
  connect()
}

export function stopLive() {
  isWanted = false
  clearTimeout(timer)
  window.removeEventListener('online', hurry)
  document.removeEventListener('visibilitychange', hurry)
  const old = socket
  socket = null
  status = 'connecting'
  old?.close()
}

/** Calls the listener for every event. Returns a function that stops it. */
export function onLive(listener) {
  eventListeners.add(listener)
  return () => eventListeners.delete(listener)
}

/** Sends an event that needs no answer. Returns false when there is no connection. */
export function tellLive(type, data) {
  if (status !== 'open') return false
  socket.send(JSON.stringify({ type, ...data }))
  return true
}

/** Sends a message and waits until the backend has saved it. */
export const sendLive = (message) => new Promise((resolve, reject) => {
  if (!tellLive('message:send', message)) return reject(new Error('lost'))
  const { client_id } = message
  return waiting.set(client_id, { resolve, reject, timer: setTimeout(() => finish(client_id, () => reject(new Error('no answer'))), ANSWER_TIME) })
})

const subscribe = (listener) => { statusListeners.add(listener); return () => statusListeners.delete(listener) }
/** "connecting", "open" or "lost". */
export const useLiveStatus = () => useSyncExternalStore(subscribe, () => status)
