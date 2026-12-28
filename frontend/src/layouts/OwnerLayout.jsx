import { BookOpenText, CalendarDays, Carrot, ChartColumn, ClipboardList, ExternalLink, LayoutDashboard, LogOut, MessagesSquare, Settings } from 'lucide-react'
import { Alert } from '../components/Alert.jsx'
import { RequireRole } from '../components/RequireRole.jsx'
import { TopBar } from '../components/TopBar.jsx'
import { logOut } from '../lib/api.js'
import { useCounts, useMe } from '../lib/queries.js'
import { AppLayout } from './AppLayout.jsx'

const dashboard = { to: '/app', end: true, label: 'Dashboard', icon: LayoutDashboard }
const orders = { to: '/app/orders', label: 'Orders', icon: ClipboardList }
const menu = { to: '/app/menu', label: 'Weekly menu', icon: CalendarDays }
const dishes = { to: '/app/dishes', label: 'Dishes', icon: BookOpenText }
const ingredients = { to: '/app/ingredients', label: 'Ingredients', icon: Carrot }
const reports = { to: '/app/reports', label: 'Profit report', icon: ChartColumn }
const settings = { to: '/app/settings', label: 'Settings and plan', icon: Settings }
const leave = { label: 'Log out', icon: LogOut, onClick: logOut }

export default function OwnerLayout() {
  return <RequireRole role="owner"><OwnerFrame /></RequireRole>
}

function OwnerFrame() {
  const { kitchen } = useMe().data
  const messages = { to: '/app/messages', label: 'Messages', icon: MessagesSquare, count: useCounts().messages }
  const publicMenu = { to: `/k/${kitchen.slug}`, label: 'See my menu', icon: ExternalLink }
  return (
    <AppLayout
      links={[dashboard, orders, messages, menu, dishes, ingredients, reports, settings]}
      extra={[publicMenu, leave]}
      bottom={[dashboard, { ...menu, label: 'Menu' }, orders, dishes]}
      more={[messages, ingredients, reports, settings, publicMenu, leave]}
      toolbar={<TopBar home="/app" />}
      account={<p dir="auto" className="font-semibold">{kitchen.name}</p>}
      notice={!kitchen.is_active && (
        <div className="mb-6">
          <Alert tone="attention" title="Your kitchen is switched off">
            Customers cannot see your menu or place orders. You can still work here. Write to us on the contact page if this is a mistake.
          </Alert>
        </div>
      )}
    />
  )
}
