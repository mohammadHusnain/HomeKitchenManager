import { Bike, ChartNoAxesColumn, LifeBuoy, LogOut, PackageSearch, Store } from 'lucide-react'
import { RequireRole } from '../components/RequireRole.jsx'
import { TopBar } from '../components/TopBar.jsx'
import { logOut } from '../lib/api.js'
import { useCounts } from '../lib/queries.js'
import { AppLayout } from './AppLayout.jsx'

const overview = { to: '/admin', end: true, label: 'Overview', icon: ChartNoAxesColumn }
const kitchens = { to: '/admin/kitchens', label: 'Kitchens', icon: Store }
const deliveries = { to: '/admin/deliveries', label: 'Deliveries', icon: PackageSearch }
const riders = { to: '/admin/riders', label: 'Riders', icon: Bike }
const leave = { label: 'Log out', icon: LogOut, onClick: logOut }

export default function AdminLayout() {
  return <RequireRole role="admin"><AdminFrame /></RequireRole>
}

function AdminFrame() {
  const support = { to: '/admin/support', label: 'Support', icon: LifeBuoy, count: useCounts().messages }
  return <AppLayout links={[overview, deliveries, riders, kitchens, support]} extra={[leave]} bottom={[overview, deliveries, riders, support]} more={[kitchens, leave]} toolbar={<TopBar home="/admin" />} account={<p className="font-semibold">Admin</p>} />
}
