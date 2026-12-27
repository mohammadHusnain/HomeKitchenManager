import { CircleAlert, CircleCheck, Info, TriangleAlert } from 'lucide-react'
import { cx } from '../lib/cx.js'

const looks = {
  info: ['border-control bg-surface', 'text-primary', Info],
  good: ['border-coriander bg-coriander-tint', 'text-coriander', CircleCheck],
  attention: ['border-turmeric bg-turmeric-tint', 'text-ink', TriangleAlert],
  bad: ['border-danger bg-danger-tint', 'text-danger', CircleAlert],
}

/** A message inside the page. Errors are read aloud as soon as they appear. */
export function Alert({ tone = 'info', title, action, children }) {
  const [box, iconColor, Icon] = looks[tone]
  return (
    <div role={tone === 'bad' ? 'alert' : undefined} className={cx('flex items-start gap-3 rounded-card border p-4', box)}>
      <Icon aria-hidden="true" className={cx('mt-1 size-4 shrink-0', iconColor)} />
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        {title && <p className="font-semibold">{title}</p>}
        {children && <div>{children}</div>}
        {action && <div className="mt-2">{action}</div>}
      </div>
    </div>
  )
}
