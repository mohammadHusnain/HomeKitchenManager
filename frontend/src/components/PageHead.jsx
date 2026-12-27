/** The browser tab, search result and shared link of a public page. */
export function PageHead({ title, description }) {
  const fullTitle = title ? `${title} | Home Kitchen Manager` : 'Home Kitchen Manager: know what every dish earns you'
  return (
    <>
      <title>{fullTitle}</title>
      <meta name="description" content={description} />
      <meta property="og:title" content={fullTitle} />
      <meta property="og:description" content={description} />
      <meta property="og:type" content="website" />
      <meta property="og:image" content={`${import.meta.env.VITE_SITE_URL ?? ''}/share.jpg`} />
      <meta name="twitter:card" content="summary_large_image" />
    </>
  )
}
