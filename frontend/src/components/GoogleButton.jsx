import { useAuthOptions } from '../lib/queries.js'
import { Button } from './Button.jsx'

/** The mark of Google in its own four colors, as their rules for this button ask. */
function GoogleMark(props) {
  return (
    <svg viewBox="0 0 48 48" {...props}>
      <path className="fill-google-red" d="M24 9.5c3.5 0 6.7 1.2 9.2 3.6l6.9-6.9C35.9 2.4 30.5 0 24 0 14.6 0 6.5 5.4 2.6 13.2l8 6.2C12.4 13.7 17.7 9.5 24 9.5z" />
      <path className="fill-google-blue" d="M47 24.6c0-1.6-.2-3.1-.4-4.6H24v9h12.9c-.6 3-2.2 5.5-4.8 7.2l7.7 6C44.4 38 47 31.8 47 24.6z" />
      <path className="fill-google-yellow" d="M10.5 28.6A14.5 14.5 0 0 1 9.8 24c0-1.6.3-3.1.8-4.6l-8-6.2A24 24 0 0 0 0 24c0 3.9.9 7.5 2.6 10.8z" />
      <path className="fill-google-green" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.7-6c-2.2 1.4-4.9 2.3-8.2 2.3-6.3 0-11.6-4.2-13.5-9.9l-8 6.2C6.5 42.6 14.6 48 24 48z" />
    </svg>
  )
}

/** Only on websites where the login with Google is set up. `to` is the page to open afterwards. */
export function GoogleButton({ to }) {
  const options = useAuthOptions()
  if (!options.data?.google) return null
  return (
    <div className="mb-6 flex flex-col gap-6">
      {/* A normal link: the browser leaves this page and comes back with a login. */}
      <Button look="quiet" size="large" icon={GoogleMark} href={`/api/auth/google${to ? `?to=${encodeURIComponent(to)}` : ''}`}>Continue with Google</Button>
      <p className="flex items-center gap-4 text-muted before:h-px before:flex-1 before:bg-line after:h-px after:flex-1 after:bg-line">or with your email</p>
    </div>
  )
}
