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

export const DataLayout = page(['/signup', '/login', '/join', '/verify-email', '/forgot-password', '/reset-password', '/portal/*', '/k/*', '/track/*', '/app/*', '/rider/*', '/admin/*'], () => import('./layouts/DataLayout.jsx'))
export const Signup = page('/signup', () => import('./pages/Signup.jsx'))
export const Login = page('/login', () => import('./pages/Login.jsx'))

export const Join = page('/join', () => import('./pages/account/Join.jsx'))
export const VerifyEmail = page('/verify-email', () => import('./pages/account/VerifyEmail.jsx'))
export const ForgotPassword = page('/forgot-password', () => import('./pages/account/ForgotPassword.jsx'))
export const ResetPassword = page('/reset-password', () => import('./pages/account/ResetPassword.jsx'))

export const PortalLayout = page('/portal/*', () => import('./layouts/PortalLayout.jsx'))
export const PortalHome = page('/portal', () => import('./pages/portal/Home.jsx'))
export const PortalMenu = page(['/portal/menu', '/portal/menu/kitchens/:slug'], () => import('./pages/portal/Menu.jsx'))
export const PortalKitchens = page('/portal/menu/kitchens', () => import('./pages/portal/Kitchens.jsx'))
export const PortalOrders = page('/portal/orders', () => import('./pages/portal/Orders.jsx'))
export const PortalOrder = page('/portal/orders/:reference', () => import('./pages/portal/Order.jsx'))
export const Cart = page('/portal/orders/cart', () => import('./pages/portal/Cart.jsx'))
export const Checkout = page('/portal/orders/checkout', () => import('./pages/portal/Checkout.jsx'))
export const Profile = page('/portal/profile', () => import('./pages/portal/Profile.jsx'))
export const Messages = page(['/portal/messages/*', '/app/messages/*', '/rider/messages/*', '/admin/support/*'], () => import('./pages/messages/Messages.jsx'))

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

export const RiderLayout = page('/rider/*', () => import('./layouts/RiderLayout.jsx'))
export const RiderDeliveries = page('/rider', () => import('./pages/rider/Deliveries.jsx'))
export const RiderDelivery = page('/rider/deliveries/:reference', () => import('./pages/rider/Delivery.jsx'))
export const RiderHistory = page('/rider/history', () => import('./pages/rider/History.jsx'))
export const RiderProfile = page('/rider/profile', () => import('./pages/rider/Profile.jsx'))

export const AdminLayout = page('/admin/*', () => import('./layouts/AdminLayout.jsx'))
export const Overview = page('/admin', () => import('./pages/admin/Overview.jsx'))
export const Kitchens = page('/admin/kitchens', () => import('./pages/admin/Kitchens.jsx'))
export const Riders = page('/admin/riders', () => import('./pages/admin/Riders.jsx'))
export const AdminDeliveries = page('/admin/deliveries', () => import('./pages/admin/Deliveries.jsx'))
export const AdminDelivery = page('/admin/deliveries/:reference', () => import('./pages/admin/Delivery.jsx'))

// The first data is asked for while these files are still on their way.
downloads.push({
  addresses: ['/app/*', '/admin/*', '/portal/*', '/rider/*', '/k/:slug'],
  load: async () => (await import('./lib/queries.js')).startFirstRequest(window.location.pathname),
})

/** Registering and logging in follow each other, so one page fetches the others in advance. */
const accountPages = ['/login', '/join', '/signup']
export const downloadAccountPages = () => Promise.all(accountPages.map(downloadFirstPage)).catch(() => {})

/**
 * Downloads everything that the first page needs, at the same time.
 * Without this, the page would wait for its layout, and the layout for its own frame.
 */
export const downloadFirstPage = (path) => Promise.all(
  downloads.filter(({ addresses }) => addresses.some((address) => matchPath(address, path))).map(({ load }) => load()),
)
