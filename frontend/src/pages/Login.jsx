import { Navigate, useLocation, useNavigate, useSearchParams } from 'react-router'
import { loginSchema } from '@shared/schemas.js'
import { Alert } from '../components/Alert.jsx'
import { Button } from '../components/Button.jsx'
import { Field } from '../components/Field.jsx'
import { GoogleButton } from '../components/GoogleButton.jsx'
import { Input, PasswordInput } from '../components/Inputs.jsx'
import { homeOf } from '../components/RequireRole.jsx'
import { TextLink } from '../components/TextLink.jsx'
import { api } from '../lib/api.js'
import { useMe, useStartSession } from '../lib/queries.js'
import { useForm } from '../lib/useForm.js'
import { AccountPage } from './AccountPage.jsx'
import { CheckEmail } from './account/CheckEmail.jsx'

const googleProblems = {
  taken: 'This email already belongs to another account. Log in with its password.',
  failed: 'The login with Google did not work. Please try again.',
}

/** One login page for customers, owners and the admin. The account decides which pages open. */
export default function Login() {
  const navigate = useNavigate()
  const startSession = useStartSession()
  const me = useMe()
  const { state } = useLocation()
  const [params] = useSearchParams()
  const wanted = state?.from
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
  const googleProblem = googleProblems[params.get('google')]

  return (
    <AccountPage side="What are you cooking today?" sideLook="bg-coriander text-surface" plate="karahi" title="Log in" text={wanted ? 'Log in to open that page.' : 'Welcome back.'} after={<>New here? <TextLink to="/join" state={state}>Order food</TextLink> or <TextLink to="/signup">start your kitchen</TextLink>.</>}>
      {googleProblem && !form.failure && <div className="mb-6"><Alert tone="bad">{googleProblem}</Alert></div>}
      <GoogleButton to={wanted} />
      <form onSubmit={form.submit} noValidate className="flex flex-col gap-4">
        {form.failure && <Alert tone="bad">{form.failure}</Alert>}
        <Field label="Email" error={form.errors.email}><Input type="email" autoComplete="username" {...form.field('email')} /></Field>
        <Field label="Password" error={form.errors.password}><PasswordInput autoComplete="current-password" {...form.field('password')} /></Field>
        <Button type="submit" size="large" loading={form.isSending} loadingText="Logging in…">Log in</Button>
        <p><TextLink to="/forgot-password">Forgot your password?</TextLink></p>
      </form>
      {form.failureCode === 'EMAIL_NOT_VERIFIED' && <div className="mt-6 border-t border-line pt-6"><CheckEmail email={form.values.email.trim()} /></div>}
    </AccountPage>
  )
}
