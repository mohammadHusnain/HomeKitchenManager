// Sends the real place of the rider's phone while a delivery is running. Nothing is sent before or after that.
import { useEffect, useSyncExternalStore } from 'react'
import { api } from './api.js'
import { tellLive } from './live.js'

const SEND_EVERY = 5_000
// A phone that stands still reports nothing by itself. Asking again shows that the rider is still there.
const ASK_EVERY = 20_000
const options = { enableHighAccuracy: true, maximumAge: 5_000, timeout: 15_000 }

/** status: off, asking, on, denied, no-signal, not-sent or not-possible. place: the last one that was sent. */
let state = { status: 'off', place: null }
let watch = null
let timer = null
let sentAt = 0
let screenLock = null
const listeners = new Set()

function set(next) {
  state = { ...state, ...next }
  listeners.forEach((listener) => listener())
}

async function send({ coords }) {
  if (watch === null || Date.now() - sentAt < SEND_EVERY) return
  sentAt = Date.now()
  const place = { lat: coords.latitude, lng: coords.longitude, accuracy_m: Math.min(100_000, coords.accuracy) }
  try {
    if (!tellLive('location:share', place)) await api.post('/rider/location', place)
    set({ status: 'on', place: { ...place, located_at: new Date().toISOString() } })
  } catch {
    // The next place is sent again. The other side sees how old the last one is.
    set({ status: 'not-sent' })
  }
}

function fail(error) {
  if (error.code !== error.PERMISSION_DENIED) { set({ status: 'no-signal' }); return }
  stopSharing()
  set({ status: 'denied' })
}

/** A dark screen stops the page. Browsers that cannot keep it on simply do not. */
async function keepScreenOn() {
  if (watch === null || document.visibilityState !== 'visible') return
  const lock = await navigator.wakeLock?.request('screen').catch(() => null)
  if (watch === null) lock?.release()
  else screenLock = lock
}

export function startSharing() {
  if (watch !== null) return
  // Browsers give the place only to pages on HTTPS or localhost.
  if (!window.isSecureContext || !navigator.geolocation) { set({ status: 'not-possible' }); return }
  set({ status: 'asking' })
  sentAt = 0
  watch = navigator.geolocation.watchPosition(send, fail, options)
  timer = setInterval(() => navigator.geolocation.getCurrentPosition(send, fail, options), ASK_EVERY)
  document.addEventListener('visibilitychange', keepScreenOn)
  keepScreenOn()
}

export function stopSharing() {
  if (watch !== null) navigator.geolocation.clearWatch(watch)
  watch = null
  clearInterval(timer)
  document.removeEventListener('visibilitychange', keepScreenOn)
  screenLock?.release()
  screenLock = null
  set({ status: 'off', place: null })
}

const subscribe = (listener) => { listeners.add(listener); return () => listeners.delete(listener) }
export const useSharedPlace = () => useSyncExternalStore(subscribe, () => state)

/** Shares while `isNeeded` is true. The backend says so, from the rider's running deliveries. */
export function useSharing(isNeeded) {
  useEffect(() => {
    if (!isNeeded) return undefined
    startSharing()
    return stopSharing
  }, [isNeeded])
}
