// How dates look on the page. The date rules themselves are in shared/dates.js.
import { isRealDate } from '@shared/dates.js'

export { addDays, mondayOf, todayInPakistan } from '@shared/dates.js'

/** Reads a date from the address, such as ?week=2026-12-28. Anything else there is ignored. */
export const dateParam = (params, name) => (isRealDate(params.get(name) ?? '') ? params.get(name) : null)

// A date such as "2026-12-28" is a day in Pakistan. It is read as UTC here so that
// the computer's own time zone can never move it to the day before.
const asDate = (date) => new Date(`${date}T00:00:00Z`)
const format = (options) => new Intl.DateTimeFormat('en-GB', { timeZone: 'UTC', ...options })

const weekday = format({ weekday: 'long' })
const weekdayShort = format({ weekday: 'short' })
const dayMonth = format({ day: 'numeric', month: 'short' })
const fullDay = format({ weekday: 'long', day: 'numeric', month: 'long' })
const withYear = format({ day: 'numeric', month: 'short', year: 'numeric' })
const clock = new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Karachi', hour: 'numeric', minute: '2-digit' })
const moment = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Karachi', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', hour12: true })

export const dayName = (date) => weekday.format(asDate(date))
export const dayNameShort = (date) => weekdayShort.format(asDate(date))
export const shortDate = (date) => dayMonth.format(asDate(date))
export const longDate = (date) => fullDay.format(asDate(date))
export const weekRange = (start, end) => `${dayMonth.format(asDate(start))} to ${withYear.format(asDate(end))}`

/** Times such as created_at, shown in Pakistan time. */
export const timeText = (iso) => clock.format(new Date(iso))
export const momentText = (iso) => moment.format(new Date(iso))
