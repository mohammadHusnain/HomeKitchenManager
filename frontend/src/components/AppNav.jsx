import { useState } from 'react'
import { NavLink, useLocation } from 'react-router'
import { Ellipsis } from 'lucide-react'
import { cx } from '../lib/cx.js'
import { Drawer } from './Dialog.jsx'
import { Logo } from './Logo.jsx'

const row = 'flex min-h-control w-full items-center gap-3 rounded-full px-4 text-left font-medium no-underline transition-colors'
const darkRow = ({ isActive }) => cx(row, isActive ? 'bg-turmeric text-ink' : 'text-surface hover:bg-surface/10')
const lightRow = ({ isActive }) => cx(row, isActive ? 'bg-primary text-surface' : 'text-ink hover:bg-primary-tint')

function NavRows({ links, onNavigate, dark = false }) {
  const rowLook = dark ? darkRow : lightRow
  return links.map(({ to, end, label, icon: Icon, onClick }) => {
    const inside = <><Icon aria-hidden="true" className="size-icon shrink-0" />{label}</>
    if (onClick) return <button key={label} type="button" className={rowLook({})} onClick={onClick}>{inside}</button>
    return <NavLink key={label} to={to} end={end} className={rowLook} onClick={onNavigate}>{inside}</NavLink>
  })
}

/** The left column on computers. `account` is shown at the bottom. */
export function Sidebar({ links, extra = [], account }) {
  return (
    <header className="on-dark sticky top-0 hidden h-dvh w-sidebar shrink-0 flex-col gap-4 overflow-y-auto bg-night p-4 text-surface lg:flex print:hidden">
      <Logo tone="light" to={links[0].to} />
      <nav aria-label="App" className="mt-4 flex flex-col gap-1"><NavRows dark links={links} /></nav>
      <div className="mt-auto flex flex-col gap-1 border-t border-surface/20 pt-4">
        {account && <div className="px-4 pb-2">{account}</div>}
        <NavRows dark links={extra} />
      </div>
    </header>
  )
}

const isBarLinkActive = (pathname, to, end) => (end ? pathname === to : pathname.startsWith(to))

/** The icon stands on a filled pill when its page is open. */
function BarIcon({ icon: Icon, active }) {
  return <span className={cx('flex h-8 w-control items-center justify-center rounded-full transition-colors', active && 'bg-primary text-surface')}><Icon aria-hidden="true" className="size-icon" /></span>
}

/** Up to four links on phones, and a More button for the rest. */
export function BottomBar({ links, more }) {
  const [open, setOpen] = useState(false)
  const { pathname } = useLocation()
  const moreIsCurrent = more.some((link) => link.to && pathname.startsWith(link.to))
  const look = (active) => cx(
    'flex min-h-16 min-w-0 flex-auto flex-col items-center justify-center gap-1 text-sm font-medium tracking-tight no-underline transition-colors',
    active ? 'text-primary' : 'text-muted',
  )
  return (
    <nav aria-label="App" className="phone-bar fixed inset-x-0 bottom-0 z-40 flex border-t border-line bg-surface lg:hidden print:hidden">
      {links.map(({ to, end, label, icon: Icon }) => (
        <NavLink key={to} to={to} end={end} className={({ isActive }) => look(isActive)}>
          <BarIcon icon={Icon} active={isBarLinkActive(pathname, to, end)} />{label}
        </NavLink>
      ))}
      <button type="button" className={look(moreIsCurrent)} aria-haspopup="dialog" onClick={() => setOpen(true)}>
        <BarIcon icon={Ellipsis} active={moreIsCurrent} />More
      </button>
      <Drawer open={open} onClose={() => setOpen(false)} title="More">
        <div className="flex flex-col gap-1"><NavRows links={more} onNavigate={() => setOpen(false)} /></div>
      </Drawer>
    </nav>
  )
}
