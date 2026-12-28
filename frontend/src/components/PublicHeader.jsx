import { useState } from 'react'
import { NavLink } from 'react-router'
import { Menu } from 'lucide-react'
import { cx } from '../lib/cx.js'
import { Button } from './Button.jsx'
import { Drawer } from './Dialog.jsx'
import { IconButton } from './IconButton.jsx'
import { Logo } from './Logo.jsx'

const pages = [
  { to: '/how-it-works', label: 'How it works' },
  { to: '/pricing', label: 'Pricing' },
  { to: '/contact', label: 'Contact' },
]

const linkLook = ({ isActive }) => cx(
  'flex min-h-control items-center rounded-control px-3 font-semibold no-underline transition-colors hover:text-primary',
  isActive ? 'text-primary underline decoration-2 underline-offset-8' : 'text-ink',
)

export function PublicHeader() {
  const [menuOpen, setMenuOpen] = useState(false)
  const close = () => setMenuOpen(false)
  return (
    <header className="border-b border-line bg-surface">
      <div className="mx-auto flex min-h-16 max-w-page items-center justify-between gap-2 px-4 md:px-6">
        <Logo short />
        <nav aria-label="Main" className="hidden items-center gap-1 md:flex">
          {pages.map((page) => <NavLink key={page.to} to={page.to} className={linkLook}>{page.label}</NavLink>)}
          <NavLink to="/login" className={linkLook}>Log in</NavLink>
          <Button to="/signup" className="ml-2">Start free</Button>
        </nav>
        <div className="md:hidden">
          <IconButton label="Open menu" icon={Menu} onClick={() => setMenuOpen(true)} />
        </div>
      </div>
      <Drawer open={menuOpen} onClose={close} title="Menu">
        <nav aria-label="Phone" className="flex flex-col gap-2">
          {pages.map((page) => <NavLink key={page.to} to={page.to} className={linkLook} onClick={close}>{page.label}</NavLink>)}
          <Button to="/login" look="quiet" onClick={close}>Log in</Button>
          <Button to="/signup" onClick={close}>Start free</Button>
        </nav>
      </Drawer>
    </header>
  )
}
