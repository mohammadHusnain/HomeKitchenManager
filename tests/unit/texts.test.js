// How money and dates are written on the page. The browser's own formatter is the judge.
import { describe, expect, test } from 'vitest'
import { dayName, dayNameShort, longDate, momentText, shortDate, weekRange } from '../../frontend/src/lib/dates.js'
import { formatPercent, formatRupees, rupeesToPaisa } from '../../frontend/src/lib/money.js'
import { addDays } from '../../shared/dates.js'

// The day and the month are joined with a space that never breaks a line.
const plain = (text) => text.replaceAll('\u00A0', ' ')

describe('money', () => {
  test.each([
    [0, 'Rs 0'], [5, 'Rs 0.05'], [130000, 'Rs 1,300'], [130050, 'Rs 1,300.50'], [123456789, 'Rs 1,234,567.89'], [100000000, 'Rs 1,000,000'], [-2500, '−Rs 25'],
  ])('%i paisa is written as %s', (paisa, text) => expect(formatRupees(paisa)).toBe(text))

  test('groups the digits like the browser does', () => {
    const judge = new Intl.NumberFormat('en-PK', { minimumFractionDigits: 2 })
    for (let paisa = 1; paisa < 1e12; paisa = paisa * 3 + 1) {
      expect(formatRupees(paisa).replace(/^Rs /, '').replace(/^([\d,]+)$/, '$1.00')).toBe(judge.format(paisa / 100))
    }
  })

  test('reads what a person types', () => {
    expect(rupeesToPaisa('1,300.50')).toBe(130050)
    expect(rupeesToPaisa('12.345')).toBeNaN()
    expect(rupeesToPaisa('')).toBeNaN()
    expect(formatPercent(null)).toBe('None')
    expect(formatPercent(-12.5)).toBe('−12.5%')
  })
})

describe('dates', () => {
  test('a whole leap year reads like the browser writes it', () => {
    const judge = (options) => new Intl.DateTimeFormat('en-US', { timeZone: 'UTC', ...options })
    const [weekday, month] = [judge({ weekday: 'long' }), judge({ month: 'long' })]
    for (let index = 0; index < 366; index += 1) {
      const date = addDays('2028-01-01', index)
      const day = new Date(`${date}T00:00:00Z`)
      expect(dayName(date)).toBe(weekday.format(day))
      expect(dayNameShort(date)).toBe(weekday.format(day).slice(0, 3))
      expect(plain(longDate(date))).toBe(`${weekday.format(day)} ${day.getUTCDate()} ${month.format(day)}`)
      expect(plain(shortDate(date))).toBe(`${day.getUTCDate()} ${month.format(day).slice(0, 3)}`)
    }
  })

  test('a week can end in the next year', () => expect(plain(weekRange('2026-12-28', '2027-01-03'))).toBe('28 Dec to 3 Jan 2027'))

  test.each([
    ['2026-12-28T16:00:00Z', '28 Dec, 9:00 pm'], ['2026-12-28T19:05:00Z', '29 Dec, 12:05 am'], ['2026-12-28T07:30:00Z', '28 Dec, 12:30 pm'], ['2026-12-27T21:00:00+05:00', '27 Dec, 9:00 pm'],
  ])('%s is shown in Pakistan time', (iso, text) => expect(plain(momentText(iso))).toBe(text))
})
