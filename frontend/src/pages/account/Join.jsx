import { useState } from 'react'
import { Navigate, useLocation } from 'react-router'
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
import { useMe } from '../../lib/queries.js'
import { useForm } from '../../lib/useForm.js'
import { AccountPage } from '../AccountPage.jsx'
import { CheckEmail } from './CheckEmail.jsx'

const look = { side: 'Dinner from the kitchen next door', sideLook: 'bg-latte', plate: 'dal' }

export default function Join() {
  const me = useMe()
  const { state } = useLocation()
  const [result, setResult] = useState(null)
  const form = useForm({
    schema: registerSchema,
    initial: { name: '', email: '', password: '', password_again: '' },
    send: (account) => api.post('/auth/register', account),
    onDone: (answer) => setResult(answer.result),
  })
  if (me.data) return <Navigate to={state?.from ?? homeOf(me.data)} replace />
  const after = <>Already have an account? <TextLink to="/login?as=customer" state={state}>Log in</TextLink></>

  if (result) return <AccountPage {...look} title="One more step" text="We need to know that this email is yours." after={after}><CheckEmail email={form.values.email.trim()} hasFailed={result === 'email_failed'} /></AccountPage>
  return (
    <AccountPage {...look} title="Order home cooked food" text="Make a free account. You see every order live and can write to the cook." after={after}>
      <RoleChoice legend="Register as" value="customer" links={{ customer: '/join', kitchen: '/signup' }} />
      <GoogleButton to={state?.from} />
      <form onSubmit={form.submit} noValidate className="flex flex-col gap-4">
        {form.failure && <Alert tone="bad">{form.failure}</Alert>}
        <Field label="Your name" error={form.errors.name}><Input autoComplete="name" {...form.field('name')} /></Field>
        <Field label="Email" help="We send you a link to confirm it." error={form.errors.email}><Input type="email" autoComplete="email" {...form.field('email')} /></Field>
        <Field label="Password" help="At least 8 characters. A short sentence is easy to remember." error={form.errors.password}><PasswordInput autoComplete="new-password" {...form.field('password')} /></Field>
        <Field label="Password again" error={form.errors.password_again}><PasswordInput autoComplete="new-password" {...form.field('password_again')} /></Field>
        <Button type="submit" size="large" loading={form.isSending} loadingText="Creating your account…">Create account</Button>
      </form>
    </AccountPage>
  )
}
