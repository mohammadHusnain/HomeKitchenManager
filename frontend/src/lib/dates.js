// How dates look on the page. The date rules themselves are in shared/dates.js.
import { isRealDate, pakistanTime } from '@shared/dates.js'

export { addDays, mondayOf, todayInPakistan } from '@shared/dates.js'

/** Reads a date from the address, such as ?week=2026-12-28. Anything else there is ignored. */
export const dateParam = (params, name) => (isRealDate(params.get(name) ?? '') ? params.get(name) : null)

// A date such as "2026-12-28" is a day in Pakistan. It is read as UTC here so that
// the computer's own time zone can never move it to the day before.
const asDate = (date) => new Date(`${date}T00:00:00Z`)

// Written by hand: the browser's own formatter needs 50 ms to start on a slow phone, and browsers disagree on "Sept" and "pm".
const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
const monthName = (date) => months[asDate(date).getUTCMonth()]

/** "Monday", "Mon", "28 Dec" and "Monday 28 December". \u00A0 is a space that keeps the day and the month on one line. */
export const dayName = (date) => days[asDate(date).getUTCDay()]
export const dayNameShort = (date) => dayName(date).slice(0, 3)
export const shortDate = (date) => `${asDate(date).getUTCDate()}\u00A0${monthName(date).slice(0, 3)}`
export const longDate = (date) => `${dayName(date)} ${asDate(date).getUTCDate()}\u00A0${monthName(date)}`
export const weekRange = (start, end) => `${shortDate(start)} to ${shortDate(end)} ${end.slice(0, 4)}`

/** A moment such as created_at, as people in Pakistan would write it: "28 Dec, 9:05 pm" */
export function momentText(iso) {
  const [date, time] = pakistanTime(new Date(iso)).split('T')
  const [hour, minute] = time.split(':')
  return `${shortDate(date)}, ${hour % 12 || 12}:${minute} ${hour < 12 ? 'am' : 'pm'}`
}
