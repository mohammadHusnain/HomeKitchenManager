import { Suspense } from 'react'
import { Outlet } from 'react-router'
import { Skeleton } from '../components/States.jsx'
import { BottomBar, Sidebar } from '../components/AppNav.jsx'
import { SkipLink } from './SkipLink.jsx'

/** The frame around every owner and admin page. OwnerLayout and AdminLayout fill in the links. */
export function AppLayout({ links, extra, bottom, more, account, notice }) {
  return (
    <div className="has-phone-bar flex min-h-dvh">
      <SkipLink />
      <meta name="robots" content="noindex" />
      <Sidebar links={links} extra={extra} account={account} />
      <div className="min-w-0 flex-1">
        <main id="main" tabIndex={-1} className="app-main mx-auto max-w-page px-4 pt-6 outline-none md:px-8 md:pt-8">
          {notice}
          <Suspense fallback={<Skeleton rows={4} />}><Outlet /></Suspense>
        </main>
      </div>
      <BottomBar links={bottom} more={more} />
    </div>
  )
}
