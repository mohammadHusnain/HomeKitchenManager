import { Bike, ChefHat, ShoppingBag } from 'lucide-react'
import { Link } from 'react-router'
import { cx } from '../lib/cx.js'

const roles = [
  { value: 'customer', label: 'Customer', icon: ShoppingBag },
  { value: 'kitchen', label: 'Kitchen manager', icon: ChefHat },
  { value: 'rider', label: 'Rider', icon: Bike },
]

/** "Log in as" and "Register as". `links` holds the address for each role that can be chosen, `state` the page that was wanted before. The coffee pill glides to the other role. */
export function RoleChoice({ legend, value, links, state }) {
  const choices = roles.filter((role) => links[role.value])
  return (
    <nav aria-label={legend} className="mb-6">
      <p className="mb-2 font-semibold">{legend}</p>
      {/* Three do not fit in equal parts on a phone, so each gets the width of its words. */}
      <div className={cx('gap-1 rounded-full bg-page p-1', choices.length > 2 ? 'flex *:flex-auto' : 'grid grid-cols-2')}>
        {choices.map(({ value: role, label, icon: Icon }) => (
          <Link
            key={role} to={links[role]} state={state} replace viewTransition aria-current={role === value ? 'true' : undefined}
            className={cx('flex min-h-control items-center justify-center gap-2 rounded-full px-2 text-center font-semibold no-underline transition-colors', role === value ? 'role-pill bg-coffee text-surface' : 'text-ink hover:text-coffee')}
          >
            <Icon aria-hidden="true" className="hidden size-icon shrink-0 sm:block" />{label}
          </Link>
        ))}
      </div>
    </nav>
  )
}
