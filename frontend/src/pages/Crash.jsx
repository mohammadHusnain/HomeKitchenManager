import { Button } from '../components/Button.jsx'
import { LogoMark } from '../components/Logo.jsx'
import { TextLink } from '../components/TextLink.jsx'

/** The last safety net: shown when a page breaks, or when a part of it cannot be downloaded. */
export function Crash() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-text flex-col items-start justify-center px-4 py-16">
      <title>Something went wrong | Home Kitchen Manager</title>
      <LogoMark className="mb-6 size-16 text-aubergine" />
      <h1 className="text-5xl">This page stopped working</h1>
      <p role="alert" className="mt-3 mb-6 text-lg text-muted">Everything you saved is safe. Loading the page again usually helps.</p>
      <div className="flex flex-wrap items-center gap-6">
        <Button onClick={() => window.location.reload()}>Load again</Button>
        {/* A normal link, because the app itself has stopped. */}
        <TextLink href="/">Go to the home page</TextLink>
      </div>
    </main>
  )
}
