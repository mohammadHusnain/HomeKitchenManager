import { Dot } from './Reveal.jsx'

/** The title of an app page, with its one main action. Also sets the browser tab. */
export function PageTitle({ title, action, children }) {
  return (
    <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
      <title>{`${title} | Home Kitchen Manager`}</title>
      <div className="min-w-0">
        <h1 dir="auto" className="text-3xl">{title}<Dot /></h1>
        {children && <p className="mt-1 text-muted">{children}</p>}
      </div>
      {action && <div className="flex flex-wrap gap-2 print:hidden">{action}</div>}
    </div>
  )
}
