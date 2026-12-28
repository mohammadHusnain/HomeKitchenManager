import { useState } from 'react'
import { emailSchema } from '@shared/schemas.js'
import { Alert } from '../../components/Alert.jsx'
import { Button } from '../../components/Button.jsx'
import { Field } from '../../components/Field.jsx'
import { Input } from '../../components/Inputs.jsx'
import { TextLink } from '../../components/TextLink.jsx'
import { api } from '../../lib/api.js'
import { useAuthOptions } from '../../lib/queries.js'
import { useForm } from '../../lib/useForm.js'
import { AccountPage } from '../AccountPage.jsx'

export default function ForgotPassword() {
  const options = useAuthOptions()
  const [isSent, setIsSent] = useState(false)
  const form = useForm({ schema: emailSchema, initial: { email: '' }, send: (values) => api.post('/auth/forgot-password', values), onDone: () => setIsSent(true) })
  return (
    <AccountPage side="It happens to every cook" sideLook="bg-coriander text-surface" plate="karahi" title="Forgot your password?" text="We send you a link to choose a new one." after={<TextLink to="/login">Back to the login</TextLink>}>
      {isSent ? (
        <div className="flex flex-col gap-4">
          <Alert tone="good" title="Please check your inbox">If there is an account with this email, a link is on its way. It works for one hour.</Alert>
          {options.data?.emails === 'saved_as_files' && <Alert title="This website does not send real emails yet">It saved the email as a file on its own computer, in the folder data/outbox.</Alert>}
        </div>
      ) : (
        <form onSubmit={form.submit} noValidate className="flex flex-col gap-4">
          {form.failure && <Alert tone="bad">{form.failure}</Alert>}
          <Field label="Email" error={form.errors.email}><Input type="email" autoComplete="username" {...form.field('email')} /></Field>
          <Button type="submit" size="large" loading={form.isSending} loadingText="Sending…">Send the link</Button>
        </form>
      )}
    </AccountPage>
  )
}
