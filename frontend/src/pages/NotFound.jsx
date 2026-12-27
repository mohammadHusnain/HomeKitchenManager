import { Button } from '../components/Button.jsx'
import { CategoryPicture } from '../components/CategoryPicture.jsx'

export default function NotFound() {
  return (
    <div className="mx-auto flex max-w-page flex-col items-start gap-6 px-4 py-16 md:flex-row md:items-center md:gap-12 md:px-6 lg:py-24">
      <title>Page not found | Home Kitchen Manager</title>
      <meta name="robots" content="noindex" />
      <CategoryPicture category="curry" className="size-24" />
      <div>
        <h1 className="text-3xl md:text-4xl">This page is not on the menu</h1>
        <p className="mt-3 mb-6 max-w-text text-lg text-muted">The address may have a typing mistake, or the page has moved. If a kitchen sent you the link, ask them to send it again.</p>
        <Button to="/">Go to the home page</Button>
      </div>
    </div>
  )
}
