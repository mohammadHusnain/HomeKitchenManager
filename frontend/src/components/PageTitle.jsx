/** The title of an app page, with its one main action. Also sets the browser tab. */
export function PageTitle({ title, action, children }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <title>{`${title} | Home Kitchen Manager`}</title>
      <div className="min-w-0">
        <h1 className="text-2xl md:text-3xl">{title}</h1>
        {children && <p className="mt-1 text-muted">{children}</p>}
      </div>
      {action && <div className="flex flex-wrap gap-2 print:hidden">{action}</div>}
    </div>
  )
}
