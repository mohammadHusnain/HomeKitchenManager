import { cx } from '../lib/cx.js'

/** A white box for one topic. Do not put a card inside a card. */
export function Card({ title, action, className, children }) {
  return (
    <section className={cx('rounded-card border border-line bg-surface p-4 md:p-6', className)}>
      {(title || action) && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          {title && <h2 className="text-xl">{title}</h2>}
          {action}
        </div>
      )}
      {children}
    </section>
  )
}
