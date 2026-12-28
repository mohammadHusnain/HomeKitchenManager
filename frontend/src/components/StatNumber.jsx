import { cx } from '../lib/cx.js'

const tones = { inherit: '', plain: 'text-ink', good: 'text-coriander', bad: 'text-danger' }

/** Numbers next to each other. One that does not fit moves to the next line, so long amounts never touch. */
export function StatRow({ children }) {
  return <div className="flex flex-wrap gap-x-12 gap-y-4">{children}</div>
}

/** One important number with its name. */
export function StatNumber({ label, note, tone = 'plain', large = false, children }) {
  return (
    <div className="flex flex-col gap-1">
      <span className={tone === 'inherit' ? undefined : 'text-muted'}>{label}</span>
      <span className={cx('font-heading font-medium tracking-tight tabular-nums', large ? 'text-3xl md:text-4xl' : 'text-2xl', tones[tone])}>{children}</span>
      {note && <span className={cx('text-sm', tone !== 'inherit' && 'text-muted')}>{note}</span>}
    </div>
  )
}
