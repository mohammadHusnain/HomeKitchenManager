import { NavLink } from 'react-router'
import { Button } from '../../components/Button.jsx'
import { cx } from '../../lib/cx.js'

const links = [{ to: '/portal/menu', label: 'All dishes' }, { to: '/portal/menu/kitchens', label: 'Kitchens' }]

/** The menu has two views: every dish, or one kitchen after the other. */
export function MenuLinks() {
  return (
    <nav aria-label="Menu" className="mb-4 flex gap-2">
      {links.map(({ to, label }) => (
        <NavLink key={to} to={to} end className={({ isActive }) => cx('inline-flex min-h-control items-center rounded-full border px-4 font-semibold no-underline transition-colors', isActive ? 'border-primary bg-primary text-surface' : 'border-line bg-surface text-ink hover:border-primary hover:bg-primary-tint')}>{label}</NavLink>
      ))}
    </nav>
  )
}

export function PageButtons({ data, onTurn }) {
  if (data.pages <= 1) return null
  return (
    <nav aria-label="Pages" className="mt-6 flex items-center justify-center gap-4">
      <Button look="quiet" disabled={data.page <= 1} onClick={() => onTurn(data.page - 1)}>Back</Button>
      <span className="tabular-nums">Page {data.page} of {data.pages}</span>
      <Button look="quiet" disabled={data.page >= data.pages} onClick={() => onTurn(data.page + 1)}>Next</Button>
    </nav>
  )
}

export const pageNumber = (params) => (/^[1-9]\d{0,3}$/.test(params.get('page') ?? '') ? params.get('page') : '')
