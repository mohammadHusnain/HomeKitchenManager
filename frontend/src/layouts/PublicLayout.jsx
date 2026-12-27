import { Suspense } from 'react'
import { Outlet } from 'react-router'
import { PublicFooter } from '../components/PublicFooter.jsx'
import { PublicHeader } from '../components/PublicHeader.jsx'
import { SkipLink } from './SkipLink.jsx'

export function PublicLayout() {
  return (
    <div className="flex min-h-dvh flex-col">
      <SkipLink />
      <PublicHeader />
      <main id="main" tabIndex={-1} className="flex-1 outline-none">
        <Suspense fallback={<div className="min-h-dvh" />}><Outlet /></Suspense>
      </main>
      <PublicFooter />
    </div>
  )
}
