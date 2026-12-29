import { useState } from 'react'
import { Alert } from '../../components/Alert.jsx'
import { Button } from '../../components/Button.jsx'
import { api } from '../../lib/api.js'
import { useAction, useAuthOptions } from '../../lib/queries.js'

/** Where the email went. Without a mail account nothing reaches an inbox, so the page never says that it did. */
export function MailNotice({ title = 'Please check your inbox', email, lasts, children }) {
  const options = useAuthOptions()
  const to = email ? <strong dir="auto">{email}</strong> : 'your inbox'
  if (options.data?.emails === 'saved_as_files') {
    return (
      <Alert tone="attention" title={title}>
        This website has no mail account yet, so nothing arrives at {to}. The email with your link is a file on this computer, in the folder data/outbox. The link works for {lasts}.
      </Alert>
    )
  }
  return <Alert tone="good" title={title}>{children} It works for {lasts}.</Alert>
}

/** After registering, or when someone logs in before confirming their email. */
export function CheckEmail({ email, title, hasFailed = false }) {
  const [isSent, setIsSent] = useState(false)
  const again = useAction(() => api.post('/auth/resend-verification', { email }), { onDone: () => setIsSent(true) })
  return (
    <div className="flex flex-col items-start gap-3">
      {hasFailed && !isSent
        ? <Alert tone="bad" title="The email could not be sent">Your account is saved. Please ask for a new link in a minute.</Alert>
        : <MailNotice title={title} email={email} lasts="24 hours">We sent a link to <strong dir="auto">{email}</strong>. Open it to confirm your email, then log in here.</MailNotice>}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <Button look="quiet" loading={again.isPending} loadingText="Sending…" onClick={() => again.mutate()}>Send a new link</Button>
        <p role="status" className={isSent ? 'font-semibold text-leaf' : 'text-sm text-muted'}>{isSent ? 'If your email still needs a link, a new one is on its way.' : 'Possible once a minute.'}</p>
      </div>
    </div>
  )
}
