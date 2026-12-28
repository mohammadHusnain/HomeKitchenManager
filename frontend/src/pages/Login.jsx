import { Navigate, useLocation, useNavigate, useSearchParams } from 'react-router'
import { loginSchema } from '@shared/schemas.js'
import { Alert } from '../components/Alert.jsx'
import { Button } from '../components/Button.jsx'
import { Field } from '../components/Field.jsx'
import { GoogleButton } from '../components/GoogleButton.jsx'
import { Input, PasswordInput } from '../components/Inputs.jsx'
import { homeOf } from '../components/RequireRole.jsx'
import { RoleChoice } from '../components/RoleChoice.jsx'
import { TextLink } from '../components/TextLink.jsx'
import { api } from '../lib/api.js'
import { useMe, startSession } from '../lib/queries.js'
import { useForm } from '../lib/useForm.js'
import { AccountPage } from './AccountPage.jsx'
import { CheckEmail } from './account/CheckEmail.jsx'

const googleProblems = {
  taken: 'This email already belongs to another account. Log in with its password.',
  failed: 'The login with Google did not work. Please try again.',
}

const looks = {
  customer: { side: 'What would you like to eat today?', plate: 'dal', text: 'Order food and talk to the cooks.', after: 'New here?', link: ['/join', 'Register as a customer'] },
  kitchen: { side: 'What are you cooking today?', plate: 'karahi', text: 'Manage your menu and your orders.', after: 'No kitchen yet?', link: ['/signup', 'Register your kitchen'] },
}

/** One login for everybody. The choice changes only what this page shows: the account itself decides which pages open. */
export default function Login() {
  const navigate = useNavigate()
  const me = useMe()
  const { state } = useLocation()
  const [params] = useSearchParams()
  const wanted = state?.from
  const role = params.get('as') ?? (wanted?.startsWith('/app') ? 'kitchen' : 'customer')
  const look = looks[role] ?? looks.customer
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
    <AccountPage side={look.side} sideLook="bg-coffee text-surface" plate={look.plate} title="Log in" text={wanted ? 'Log in to open that page.' : look.text} after={<>{look.after} <TextLink to={look.link[0]} state={state}>{look.link[1]}</TextLink></>}>
      <RoleChoice legend="Log in as" value={role} links={{ customer: '/login?as=customer', kitchen: '/login?as=kitchen' }} state={state} />
      {googleProblem && !form.failure && <div className="mb-6"><Alert tone="bad">{googleProblem}</Alert></div>}
      {/* Only customers can use Google. See docs/DECISIONS.md. */}
      {role !== 'kitchen' && <GoogleButton to={wanted} />}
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
