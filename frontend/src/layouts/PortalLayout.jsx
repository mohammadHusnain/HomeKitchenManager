import { ClipboardList, House, LogOut, MessagesSquare, ShoppingBag, UserRound, UtensilsCrossed } from 'lucide-react'
import { Link } from 'react-router'
import { Count } from '../components/AppNav.jsx'
import { Avatar } from '../components/Avatar.jsx'
import { RequireRole } from '../components/RequireRole.jsx'
import { TopBar } from '../components/TopBar.jsx'
import { logOut } from '../lib/api.js'
import { useCounts, useMe } from '../lib/queries.js'
import { AppLayout } from './AppLayout.jsx'

const home = { to: '/portal', end: true, label: 'Home', icon: House }
const menu = { to: '/portal/menu', label: 'Menu', icon: UtensilsCrossed }
const orders = { to: '/portal/orders', label: 'Orders', icon: ClipboardList }
const profile = { to: '/portal/profile', label: 'Profile', icon: UserRound }
const leave = { label: 'Log out', icon: LogOut, onClick: logOut }

export default function PortalLayout() {
  return <RequireRole role="customer"><PortalFrame /></RequireRole>
}

function PortalFrame() {
  const { user } = useMe().data
  const counts = useCounts()
  const messages = { to: '/portal/messages', label: 'Messages', icon: MessagesSquare, count: counts.messages }
  const pages = [home, menu, orders, messages, profile]
  return (
    <AppLayout
      links={pages}
      extra={[leave]}
      bottom={pages}
      account={<p className="flex items-center gap-3 font-semibold"><Avatar person={user} /><span dir="auto" className="min-w-0">{user.name}</span></p>}
      toolbar={<TopBar home="/portal"><CartLink portions={counts.cart} /></TopBar>}
    />
  )
}

function CartLink({ portions }) {
  return (
    <Link to="/portal/orders/cart" className="inline-flex min-h-control items-center gap-2 rounded-full bg-ink px-4 font-semibold text-surface no-underline transition-colors hover:bg-primary">
      <ShoppingBag aria-hidden="true" className="size-icon" />
      <span className="sr-only sm:not-sr-only">Cart</span>
      <Count what="portions">{portions}</Count>
    </Link>
  )
}
