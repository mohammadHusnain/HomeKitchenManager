import { Navigate, useLocation, useNavigate } from 'react-router'
import { loginSchema } from '@shared/schemas.js'
import { Alert } from '../components/Alert.jsx'
import { Button } from '../components/Button.jsx'
import { Field } from '../components/Field.jsx'
import { Input, PasswordInput } from '../components/Inputs.jsx'
import { homeOf } from '../components/RequireRole.jsx'
import { TextLink } from '../components/TextLink.jsx'
import { api } from '../lib/api.js'
import { useMe, useStartSession } from '../lib/queries.js'
import { useForm } from '../lib/useForm.js'
import { AccountPage } from './AccountPage.jsx'

export default function Login() {
  const navigate = useNavigate()
  const startSession = useStartSession()
  const me = useMe()
  const wanted = useLocation().state?.from
  const form = useForm({
    schema: loginSchema,
    initial: { email: '', password: '' },
    send: (login) => api.post('/auth/login', login),
    onDone: (data) => {
      startSession(data)
      navigate(wanted ?? homeOf(data), { replace: true })
    },
  })
  if (me.data) return <Navigate to={wanted ?? homeOf(me.data)} replace />

  return (
    <AccountPage side="What are you cooking today?" sideLook="bg-coriander text-surface" plate="karahi" title="Log in" text={wanted ? 'Log in to open that page.' : 'Welcome back to your kitchen.'} after={<>New here? <TextLink to="/signup">Start free</TextLink></>}>
      <form onSubmit={form.submit} noValidate className="flex flex-col gap-4">
        {form.failure && <Alert tone="bad">{form.failure}</Alert>}
        <Field label="Email" error={form.errors.email}><Input type="email" autoComplete="username" {...form.field('email')} /></Field>
        <Field label="Password" error={form.errors.password}><PasswordInput autoComplete="current-password" {...form.field('password')} /></Field>
        <Button type="submit" size="large" loading={form.isSending} loadingText="Logging in…">Log in</Button>
      </form>
    </AccountPage>
  )
}
