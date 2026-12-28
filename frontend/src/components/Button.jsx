import { Link } from 'react-router'
import { cx } from '../lib/cx.js'

const looks = {
  main: 'glow bg-primary text-surface hover:bg-primary-strong',
  // On dark or colored backgrounds.
  light: 'glow bg-surface text-ink hover:bg-turmeric',
  accent: 'glow bg-turmeric text-ink hover:bg-surface',
  quiet: 'border border-control/50 bg-surface text-ink hover:border-primary hover:bg-primary-tint hover:text-primary',
  danger: 'bg-danger text-surface hover:bg-danger-strong',
}

const sizes = { normal: 'min-h-control px-6', large: 'min-h-12 px-8 text-lg', icon: 'size-control shrink-0' }

/**
 * The only button. With `to` it is a page link, with `href` a normal link.
 * While loading it keeps the focus, but ignores clicks.
 */
export function Button({ look = 'main', size = 'normal', loading = false, loadingText = 'Saving…', icon: Icon, to, href, className, children, onClick, type = 'button', ...rest }) {
  const classes = cx(
    'inline-flex items-center justify-center gap-2 rounded-full text-center font-semibold no-underline transition-[color,background-color,border-color,transform]',
    'active:scale-[0.98] disabled:border-line disabled:bg-line disabled:text-muted aria-disabled:cursor-progress',
    sizes[size],
    looks[look],
    className,
  )
  const content = (
    <>
      {Icon && !loading && <Icon aria-hidden="true" className="size-icon shrink-0" />}
      {loading ? loadingText : children}
    </>
  )
  if (to) return <Link to={to} className={classes} onClick={onClick} {...rest}>{content}</Link>
  if (href) return <a href={href} className={classes} onClick={onClick} {...rest}>{content}</a>

  const handleClick = (event) => (loading ? event.preventDefault() : onClick?.(event))
  return (
    <button type={type} className={classes} onClick={handleClick} aria-disabled={loading || undefined} {...rest}>
      {content}
    </button>
  )
}
