import { useState } from 'react'
import { Alert } from '../../components/Alert.jsx'
import { Button } from '../../components/Button.jsx'
import { api } from '../../lib/api.js'
import { useAction, useAuthOptions } from '../../lib/queries.js'

/** After registering, or when someone logs in before confirming their email. */
export function CheckEmail({ email, hasFailed = false }) {
  const options = useAuthOptions()
  const [isSent, setIsSent] = useState(false)
  const again = useAction(() => api.post('/auth/resend-verification', { email }), { onDone: () => setIsSent(true) })
  return (
    <div className="flex flex-col items-start gap-4">
      {hasFailed && !isSent
        ? <Alert tone="bad" title="The email could not be sent">Your account is saved. Please ask for a new link in a minute.</Alert>
        : <Alert tone="good" title="Please check your inbox">We sent a link to <strong dir="auto">{email}</strong>. Open it to confirm your email. It works for 24 hours.</Alert>}
      {options.data?.emails === 'saved_as_files' && (
        <Alert title="This website does not send real emails yet">It saved the email as a file on its own computer, in the folder data/outbox.</Alert>
      )}
      <p className="text-muted">Nothing there? Look in the spam folder, or ask for a new link. You can do that once a minute.</p>
      <Button look="quiet" loading={again.isPending} loadingText="Sending…" onClick={() => again.mutate()}>Send a new link</Button>
      {isSent && <p role="status" className="font-semibold text-coriander">If your email still needs a link, a new one is on its way.</p>}
    </div>
  )
}
