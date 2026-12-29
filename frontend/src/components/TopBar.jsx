import { Bell } from './Bell.jsx'
import { Logo } from './Logo.jsx'

/** The bell, on every page after the login. On phones it also holds the logo. */
export function TopBar({ home, children }) {
  return (
    <section aria-label="Notifications" className="sticky top-0 z-30 border-b border-line bg-page lg:border-0 print:hidden">
      <div className="mx-auto flex h-header max-w-page lg:h-12 items-center gap-2 px-4 md:px-6">
        <div className="mr-auto lg:hidden"><Logo short to={home} /></div>
        <div className="flex items-center gap-2 lg:ml-auto"><Bell />{children}</div>
      </div>
    </section>
  )
}
