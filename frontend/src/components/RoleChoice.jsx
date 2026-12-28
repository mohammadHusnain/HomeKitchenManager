import { ChefHat, ShoppingBag } from 'lucide-react'
import { Link } from 'react-router'
import { cx } from '../lib/cx.js'

const roles = [
  { value: 'customer', label: 'Customer', icon: ShoppingBag },
  { value: 'kitchen', label: 'Kitchen manager', icon: ChefHat },
]

/** "Log in as" and "Register as". `links` holds the address for each role, `state` the page that was wanted before. */
export function RoleChoice({ legend, value, links, state }) {
  return (
    <nav aria-label={legend} className="mb-6">
      <p className="mb-2 font-semibold">{legend}</p>
      <div className="grid grid-cols-2 gap-2">
        {roles.map(({ value: role, label, icon: Icon }) => (
          <Link
            key={role} to={links[role]} state={state} replace aria-current={role === value ? 'true' : undefined}
            className={cx('flex min-h-12 items-center justify-center gap-2 rounded-card border px-2 text-center font-semibold no-underline transition-colors', role === value ? 'border-coffee bg-coffee text-surface' : 'border-line bg-page text-ink hover:border-coffee')}
          >
            <Icon aria-hidden="true" className="hidden size-icon shrink-0 sm:block" />{label}
          </Link>
        ))}
      </div>
    </nav>
  )
}
