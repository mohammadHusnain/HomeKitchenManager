import { lazy, Suspense, useEffect } from 'react'
import { Route, Routes, useLocation } from 'react-router'
import { ToastProvider } from './components/Toast.jsx'
import { PublicLayout } from './layouts/PublicLayout.jsx'

// Every page is its own small file, downloaded when it is opened.
const Landing = lazy(() => import('./pages/Landing.jsx'))
const HowItWorks = lazy(() => import('./pages/HowItWorks.jsx'))
const Pricing = lazy(() => import('./pages/Pricing.jsx'))
const Contact = lazy(() => import('./pages/Contact.jsx'))
const NotFound = lazy(() => import('./pages/NotFound.jsx'))

const DataLayout = lazy(() => import('./layouts/DataLayout.jsx'))
const Signup = lazy(() => import('./pages/Signup.jsx'))
const Login = lazy(() => import('./pages/Login.jsx'))

const CustomerLayout = lazy(() => import('./layouts/CustomerLayout.jsx'))
const KitchenMenu = lazy(() => import('./pages/customer/KitchenMenu.jsx'))
const TrackOrder = lazy(() => import('./pages/customer/TrackOrder.jsx'))

const OwnerLayout = lazy(() => import('./layouts/OwnerLayout.jsx'))
const Dashboard = lazy(() => import('./pages/owner/Dashboard.jsx'))
const Orders = lazy(() => import('./pages/owner/Orders.jsx'))
const WeeklyMenu = lazy(() => import('./pages/owner/WeeklyMenu.jsx'))
const Dishes = lazy(() => import('./pages/owner/Dishes.jsx'))
const DishEditor = lazy(() => import('./pages/owner/DishEditor.jsx'))
const Ingredients = lazy(() => import('./pages/owner/Ingredients.jsx'))
const Reports = lazy(() => import('./pages/owner/Reports.jsx'))
const Settings = lazy(() => import('./pages/owner/Settings.jsx'))

const AdminLayout = lazy(() => import('./layouts/AdminLayout.jsx'))
const Overview = lazy(() => import('./pages/admin/Overview.jsx'))
const Kitchens = lazy(() => import('./pages/admin/Kitchens.jsx'))

// The gallery exists only while developing. The production build drops this line and the page.
const Gallery = import.meta.env.DEV ? lazy(() => import('./pages/dev/Gallery.jsx')) : null
const isSample = import.meta.env.DEV && import.meta.env.VITE_USE_FIXTURES === 'true'

/** A new page starts at the top, as it does on any website. */
function ScrollToTop() {
  const { pathname } = useLocation()
  useEffect(() => { window.scrollTo(0, 0) }, [pathname])
  return null
}

export function App() {
  return (
    <ToastProvider>
      <ScrollToTop />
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
          </Route>
          <Route element={<CustomerLayout />}>
            <Route path="/k/:slug" element={<KitchenMenu />} />
            <Route path="/track/:code" element={<TrackOrder />} />
          </Route>
          <Route path="/app" element={<OwnerLayout />}>
            <Route index element={<Dashboard />} />
            <Route path="orders" element={<Orders />} />
            <Route path="menu" element={<WeeklyMenu />} />
            <Route path="dishes" element={<Dishes />} />
            <Route path="dishes/:id" element={<DishEditor />} />
            <Route path="ingredients" element={<Ingredients />} />
            <Route path="reports" element={<Reports />} />
            <Route path="settings" element={<Settings />} />
          </Route>
          <Route path="/admin" element={<AdminLayout />}>
            <Route index element={<Overview />} />
            <Route path="kitchens" element={<Kitchens />} />
          </Route>
        </Route>
      </Routes>
      {isSample && <aside className="sample-label">Sample data</aside>}
    </ToastProvider>
  )
}
