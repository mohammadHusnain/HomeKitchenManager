import { useSyncExternalStore } from 'react'
import { isPlace } from '@shared/places.js'

// The place that a visitor chose. This browser remembers it, so the front page, the menu, the kitchens and every order form agree.
const KEY = 'place'
const listeners = new Set()
let memory = null

function read() {
  if (memory !== null) return memory
  let saved = ''
  // A browser may forbid saving. The choice then lasts until the page is closed.
  try { saved = localStorage.getItem(KEY) ?? '' } catch { /* see above */ }
  memory = isPlace(saved) ? saved : ''
  return memory
}

/** A city, an area, or '' for everywhere. */
export function choosePlace(place) {
  memory = place
  try { if (place) localStorage.setItem(KEY, place); else localStorage.removeItem(KEY) } catch { /* see above */ }
  for (const listener of listeners) listener()
}

const subscribe = (listener) => { listeners.add(listener); return () => listeners.delete(listener) }
export const usePlace = () => useSyncExternalStore(subscribe, read, () => '')
export const currentPlace = read
