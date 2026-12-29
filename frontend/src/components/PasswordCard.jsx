import { passwordSchema } from '@shared/schemas.js'
import { api } from '../lib/api.js'
import { useForm } from '../lib/useForm.js'
import { Alert } from './Alert.jsx'
import { Button } from './Button.jsx'
import { Card } from './Card.jsx'
import { Field } from './Field.jsx'
import { PasswordInput } from './Inputs.jsx'
import { useToast } from './Toast.jsx'

/** `path` is where this kind of account changes its password. */
export function PasswordCard({ email, path }) {
  const toast = useToast()
  const form = useForm({
    schema: passwordSchema,
    initial: { old_password: '', password: '', password_again: '' },
    send: (values) => api.put(path, values),
    onDone: () => { form.reset(); toast.good('Your password is changed. Other devices are logged out.') },
  })
  return (
    <Card title="Password">
      <form onSubmit={form.submit} noValidate className="flex flex-col gap-4">
        {form.failure && <Alert tone="bad">{form.failure}</Alert>}
        {/* Hidden, but password managers need it to know which account this is. */}
        <input type="email" autoComplete="username" value={email} readOnly hidden />
        <Field label="Password now" error={form.errors.old_password}><PasswordInput autoComplete="current-password" {...form.field('old_password')} /></Field>
        <Field label="New password" help="At least 8 characters." error={form.errors.password}><PasswordInput autoComplete="new-password" {...form.field('password')} /></Field>
        <Field label="New password again" error={form.errors.password_again}><PasswordInput autoComplete="new-password" {...form.field('password_again')} /></Field>
        <Button type="submit" loading={form.isSending} className="self-start">Change password</Button>
      </form>
    </Card>
  )
}
