import { useState } from 'react'
import { NavLink, useLocation } from 'react-router'
import { Ellipsis } from 'lucide-react'
import { cx } from '../lib/cx.js'
import { Drawer } from './Dialog.jsx'
import { Logo } from './Logo.jsx'

const rowLook = ({ isActive }) => cx(
  'flex min-h-control w-full items-center gap-3 rounded-control border-l-4 px-3 text-left font-semibold no-underline transition-colors hover:bg-primary-tint hover:text-primary',
  isActive ? 'border-primary bg-primary-tint text-primary' : 'border-surface text-ink',
)

function NavRows({ links, onNavigate }) {
  return links.map(({ to, end, label, icon: Icon, onClick }) => {
    const inside = <><Icon aria-hidden="true" className="size-icon shrink-0" />{label}</>
    if (onClick) return <button key={label} type="button" className={rowLook({})} onClick={onClick}>{inside}</button>
    return <NavLink key={label} to={to} end={end} className={rowLook} onClick={onNavigate}>{inside}</NavLink>
  })
}

/** The left column on computers. `account` is shown at the bottom. */
export function Sidebar({ links, extra = [], account }) {
  return (
    <header className="sticky top-0 hidden h-dvh w-sidebar shrink-0 flex-col gap-4 overflow-y-auto border-r border-line bg-surface p-3 lg:flex print:hidden">
      <Logo short to={links[0].to} />
      <nav aria-label="App" className="flex flex-col gap-1"><NavRows links={links} /></nav>
      <div className="mt-auto flex flex-col gap-1 border-t border-line pt-3">
        {account && <div className="px-3 pb-2">{account}</div>}
        <NavRows links={extra} />
      </div>
    </header>
  )
}

/** Up to four links on phones, and a More button for the rest. */
export function BottomBar({ links, more }) {
  const [open, setOpen] = useState(false)
  const { pathname } = useLocation()
  const moreIsCurrent = more.some((link) => link.to && pathname.startsWith(link.to))
  const look = (active) => cx(
    'flex min-h-16 min-w-0 flex-1 flex-col items-center justify-center gap-1 border-t-4 text-sm font-semibold no-underline transition-colors',
    active ? 'border-primary text-primary' : 'border-surface text-muted',
  )
  return (
    <nav aria-label="App" className="bottom-bar fixed inset-x-0 bottom-0 z-40 flex border-t border-line bg-surface lg:hidden print:hidden">
      {links.map(({ to, end, label, icon: Icon }) => (
        <NavLink key={to} to={to} end={end} className={({ isActive }) => look(isActive)}>
          <Icon aria-hidden="true" className="size-icon" />{label}
        </NavLink>
      ))}
      <button type="button" className={look(moreIsCurrent)} aria-haspopup="dialog" onClick={() => setOpen(true)}>
        <Ellipsis aria-hidden="true" className="size-icon" />More
      </button>
      <Drawer open={open} onClose={() => setOpen(false)} title="More">
        <div className="flex flex-col gap-1"><NavRows links={more} onNavigate={() => setOpen(false)} /></div>
      </Drawer>
    </nav>
  )
}
