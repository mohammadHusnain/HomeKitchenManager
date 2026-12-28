import { ChartNoAxesColumn, LogOut, Store } from 'lucide-react'
import { RequireRole } from '../components/RequireRole.jsx'
import { logOut } from '../lib/api.js'
import { AppLayout } from './AppLayout.jsx'

const overview = { to: '/admin', end: true, label: 'Overview', icon: ChartNoAxesColumn }
const kitchens = { to: '/admin/kitchens', label: 'Kitchens', icon: Store }
const leave = { label: 'Log out', icon: LogOut, onClick: logOut }

export default function AdminLayout() {
  return (
    <RequireRole role="admin">
      <AppLayout links={[overview, kitchens]} extra={[leave]} bottom={[overview, kitchens]} more={[leave]} account={<p className="font-semibold">Admin</p>} />
    </RequireRole>
  )
}
