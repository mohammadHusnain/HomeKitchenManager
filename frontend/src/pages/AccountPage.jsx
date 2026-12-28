/** The narrow frame that Login and Sign up share. */
export function AccountPage({ title, text, after, children }) {
  return (
    <div className="mx-auto max-w-form px-4 py-8 md:py-16">
      <title>{`${title} | Home Kitchen Manager`}</title>
      <h1 className="text-3xl">{title}</h1>
      <p className="mt-2 mb-6 text-lg text-muted">{text}</p>
      {children}
      <p className="mt-6 border-t border-line pt-4">{after}</p>
    </div>
  )
}
