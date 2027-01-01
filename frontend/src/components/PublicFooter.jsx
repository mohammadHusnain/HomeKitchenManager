import { Link } from 'react-router'

const groups = [
  ['Explore', [['/#dishes', 'Dishes this week'], ['/how-it-works', 'How it works'], ['/pricing', 'Pricing'], ['/contact', 'Contact and questions']]],
  ['Customers', [['/login?as=customer', 'Log in as a customer'], ['/join', 'Register as a customer']]],
  ['Kitchen managers', [['/login?as=kitchen', 'Log in as a kitchen manager'], ['/signup', 'Register your kitchen']]],
  ['Riders', [['/login?as=rider', 'Log in as a rider']]],
]

export function PublicFooter() {
  return (
    <footer className="on-dark mt-auto bg-night text-surface">
      <div className="mx-auto grid max-w-page gap-8 px-4 py-12 sm:grid-cols-2 lg:grid-cols-4 md:px-6">
        {groups.map(([name, links]) => (
          <nav key={name} aria-label={name}>
            <p className="mb-2 font-semibold text-matcha">{name}</p>
            <ul>{links.map(([to, label]) => <li key={to}><Link to={to} className="inline-flex min-h-control items-center rounded-control text-surface no-underline decoration-matcha decoration-2 underline-offset-8 hover:underline">{label}</Link></li>)}</ul>
          </nav>
        ))}
      </div>
    </footer>
  )
}
