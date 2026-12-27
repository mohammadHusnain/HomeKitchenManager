import { BookOpenText, CalendarDays, Carrot, ChartColumn, ClipboardList, LayoutDashboard, Settings } from 'lucide-react'
import { AppLayout } from './AppLayout.jsx'

const dashboard = { to: '/app', end: true, label: 'Dashboard', icon: LayoutDashboard }
const orders = { to: '/app/orders', label: 'Orders', icon: ClipboardList }
const menu = { to: '/app/menu', label: 'Weekly menu', icon: CalendarDays }
const dishes = { to: '/app/dishes', label: 'Dishes', icon: BookOpenText }
const ingredients = { to: '/app/ingredients', label: 'Ingredients', icon: Carrot }
const reports = { to: '/app/reports', label: 'Profit report', icon: ChartColumn }
const settings = { to: '/app/settings', label: 'Settings and plan', icon: Settings }

export function OwnerLayout() {
  return (
    <AppLayout
      links={[dashboard, orders, menu, dishes, ingredients, reports, settings]}
      bottom={[dashboard, { ...menu, label: 'Menu' }, orders, dishes]}
      more={[ingredients, reports, settings]}
    />
  )
}
