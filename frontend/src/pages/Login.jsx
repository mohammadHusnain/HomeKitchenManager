import { useState } from 'react'
import { Navigate, useLocation, useNavigate, useSearchParams } from 'react-router'
import { emailSchema, loginSchema } from '@shared/schemas.js'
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
import { Pot } from './account/scenes.jsx'

const googleProblems = {
  taken: 'This email already belongs to another account. Log in with its password.',
  failed: 'The login with Google did not work. Please try again.',
}

const looks = {
  customer: { side: 'What would you like to eat today?', ready: 'Your table is waiting', plate: 'dal', text: 'Order food and talk to the cooks.', after: 'New here?', link: ['/join', 'Register as a customer'] },
  kitchen: { side: 'What are you cooking today?', ready: 'Your kitchen is ready', plate: 'karahi', text: 'Manage your menu and your orders.', after: 'No kitchen yet?', link: ['/signup', 'Register your kitchen'] },
  rider: { side: 'Who is waiting for dinner?', plate: 'biryani', text: 'See your deliveries and bring the food.', after: 'Riders get their login from the admin.', link: ['/contact', 'Ask for help'] },
}

/** Reads the message about the new account first, then the form. */
const moveFocusHere = (element) => element?.focus({ preventScroll: true })

/** One login for everybody. The choice changes only what this page shows: the account itself decides which pages open. */
export default function Login() {
  const navigate = useNavigate()
  const me = useMe()
  const { state } = useLocation()
  const [params] = useSearchParams()
  const wanted = state?.from
  const asked = params.get('as') ?? (wanted?.startsWith('/app') ? 'kitchen' : wanted?.startsWith('/rider') ? 'rider' : 'customer')
  const role = Object.hasOwn(looks, asked) ? asked : 'customer'
  const look = looks[role]
  // Somebody who has just registered arrives here with the name and the email of the new account.
  const made = state?.made?.role === role ? state.made : null
  const [tried, setTried] = useState(null)
  const form = useForm({
    schema: loginSchema,
    initial: { email: state?.made?.email ?? '', password: '' },
    send: (login) => { setTried(login.password); return api.post('/auth/login', login) },
    onDone: (data) => {
      startSession(data)
      navigate(wanted ?? homeOf(data), { replace: true })
    },
  })
  if (me.data) return <Navigate to={wanted ?? homeOf(me.data)} replace />
  const googleProblem = googleProblems[params.get('google')]
  // The lid opens with every answer, and falls shut after a wrong login until the password changes.
  const isStuck = Boolean(form.failure) && tried === form.values.password
  const open = 1 + Number(emailSchema.safeParse({ email: form.values.email }).success) + Number(form.values.password !== '')

  return (
    <AccountPage
      side={made ? look.ready : look.side} sideLook="bg-coffee text-surface" scene={<Pot key={look.plate} plate={look.plate} open={open} isStuck={isStuck} />}
      title="Log in" text={wanted ? 'Log in to open that page.' : look.text}
      after={<>{look.after} <TextLink to={look.link[0]} state={{ from: wanted }} viewTransition>{look.link[1]}</TextLink></>}
    >
      {made && (
        <div ref={moveFocusHere} tabIndex={-1} className="mb-6 outline-none">
          {made.role === 'kitchen' && <Alert tone="good" title={`${made.name} is ready`}>Log in to add your first dish.</Alert>}
          {made.role === 'customer' && (made.needsLink
            ? <CheckEmail title={`Your account is made, ${made.name.split(' ')[0]}`} email={made.email} hasFailed={made.hasFailed} />
            : <Alert tone="good" title={`Your account is made, ${made.name.split(' ')[0]}`}>Log in to order your first meal.</Alert>)}
        </div>
      )}
      <RoleChoice legend="Log in as" value={role} links={{ customer: '/login?as=customer', kitchen: '/login?as=kitchen', rider: '/login?as=rider' }} state={{ from: wanted }} />
      {googleProblem && !form.failure && <div className="mb-6"><Alert tone="bad">{googleProblem}</Alert></div>}
      {/* Only customers can use Google. See docs/DECISIONS.md. */}
      {role === 'customer' && <GoogleButton to={wanted} />}
      <form onSubmit={form.submit} noValidate className="flex flex-col gap-4">
        {form.failure && <Alert tone="bad">{form.failure}</Alert>}
        <Field label="Email" error={form.errors.email}><Input type="email" autoComplete="username" {...form.field('email')} /></Field>
        <Field label="Password" error={form.errors.password}><PasswordInput autoComplete="current-password" {...form.field('password')} /></Field>
        <Button type="submit" size="large" loading={form.isSending} loadingText="Logging in…">Log in</Button>
        <p><TextLink to="/forgot-password">Forgot your password?</TextLink></p>
      </form>
      {form.failureCode === 'EMAIL_NOT_VERIFIED' && !made && <div className="mt-6 border-t border-line pt-6"><CheckEmail email={form.values.email.trim()} /></div>}
    </AccountPage>
  )
}
