import { lazy, Suspense } from 'react'
import { Route, Routes } from 'react-router'
import { ToastProvider } from './components/Toast.jsx'
import { PublicLayout } from './layouts/PublicLayout.jsx'

// The gallery exists only while developing. The production build drops this line and the page.
const Gallery = import.meta.env.DEV ? lazy(() => import('./pages/dev/Gallery.jsx')) : null

export function App() {
  return (
    <ToastProvider>
      <Suspense fallback={null}>
        <Routes>
          {Gallery && <Route path="/dev/components" element={<Gallery />} />}
          <Route element={<PublicLayout />}>
            <Route path="*" element={<p className="mx-auto max-w-page p-6">The pages arrive in Stage 3.</p>} />
          </Route>
        </Routes>
      </Suspense>
    </ToastProvider>
  )
}
