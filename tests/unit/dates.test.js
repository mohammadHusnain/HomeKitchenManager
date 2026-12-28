import { describe, expect, test } from 'vitest'
import { addDays, closesAt, isClosed, isRealDate, mondayOf, sevenDays, todayInPakistan } from '../../shared/dates.js'

describe('Dates in Pakistan', () => {
  test('the day changes at midnight in Pakistan, which is 19:00 UTC', () => {
    expect(todayInPakistan(new Date('2026-12-28T18:59:59Z'))).toBe('2026-12-28')
    expect(todayInPakistan(new Date('2026-12-28T19:00:00Z'))).toBe('2026-12-29')
  })

  test('a week starts on Monday, also when it crosses a year', () => {
    expect(mondayOf('2026-12-28')).toBe('2026-12-28')
    expect(mondayOf('2027-01-03')).toBe('2026-12-28')
    expect(mondayOf('2027-01-04')).toBe('2027-01-04')
    expect(sevenDays('2026-12-28').at(-1)).toBe('2027-01-03')
    expect(addDays('2028-02-28', 1)).toBe('2028-02-29')
  })

  test('orders close the evening before, and exactly at that time is too late', () => {
    expect(closesAt('2027-01-01', '21:00')).toBe('2026-12-31T21:00:00+05:00')
    expect(isClosed('2026-12-29', '21:00', new Date('2026-12-28T15:59:59Z'))).toBe(false)
    expect(isClosed('2026-12-29', '21:00', new Date('2026-12-28T16:00:00Z'))).toBe(true)
  })
})

test('only real days are dates', () => {
  expect(['2026-12-28', '2028-02-29', '2026-02-29', '2026-13-01', 'soon', '', '2026-1-1'].map(isRealDate)).toEqual([true, true, false, false, false, false, false])
})
