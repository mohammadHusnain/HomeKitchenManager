// Date rules used by the pages and the backend.
// A date such as "2026-12-28" is a day in Pakistan. Pakistan is always 5 hours ahead of UTC.

const asDate = (date) => new Date(`${date}T00:00:00Z`)

/** True for "2026-02-28", false for "2026-02-30" and for any other text. */
export function isRealDate(text) {
  const day = asDate(text)
  return /^\d{4}-\d{2}-\d{2}$/.test(text) && !Number.isNaN(day.getTime()) && day.toISOString().startsWith(text)
}

/** What calendar and clock show in Pakistan at this moment: "2026-12-28T21:05:00.000Z" */
export const pakistanTime = (moment) => new Date(moment.getTime() + 5 * 60 * 60 * 1000).toISOString()

export const todayInPakistan = (now = new Date()) => pakistanTime(now).slice(0, 10)

export function addDays(date, count) {
  const day = asDate(date)
  day.setUTCDate(day.getUTCDate() + count)
  return day.toISOString().slice(0, 10)
}

/** The Monday of the week that holds this date. */
export const mondayOf = (date) => addDays(date, -((asDate(date).getUTCDay() + 6) % 7))

/** Seven days, starting with this one. */
export const sevenDays = (start) => Array.from({ length: 7 }, (_, index) => addDays(start, index))

/** Orders for a day close the evening before, at the kitchen's closing time. */
export const closesAt = (date, closingTime) => `${addDays(date, -1)}T${closingTime}:00+05:00`

/** An order that arrives exactly at the closing time is too late. */
export const isClosed = (date, closingTime, now = new Date()) => now.getTime() >= new Date(closesAt(date, closingTime)).getTime()
