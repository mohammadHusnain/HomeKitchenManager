import { Link } from 'react-router'
import { cx } from '../lib/cx.js'

/** A cooking pot. Its lid is the roof of a house and its knob is the green dot of the brand. */
export function LogoMark({ className = 'size-8' }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 48 48" className={cx('shrink-0', className)}>
      <circle className="fill-matcha" cx="24" cy="6.5" r="4.5" />
      <path fill="currentColor" d="M21.6 13.3a5 5 0 0 1 4.8 0L43 22.4c1.9 1 1.1 3.9-1 3.9H6c-2.1 0-2.9-2.9-1-3.9z" />
      <path fill="currentColor" d="M8 29.5h32V36a9 9 0 0 1-9 9H17a9 9 0 0 1-9-9z" />
      <path fill="currentColor" d="M1.5 31.5a2 2 0 0 1 2-2H6v6H3.5a2 2 0 0 1-2-2zM42 29.5h2.5a2 2 0 0 1 2 2v2a2 2 0 0 1-2 2H42z" />
    </svg>
  )
}

/** The mark beside the name. `tone="light"` is for dark backgrounds. */
export function Logo({ to = '/', short = false, tone = 'dark' }) {
  return (
    <Link to={to} aria-label="Home Kitchen Manager" className={cx('group flex min-h-control items-center gap-2 rounded-control no-underline', tone === 'light' ? 'text-surface' : 'text-ink')}>
      <LogoMark className={cx('transition-transform duration-menu group-hover:-rotate-6', tone === 'light' ? 'size-6 text-surface' : 'size-8 text-coffee')} />
      <span className={cx('font-semibold tracking-tight whitespace-nowrap', tone !== 'light' && 'text-lg')}>
        <span className={cx(short && 'sr-only sm:not-sr-only')}>Home </span>Kitchen Manager
      </span>
    </Link>
  )
}
