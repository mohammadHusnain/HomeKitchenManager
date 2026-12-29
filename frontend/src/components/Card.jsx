import { cx } from '../lib/cx.js'

/** A white box for one topic. Do not put a card inside a card. */
export function Card({ title, action, className, children }) {
  return (
    <section className={cx('rounded-card bg-surface p-card', className)}>
      {(title || action) && (
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          {title && <h2 className="text-xl">{title}</h2>}
          {action}
        </div>
      )}
      {children}
    </section>
  )
}
