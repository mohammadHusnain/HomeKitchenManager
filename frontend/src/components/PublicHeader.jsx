import { useState } from 'react'
import { Link, NavLink } from 'react-router'
import { Menu } from 'lucide-react'
import { Button } from './Button.jsx'
import { Drawer } from './Dialog.jsx'
import { IconButton } from './IconButton.jsx'
import { Logo } from './Logo.jsx'

const pages = [
  { to: '/how-it-works', label: 'How it works' },
  { to: '/pricing', label: 'Pricing' },
  { to: '/contact', label: 'Contact' },
]
const look = 'nav-line flex min-h-control items-center rounded-control px-3 font-medium text-ink no-underline'
const phoneLook = 'flex min-h-16 items-center border-b border-line text-2xl font-medium text-ink no-underline aria-[current=page]:text-primary'

export function PublicHeader() {
  const [menuOpen, setMenuOpen] = useState(false)
  const close = () => setMenuOpen(false)
  return (
    <header className="site-header sticky top-0 z-40 border-b border-line bg-surface">
      <div className="mx-auto flex h-header max-w-page items-center justify-between gap-2 px-4 md:px-6">
        <Logo />
        <nav aria-label="Main" className="hidden items-center gap-1 lg:flex">
          <Link to="/#dishes" className={look}>Dishes</Link>
          {pages.map((page) => <NavLink key={page.to} to={page.to} className={look}>{page.label}</NavLink>)}
          <NavLink to="/login" className={look}>Log in</NavLink>
          <Button to="/join" className="ml-2">Register</Button>
        </nav>
        <div className="lg:hidden">
          <IconButton label="Open menu" icon={Menu} onClick={() => setMenuOpen(true)} />
        </div>
      </div>
      <Drawer open={menuOpen} onClose={close} title="Menu">
        <nav aria-label="Phone" className="flex flex-col">
          <Link to="/#dishes" className={phoneLook} onClick={close}>Dishes</Link>
          {pages.map((page) => <NavLink key={page.to} to={page.to} className={phoneLook} onClick={close}>{page.label}</NavLink>)}
          <Button to="/join" size="large" className="mt-6" onClick={close}>Register</Button>
          <Button to="/login" size="large" look="quiet" className="mt-3" onClick={close}>Log in</Button>
        </nav>
      </Drawer>
    </header>
  )
}
