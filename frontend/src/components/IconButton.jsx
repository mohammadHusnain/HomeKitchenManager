import { cx } from '../lib/cx.js'

/** A button that shows only an icon. The label is read aloud and shown on hover. */
export function IconButton({ label, icon: Icon, look = 'quiet', className, ...rest }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={cx(
        'inline-flex size-control shrink-0 items-center justify-center rounded-control transition-colors active:translate-y-px disabled:text-control',
        look === 'danger' ? 'text-danger hover:bg-danger-tint' : 'text-ink hover:bg-primary-tint hover:text-primary',
        className,
      )}
      {...rest}
    >
      <Icon aria-hidden="true" className="size-icon" />
    </button>
  )
}
