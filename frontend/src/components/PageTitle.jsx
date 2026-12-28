import { Dot } from './Reveal.jsx'

/** The title of an app page, with its one main action. Also sets the browser tab. */
export function PageTitle({ title, action, children }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4 md:mb-8">
      <title>{`${title} | Home Kitchen Manager`}</title>
      <div className="min-w-0">
        <h1 dir="auto" className="text-3xl md:text-4xl">{title}<Dot /></h1>
        {children && <p className="mt-2 text-muted md:text-lg">{children}</p>}
      </div>
      {action && <div className="flex flex-wrap gap-2 print:hidden">{action}</div>}
    </div>
  )
}
