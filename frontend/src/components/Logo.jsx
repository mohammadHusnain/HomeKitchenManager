import { Link } from 'react-router'
import { cx } from '../lib/cx.js'

/** The name beside a tiny price bar. */
export function Logo({ to = '/', short = false }) {
  return (
    <Link to={to} className="flex min-h-control items-center gap-2 rounded-control text-ink no-underline" aria-label="Home Kitchen Manager">
      <span aria-hidden="true" className="flex h-4 w-8 shrink-0 gap-px overflow-hidden rounded-control">
        <span className="w-1/2 bg-aubergine" />
        <span className="w-1/6 bg-turmeric" />
        <span className="w-1/3 bg-coriander" />
      </span>
      <span className="font-heading text-lg font-bold whitespace-nowrap">
        <span className={cx(short && 'sr-only sm:not-sr-only')}>Home </span>Kitchen Manager
      </span>
    </Link>
  )
}
