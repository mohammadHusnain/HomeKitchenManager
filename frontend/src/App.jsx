import { lazy, Suspense, useEffect } from 'react'
import { Route, Routes, useLocation } from 'react-router'
import { ToastProvider } from './components/Toast.jsx'
import { PublicLayout } from './layouts/PublicLayout.jsx'
import {
  AdminDeliveries, AdminDelivery, AdminLayout, Cart, Checkout, Contact, CustomerLayout, Dashboard, DataLayout, DishEditor, Dishes, ForgotPassword, HowItWorks, Ingredients, Join, Kitchens, KitchenMenu,
  Landing, Login, Messages, NotFound, Orders, Overview, OwnerLayout, PortalHome, PortalKitchens, PortalLayout, PortalMenu, PortalOrder, PortalOrders, Pricing, Profile, Reports, ResetPassword,
  RiderDeliveries, RiderDelivery, RiderHistory, RiderLayout, RiderProfile, Riders, Settings, Signup, TrackOrder, VerifyEmail, WeeklyMenu,
} from './lazy-pages.js'

// The gallery exists only while developing. The production build drops this line and the page.
const Gallery = import.meta.env.DEV ? lazy(() => import('./pages/dev/Gallery.jsx')) : null

/** A new page starts at the top, as it does on any website. */
function ScrollToPlace() {
  const { pathname, hash } = useLocation()
  useEffect(() => { window.scrollTo({ top: 0, behavior: 'instant' }) }, [pathname])
  // A link such as /#dishes moves to that part of the page.
  useEffect(() => { if (hash) document.getElementById(hash.slice(1))?.scrollIntoView() }, [hash])
  return null
}

export function App() {
  return (
    <ToastProvider>
      <ScrollToPlace />
      <Routes>
        {Gallery && <Route path="/dev/components" element={<Suspense><Gallery /></Suspense>} />}
        <Route element={<PublicLayout />}>
          <Route index element={<Landing />} />
          <Route path="/how-it-works" element={<HowItWorks />} />
          <Route path="/pricing" element={<Pricing />} />
          <Route path="/contact" element={<Contact />} />
          <Route path="*" element={<NotFound />} />
        </Route>
        <Route element={<Suspense fallback={<div className="min-h-dvh" />}><DataLayout /></Suspense>}>
          <Route element={<PublicLayout />}>
            <Route path="/signup" element={<Signup />} />
            <Route path="/login" element={<Login />} />
            <Route path="/join" element={<Join />} />
            <Route path="/verify-email" element={<VerifyEmail />} />
            <Route path="/forgot-password" element={<ForgotPassword />} />
            <Route path="/reset-password" element={<ResetPassword />} />
          </Route>
          <Route element={<CustomerLayout />}>
            <Route path="/k/:slug" element={<KitchenMenu />} />
            <Route path="/track/:code" element={<TrackOrder />} />
          </Route>
          <Route path="/portal" element={<PortalLayout />}>
            <Route index element={<PortalHome />} />
            <Route path="menu" element={<PortalMenu key="all" />} />
            <Route path="menu/kitchens" element={<PortalKitchens />} />
            <Route path="menu/kitchens/:slug" element={<PortalMenu key="one" />} />
            <Route path="orders" element={<PortalOrders />} />
            <Route path="orders/cart" element={<Cart />} />
            <Route path="orders/checkout" element={<Checkout />} />
            <Route path="orders/:reference" element={<PortalOrder />} />
            <Route path="messages/:id?" element={<Messages />} />
            <Route path="profile" element={<Profile />} />
          </Route>
          <Route path="/app" element={<OwnerLayout />}>
            <Route index element={<Dashboard />} />
            <Route path="orders" element={<Orders />} />
            <Route path="messages/:id?" element={<Messages />} />
            <Route path="menu" element={<WeeklyMenu />} />
            <Route path="dishes" element={<Dishes />} />
            <Route path="dishes/:id" element={<DishEditor />} />
            <Route path="ingredients" element={<Ingredients />} />
            <Route path="reports" element={<Reports />} />
            <Route path="settings" element={<Settings />} />
          </Route>
          <Route path="/rider" element={<RiderLayout />}>
            <Route index element={<RiderDeliveries />} />
            <Route path="deliveries/:reference" element={<RiderDelivery />} />
            <Route path="history" element={<RiderHistory />} />
            <Route path="messages/:id?" element={<Messages />} />
            <Route path="profile" element={<RiderProfile />} />
          </Route>
          <Route path="/admin" element={<AdminLayout />}>
            <Route index element={<Overview />} />
            <Route path="support/:id?" element={<Messages />} />
            <Route path="kitchens" element={<Kitchens />} />
            <Route path="riders" element={<Riders />} />
            <Route path="deliveries" element={<AdminDeliveries />} />
            <Route path="deliveries/:reference" element={<AdminDelivery />} />
          </Route>
        </Route>
      </Routes>
    </ToastProvider>
  )
}
