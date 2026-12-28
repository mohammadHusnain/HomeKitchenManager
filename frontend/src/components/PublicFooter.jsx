import { Link } from 'react-router'
import { LogoMark } from './Logo.jsx'

const groups = [
  ['For cooks', [['/how-it-works', 'How it works'], ['/pricing', 'Pricing'], ['/signup', 'Start free'], ['/login', 'Log in']]],
  ['For customers', [['/#dishes', 'Dishes this week'], ['/join', 'Make a customer account'], ['/contact', 'Contact and questions']]],
]

export function PublicFooter() {
  return (
    <footer className="mt-auto overflow-clip bg-night text-surface">
      <div className="mx-auto max-w-page px-4 md:px-6">
        <div className="grid gap-12 border-t border-surface/20 py-12 md:grid-cols-2 lg:py-16">
          <p className="max-w-form text-lg">Home Kitchen Manager is a final year project. It never takes real payments, and its demo kitchens are fictional.</p>
          <div className="grid gap-8 sm:grid-cols-2">
            {groups.map(([name, links]) => (
              <nav key={name} aria-label={name}>
                <p className="mb-2 text-surface/70">{name}</p>
                <ul>{links.map(([to, label]) => <li key={to}><Link to={to} className="inline-flex min-h-control items-center rounded-control text-lg text-surface no-underline decoration-turmeric decoration-2 underline-offset-8 hover:underline">{label}</Link></li>)}</ul>
              </nav>
            ))}
          </div>
        </div>
        <p aria-hidden="true" className="footer-name flex items-end gap-4 font-medium whitespace-nowrap"><LogoMark className="footer-mark" />Kitchen Manager</p>
      </div>
    </footer>
  )
}
