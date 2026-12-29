// What the pages say about the rider's place. Only what the last real place allows, never more.
import { useEffect, useState } from 'react'
import { trackedStatuses } from '@shared/delivery.js'
import { kmBetween } from '@shared/places.js'

const MINUTE = 60_000
/** After this time without news the place is called old. The rider's phone sends at least every 20 seconds. */
const OLD_AFTER = 2 * MINUTE
/** A worse place than this, in metres, says nothing about minutes. */
const EXACT_ENOUGH = 300
// Roads are longer than the straight line, and a motorbike in these towns makes about 25 km in an hour.
const MINUTES_FOR_KM = (1.3 * 60) / 25

const ageOf = (location, now) => Math.max(0, now - Date.parse(location.located_at))
export const isOld = (location, now) => ageOf(location, now) > OLD_AFTER

export function ageText(location, now) {
  const seconds = Math.round(ageOf(location, now) / 1000)
  if (seconds < 15) return 'just now'
  if (seconds < 60) return `${seconds} seconds ago`
  const minutes = Math.round(seconds / 60)
  if (minutes < 60) return minutes === 1 ? '1 minute ago' : `${minutes} minutes ago`
  const hours = Math.round(minutes / 60)
  return hours === 1 ? '1 hour ago' : `${hours} hours ago`
}

/**
 * A rough time until the rider reaches the customer's area, as [from, to] in minutes. null when nobody can know:
 * the rider is not on the way to the customer, or the place is missing, old or not exact.
 */
export function minutesLeft({ status, location, dropoff }, now) {
  if (!['picked_up', 'in_transit'].includes(status) || !location || !dropoff) return null
  if (isOld(location, now) || location.accuracy_m > EXACT_ENOUGH) return null
  const minutes = kmBetween(location, dropoff) * MINUTES_FOR_KM
  const from = Math.max(5, Math.floor((minutes * 0.8) / 5) * 5)
  return [from, Math.max(from + 5, Math.ceil((minutes * 1.4) / 5) * 5)]
}

/**
 * An answer from the backend can be older than a live event that overtook it on the way.
 * Of the two places the newer one is shown. When the rider's part is over, there is none.
 */
export function withNewest(delivery, live) {
  if (!delivery || !live || !trackedStatuses.includes(delivery.status)) return delivery
  return delivery.location && delivery.location.located_at >= live.located_at ? delivery : { ...delivery, location: live }
}

/** The time, again every ten seconds, so "20 seconds ago" stays true. */
export function useNow() {
  const [now, setNow] = useState(Date.now)
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 10_000)
    return () => clearInterval(timer)
  }, [])
  return now
}
