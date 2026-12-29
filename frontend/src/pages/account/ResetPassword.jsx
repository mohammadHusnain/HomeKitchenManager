import { useState } from 'react'
import { useNavigate } from 'react-router'
import { resetSchema } from '@shared/schemas.js'
import { Alert } from '../../components/Alert.jsx'
import { Button } from '../../components/Button.jsx'
import { Field } from '../../components/Field.jsx'
import { PasswordInput } from '../../components/Inputs.jsx'
import { TextLink } from '../../components/TextLink.jsx'
import { useToast } from '../../components/Toast.jsx'
import { api } from '../../lib/api.js'
import { startSession } from '../../lib/queries.js'
import { useForm } from '../../lib/useForm.js'
import { AccountPage } from '../AccountPage.jsx'
import { Pot } from './scenes.jsx'

/** Opened from the email. The token is behind the "#" in the address. */
export default function ResetPassword() {
  const [token] = useState(() => window.location.hash.slice(1))
  const navigate = useNavigate()
  const toast = useToast()
  const form = useForm({
    schema: resetSchema,
    initial: { password: '', password_again: '' },
    toRequest: (values) => ({ ...values, token }),
    send: (values) => api.post('/auth/reset-password', values),
    onDone: () => {
      // The backend has ended every login of this account, also one in this browser.
      startSession(null)
      toast.good('Your password is changed. Please log in.')
      navigate('/login', { replace: true })
    },
  })
  return (
    <AccountPage side="A fresh start" sideLook="bg-coffee text-surface" scene={<Pot plate="karahi" open={form.values.password ? 2 : 1} />} title="Choose a new password" text="You are then logged out on every device." after={<TextLink to="/forgot-password">Ask for a new link</TextLink>}>
      <form onSubmit={form.submit} noValidate className="flex flex-col gap-4">
        {(form.failure || form.errors.token || !token) && <Alert tone="bad">{form.failure || 'This link is not complete. Please open the whole link from the email.'}</Alert>}
        <Field label="New password" help="At least 8 characters. A short sentence is easy to remember." error={form.errors.password}><PasswordInput autoComplete="new-password" {...form.field('password')} /></Field>
        <Field label="New password again" error={form.errors.password_again}><PasswordInput autoComplete="new-password" {...form.field('password_again')} /></Field>
        <Button type="submit" size="large" loading={form.isSending} disabled={!token}>Save the new password</Button>
      </form>
    </AccountPage>
  )
}
