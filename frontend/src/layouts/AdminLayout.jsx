import { ChartNoAxesColumn, Store } from 'lucide-react'
import { AppLayout } from './AppLayout.jsx'

const overview = { to: '/admin', end: true, label: 'Overview', icon: ChartNoAxesColumn }
const kitchens = { to: '/admin/kitchens', label: 'Kitchens', icon: Store }

export function AdminLayout() {
  return <AppLayout links={[overview, kitchens]} bottom={[overview, kitchens]} more={[]} />
}
