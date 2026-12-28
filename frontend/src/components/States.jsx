import { RotateCw } from 'lucide-react'
import { cx } from '../lib/cx.js'
import { Button } from './Button.jsx'
import { Plate } from './Photo.jsx'

/** Shown when a list has nothing yet. It always says what to do next. `plate` is one of the bowls in photos/plates. */
export function EmptyState({ plate, title, action, children }) {
  return (
    <div className="flex flex-col items-center gap-3 px-4 py-12 text-center">
      {plate && <Plate name={plate} sizes="128px" className="mb-2 size-32" />}
      <h2 className="text-2xl">{title}</h2>
      {children && <p className="max-w-form text-muted">{children}</p>}
      {action && <div className="mt-2">{action}</div>}
    </div>
  )
}

/** Shown when loading failed. */
export function ErrorState({ title = 'This did not load', message, heading: Heading = 'h2', onRetry }) {
  return (
    <div role="alert" className="flex flex-col items-center gap-3 px-4 py-12 text-center">
      <Heading className="text-xl">{title}</Heading>
      <p className="max-w-form text-muted">{message ?? 'Check your internet connection and try again.'}</p>
      {onRetry && <Button look="quiet" icon={RotateCw} onClick={onRetry}>Try again</Button>}
    </div>
  )
}

/** Grey shapes that hold the space while data loads, so nothing jumps. */
export function Skeleton({ rows = 3, className }) {
  return (
    <div role="status" className={cx('flex flex-col gap-3', className)}>
      <span className="sr-only">Loading…</span>
      {Array.from({ length: rows }, (_, index) => (
        <div key={index} aria-hidden="true" className="h-control rounded-control bg-line" />
      ))}
    </div>
  )
}
