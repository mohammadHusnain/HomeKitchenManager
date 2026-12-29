import { describe, expect, test } from 'vitest'
import { ageText, isOld, minutesLeft, withNewest } from '../../frontend/src/lib/tracking.js'

const now = Date.parse('2026-12-30T10:00:00.000Z')
const place = (seconds = 0, changes = {}) => ({ lat: 31.57, lng: 73.48, accuracy_m: 12, located_at: new Date(now - seconds * 1000).toISOString(), ...changes })
const dropoff = { lat: 31.5706, lng: 73.5853 }
const road = { status: 'in_transit', location: place(), dropoff }

describe('Where the rider is', () => {
  test('a place says how old it is, and is called old after two minutes', () => {
    expect([0, 14, 40, 60, 125, 3600, 7300].map((seconds) => ageText(place(seconds), now))).toEqual(['just now', 'just now', '40 seconds ago', '1 minute ago', '2 minutes ago', '1 hour ago', '2 hours ago'])
    expect(isOld(place(120), now)).toBe(false)
    expect(isOld(place(121), now)).toBe(true)
    // The clock of this computer may be a little behind the server.
    expect(ageText(place(-30), now)).toBe('just now')
  })

  test('the minutes come from the distance, in steps of five', () => {
    // 10 km in a straight line.
    expect(minutesLeft(road, now)).toEqual([20, 45])
    // Next door it is still at least five minutes.
    expect(minutesLeft({ ...road, dropoff: { lat: 31.5701, lng: 73.4801 } }, now)).toEqual([5, 10])
  })

  test('an answer that was overtaken by a live event does not bring back the old place', () => {
    const live = place(5)
    expect(withNewest({ status: 'accepted', location: null }, live).location).toBe(live)
    expect(withNewest({ status: 'in_transit', location: place(25) }, live).location).toBe(live)
    expect(withNewest({ status: 'in_transit', location: place(0) }, live).location).toEqual(place(0))
    // Afterwards nobody sees where the rider is.
    for (const status of ['delivered', 'cancelled', 'pending', 'assigned']) expect(withNewest({ status, location: null }, live).location).toBeNull()
    expect(withNewest(null, live)).toBeNull()
  })

  test('without enough to know it, no time is shown', () => {
    const unknown = [
      { status: 'accepted' }, { status: 'at_pickup' }, { status: 'at_customer' }, { status: 'failed' }, { status: 'returning' },
      { location: null }, { dropoff: null }, { location: place(121) }, { location: place(0, { accuracy_m: 301 }) },
    ]
    for (const change of unknown) expect(minutesLeft({ ...road, ...change }, now), JSON.stringify(change)).toBeNull()
  })
})
