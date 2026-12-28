import { todayInPakistan } from '../../../shared/dates.js'

/** The only place that reads the time. Tests replace clock.now to travel to any day. */
export const clock = { now: () => new Date() }

export const today = () => todayInPakistan(clock.now())

/** The first moment of this month in Pakistan, written in UTC like created_at. */
export const monthStart = () => new Date(`${today().slice(0, 7)}-01T00:00:00+05:00`).toISOString()
