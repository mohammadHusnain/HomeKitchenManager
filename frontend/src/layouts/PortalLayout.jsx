import { ClipboardList, House, LogOut, MessagesSquare, ShoppingBag, UserRound, UtensilsCrossed } from 'lucide-react'
import { Link } from 'react-router'
import { Count } from '../components/AppNav.jsx'
import { Avatar } from '../components/Avatar.jsx'
import { Logo } from '../components/Logo.jsx'
import { RequireRole } from '../components/RequireRole.jsx'
import { logOut } from '../lib/api.js'
import { useUnreadMessages } from '../lib/messages.js'
import { useCart, useMe } from '../lib/queries.js'
import { Bell } from '../pages/portal/Bell.jsx'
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
  const messages = { to: '/portal/messages', label: 'Messages', icon: MessagesSquare, count: useUnreadMessages() }
  const pages = [home, menu, orders, messages, profile]
  return (
    <AppLayout
      links={pages}
      extra={[leave]}
      bottom={pages}
      account={<p className="flex items-center gap-3 font-semibold"><Avatar person={user} /><span dir="auto" className="min-w-0">{user.name}</span></p>}
      toolbar={<Toolbar />}
    />
  )
}

/** The bell and the cart, on every page of the portal. */
function Toolbar() {
  const cart = useCart()
  const portions = cart.data?.portions ?? 0
  return (
    <section aria-label="Notifications and cart" className="sticky top-0 z-30 border-b border-line bg-page lg:border-0 print:hidden">
      <div className="mx-auto flex h-header max-w-page items-center gap-2 px-4 md:px-8">
        <div className="mr-auto lg:hidden"><Logo short to="/portal" /></div>
        <div className="flex items-center gap-2 lg:ml-auto">
          <Bell />
          <Link to="/portal/orders/cart" className="inline-flex min-h-control items-center gap-2 rounded-full bg-ink px-4 font-semibold text-surface no-underline transition-colors hover:bg-primary">
            <ShoppingBag aria-hidden="true" className="size-icon" />
            <span className="sr-only sm:not-sr-only">Cart</span>
            {portions > 0 && <Count what="portions">{portions}</Count>}
          </Link>
        </div>
      </div>
    </section>
  )
}
