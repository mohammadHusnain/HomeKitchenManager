import { cx } from '../lib/cx.js'

/** The lid of the pot in the logo, seen from above: cream enamel, a coffee rim and the green knob. */
export function Lid({ className }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 100 100" className={cx('lid', className)}>
      <circle cx="50" cy="50" r="49" className="fill-coffee" />
      <circle cx="50" cy="50" r="46.5" className="fill-surface" />
      <circle cx="50" cy="50" r="37" fill="none" strokeWidth="0.6" className="stroke-line" />
      <circle cx="50" cy="50" r="24" fill="none" strokeWidth="0.6" className="stroke-line" />
      <circle cx="50" cy="26" r="1.3" className="fill-coffee" />
      <circle cx="50" cy="50" r="9.5" className="fill-coffee" />
      <circle cx="50" cy="50" r="6.5" className="fill-matcha" />
    </svg>
  )
}
