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
// The gallery exists only while developing. The production build drops this line and the page.
const Gallery = import.meta.env.DEV ? lazy(() => import('./pages/dev/Gallery.jsx')) : null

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
      </Routes>
    </ToastProvider>
  )
}
