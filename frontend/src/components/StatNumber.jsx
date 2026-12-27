import { cx } from '../lib/cx.js'

const tones = { plain: 'text-ink', good: 'text-coriander', bad: 'text-danger' }

/** One important number with its name. */
export function StatNumber({ label, note, tone = 'plain', children }) {
  return (
    <div className="flex flex-col gap-1">
      <span className="text-muted">{label}</span>
      <span className={cx('font-heading text-2xl font-bold tabular-nums', tones[tone])}>{children}</span>
      {note && <span className="text-sm text-muted">{note}</span>}
    </div>
  )
}
