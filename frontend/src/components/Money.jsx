import { cx } from '../lib/cx.js'
import { formatRupees } from '../lib/money.js'

/** The only way to show rupees. `paisa` is a whole number of paisa. */
export function Money({ paisa, className }) {
  return <span className={cx('whitespace-nowrap tabular-nums', className)}>{formatRupees(paisa)}</span>
}
