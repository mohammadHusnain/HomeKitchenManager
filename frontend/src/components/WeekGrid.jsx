import { cx } from '../lib/cx.js'
import { dayName, shortDate } from '../lib/dates.js'

/**
 * Monday to Sunday. Ruled rows like a notebook on phones, seven columns on wide screens.
 * Fewer than seven days always stay rows.
 * days: [{ date, ... }]; children(day) draws what is inside a day.
 */
export function WeekGrid({ days, today, children, label = 'Week', showDates = true, heading: Heading = 'h3' }) {
  const isWeek = days.length === 7
  return (
    <ol aria-label={label} className={cx('grid overflow-hidden rounded-card bg-surface', isWeek && 'xl:grid-cols-7')}>
      {days.map((day) => (
        <li key={day.date} className={cx('flex min-w-0 flex-col gap-2 border-b border-line p-3 last:border-b-0 sm:flex-row sm:gap-4', isWeek && 'xl:flex-col xl:gap-2 xl:border-r xl:border-b-0 xl:last:border-r-0', day.is_past && 'bg-line/50', day.date === today && 'bg-turmeric-tint')}>
          <Heading className={cx('flex shrink-0 items-baseline gap-2 text-base sm:w-24 sm:flex-col sm:gap-0', isWeek && 'xl:w-full')}>
            {dayName(day.date)}
            {showDates && <span className="font-body text-sm font-normal text-muted">{shortDate(day.date)}{day.date === today && ', today'}</span>}
          </Heading>
          <div className="min-w-0 flex-1">{children(day)}</div>
        </li>
      ))}
    </ol>
  )
}
