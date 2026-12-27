import { createElement, lazy, useState } from 'react'
import { matchPath } from 'react-router'

const downloads = []

/**
 * Every page is its own small file. The addresses say where it is used, such as "/app/orders" or "/app/*".
 * React waits 300 ms after it has shown an empty place for a lazy page. A page that is already here
 * is therefore drawn directly, without that wait.
 */
function page(addresses, download) {
  let ready = null
  const load = async () => {
    const file = await download()
    ready = file.default
    return file
  }
  downloads.push({ addresses: [addresses].flat(), load })
  const LazyPage = lazy(load)
  return function Page() {
    // Decided once, so a page never starts again while someone is using it.
    const [Content] = useState(() => ready ?? LazyPage)
    return createElement(Content)
  }
}

export const Landing = page('/', () => import('./pages/Landing.jsx'))
export const HowItWorks = page('/how-it-works', () => import('./pages/HowItWorks.jsx'))
export const Pricing = page('/pricing', () => import('./pages/Pricing.jsx'))
export const Contact = page('/contact', () => import('./pages/Contact.jsx'))
export const NotFound = page([], () => import('./pages/NotFound.jsx'))

export const DataLayout = page(['/signup', '/login', '/k/*', '/track/*', '/app/*', '/admin/*'], () => import('./layouts/DataLayout.jsx'))
export const Signup = page('/signup', () => import('./pages/Signup.jsx'))
export const Login = page('/login', () => import('./pages/Login.jsx'))

export const CustomerLayout = page(['/k/*', '/track/*'], () => import('./layouts/CustomerLayout.jsx'))
export const KitchenMenu = page('/k/:slug', () => import('./pages/customer/KitchenMenu.jsx'))
export const TrackOrder = page('/track/:code', () => import('./pages/customer/TrackOrder.jsx'))

export const OwnerLayout = page('/app/*', () => import('./layouts/OwnerLayout.jsx'))
export const Dashboard = page('/app', () => import('./pages/owner/Dashboard.jsx'))
export const Orders = page('/app/orders', () => import('./pages/owner/Orders.jsx'))
export const WeeklyMenu = page('/app/menu', () => import('./pages/owner/WeeklyMenu.jsx'))
export const Dishes = page('/app/dishes', () => import('./pages/owner/Dishes.jsx'))
export const DishEditor = page('/app/dishes/:id', () => import('./pages/owner/DishEditor.jsx'))
export const Ingredients = page('/app/ingredients', () => import('./pages/owner/Ingredients.jsx'))
export const Reports = page('/app/reports', () => import('./pages/owner/Reports.jsx'))
export const Settings = page('/app/settings', () => import('./pages/owner/Settings.jsx'))

export const AdminLayout = page('/admin/*', () => import('./layouts/AdminLayout.jsx'))
export const Overview = page('/admin', () => import('./pages/admin/Overview.jsx'))
export const Kitchens = page('/admin/kitchens', () => import('./pages/admin/Kitchens.jsx'))

// The first data is asked for while these files are still on their way.
downloads.push({
  addresses: ['/app/*', '/admin/*', '/k/:slug'],
  load: async () => (await import('./lib/queries.js')).startFirstRequest(window.location.pathname),
})

/**
 * Downloads everything that the first page needs, at the same time.
 * Without this, the page would wait for its layout, and the layout for its own frame.
 */
export const downloadFirstPage = (path) => Promise.all(
  downloads.filter(({ addresses }) => addresses.some((address) => matchPath(address, path))).map(({ load }) => load()),
)
