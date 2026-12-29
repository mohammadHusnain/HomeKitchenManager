import { Navigate, useLocation, useNavigate } from 'react-router'
import { registerSchema } from '@shared/schemas.js'
import { Alert } from '../../components/Alert.jsx'
import { Button } from '../../components/Button.jsx'
import { Field } from '../../components/Field.jsx'
import { GoogleButton } from '../../components/GoogleButton.jsx'
import { Input, PasswordInput } from '../../components/Inputs.jsx'
import { homeOf } from '../../components/RequireRole.jsx'
import { RoleChoice } from '../../components/RoleChoice.jsx'
import { TextLink } from '../../components/TextLink.jsx'
import { api } from '../../lib/api.js'
import { finishedFields } from '../../lib/finished.js'
import { useMe } from '../../lib/queries.js'
import { useForm } from '../../lib/useForm.js'
import { AccountPage } from '../AccountPage.jsx'
import { Thali } from './scenes.jsx'

export default function Join() {
  const me = useMe()
  const navigate = useNavigate()
  const from = useLocation().state?.from
  const form = useForm({
    schema: registerSchema,
    initial: { name: '', email: '', password: '', password_again: '' },
    send: (account) => api.post('/auth/register', account).then(({ result }) => ({ role: 'customer', name: account.name, email: account.email, hasFailed: result === 'email_failed' })),
    onDone: (made) => navigate('/login?as=customer', { replace: true, viewTransition: true, state: { from, made } }),
  })
  if (me.data) return <Navigate to={from ?? homeOf(me.data)} replace />
  const done = finishedFields(form, registerSchema)
  // The schema compares the two passwords only after everything else is right.
  done.password_again = done.password && form.values.password === form.values.password_again && !form.errors.password_again

  return (
    <AccountPage
      side="Four answers fill your thali" sideLook="bg-latte" scene={<Thali name={form.values.name} done={done} />}
      title="Order home cooked food" text="Make a free account. You see every order live and can write to the cook."
      after={<>Already have an account? <TextLink to="/login?as=customer" state={{ from }} viewTransition>Log in</TextLink></>}
    >
      <RoleChoice legend="Register as" value="customer" links={{ customer: '/join', kitchen: '/signup' }} />
      <GoogleButton to={from} />
      <form onSubmit={form.submit} noValidate className="flex flex-col gap-4">
        {form.failure && <Alert tone="bad">{form.failure}</Alert>}
        <Field label="Your name" done={done.name} error={form.errors.name}><Input autoComplete="name" {...form.field('name')} /></Field>
        <Field label="Email" done={done.email} help="We send you a link to confirm it." error={form.errors.email}><Input type="email" autoComplete="email" {...form.field('email')} /></Field>
        <Field label="Password" done={done.password} help="At least 8 characters. A short sentence is easy to remember." error={form.errors.password}><PasswordInput autoComplete="new-password" {...form.field('password')} /></Field>
        <Field label="Password again" done={done.password_again} error={form.errors.password_again}><PasswordInput autoComplete="new-password" {...form.field('password_again')} /></Field>
        <Button type="submit" size="large" loading={form.isSending} loadingText="Creating your account…">Create account</Button>
      </form>
    </AccountPage>
  )
}
