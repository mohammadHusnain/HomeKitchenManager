import { TextLink } from './TextLink.jsx'
import { Logo } from './Logo.jsx'

export function PublicFooter() {
  return (
    <footer className="mt-auto border-t border-line bg-surface">
      <div className="mx-auto flex max-w-page flex-col gap-4 px-4 py-8 md:flex-row md:items-center md:justify-between md:px-6">
        <div>
          <Logo />
          <p className="text-muted">A final year project. It never takes real payments.</p>
        </div>
        <nav aria-label="Footer" className="flex flex-wrap gap-x-6 gap-y-2">
          <TextLink to="/how-it-works">How it works</TextLink>
          <TextLink to="/pricing">Pricing</TextLink>
          <TextLink to="/contact">Contact and questions</TextLink>
          <TextLink to="/login">Log in</TextLink>
        </nav>
      </div>
    </footer>
  )
}
