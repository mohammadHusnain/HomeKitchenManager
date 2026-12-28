import { ChartNoAxesColumn, LifeBuoy, LogOut, Store } from 'lucide-react'
import { RequireRole } from '../components/RequireRole.jsx'
import { logOut } from '../lib/api.js'
import { useUnreadMessages } from '../lib/messages.js'
import { AppLayout } from './AppLayout.jsx'

const overview = { to: '/admin', end: true, label: 'Overview', icon: ChartNoAxesColumn }
const kitchens = { to: '/admin/kitchens', label: 'Kitchens', icon: Store }
const leave = { label: 'Log out', icon: LogOut, onClick: logOut }

export default function AdminLayout() {
  return <RequireRole role="admin"><AdminFrame /></RequireRole>
}

function AdminFrame() {
  const support = { to: '/admin/support', label: 'Support', icon: LifeBuoy, count: useUnreadMessages() }
  const pages = [overview, support, kitchens]
  return <AppLayout links={pages} extra={[leave]} bottom={pages} more={[leave]} account={<p className="font-semibold">Admin</p>} />
}
