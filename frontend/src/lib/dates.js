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
const pakistanDay = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Karachi' })

export const dayName = (date) => weekday.format(asDate(date))
export const dayNameShort = (date) => weekdayShort.format(asDate(date))
export const shortDate = (date) => dayMonth.format(asDate(date))
export const longDate = (date) => fullDay.format(asDate(date))
export const weekRange = (start, end) => `${dayMonth.format(asDate(start))} to ${withYear.format(asDate(end))}`

/** Times such as created_at, shown in Pakistan time. */
export const timeText = (iso) => clock.format(new Date(iso))
export const momentText = (iso) => moment.format(new Date(iso))

export const todayInPakistan = () => pakistanDay.format(new Date())

export function addDays(date, count) {
  const day = asDate(date)
  day.setUTCDate(day.getUTCDate() + count)
  return day.toISOString().slice(0, 10)
}

/** The Monday of the week that holds this date. */
export const mondayOf = (date) => addDays(date, -((asDate(date).getUTCDay() + 6) % 7))
