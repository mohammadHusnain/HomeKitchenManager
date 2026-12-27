import { Link } from 'react-router'
import { cx } from '../lib/cx.js'

const base = 'rounded-control font-semibold text-primary underline decoration-control underline-offset-4 transition-colors hover:text-primary-strong hover:decoration-primary'

/** A link inside text. */
export function TextLink({ to, href, className, ...rest }) {
  if (href) return <a href={href} className={cx(base, className)} {...rest} />
  return <Link to={to} className={cx(base, className)} {...rest} />
}
