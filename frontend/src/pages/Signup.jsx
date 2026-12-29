import { Navigate, useNavigate } from 'react-router'
import { signupSchema } from '@shared/schemas.js'
import { Alert } from '../components/Alert.jsx'
import { Button } from '../components/Button.jsx'
import { Field } from '../components/Field.jsx'
import { Input, PasswordInput } from '../components/Inputs.jsx'
import { PlacePicker } from '../components/PlacePicker.jsx'
import { homeOf } from '../components/RequireRole.jsx'
import { RoleChoice } from '../components/RoleChoice.jsx'
import { TextLink } from '../components/TextLink.jsx'
import { api } from '../lib/api.js'
import { finishedFields } from '../lib/finished.js'
import { currentPlace } from '../lib/place.js'
import { useMe } from '../lib/queries.js'
import { useForm } from '../lib/useForm.js'
import { AccountPage } from './AccountPage.jsx'
import { Stall } from './account/scenes.jsx'

export default function Signup() {
  const navigate = useNavigate()
  const me = useMe()
  const form = useForm({
    schema: signupSchema,
    initial: { owner_name: '', kitchen_name: '', place: currentPlace(), email: '', password: '' },
    send: (account) => api.post('/auth/signup', account),
    onDone: ({ user, kitchen }) => navigate('/login?as=kitchen', { replace: true, viewTransition: true, state: { made: { role: 'kitchen', name: kitchen.name, email: user.email } } }),
  })
  if (me.data) return <Navigate to={homeOf(me.data)} replace />
  const done = finishedFields(form, signupSchema)
  const { kitchen_name: kitchen, owner_name: cook, place } = form.values

  return (
    <AccountPage
      side="Put up your sign" sideLook="bg-latte" scene={<Stall kitchen={kitchen} cook={cook} place={place} done={done} />}
      title="Start your kitchen" text="It is free. You can change the kitchen name later."
      after={<>Already have an account? <TextLink to="/login?as=kitchen" viewTransition>Log in</TextLink></>}
    >
      <RoleChoice legend="Register as" value="kitchen" links={{ customer: '/join', kitchen: '/signup' }} />
      <form onSubmit={form.submit} noValidate className="flex flex-col gap-4">
        {form.failure && <Alert tone="bad">{form.failure}</Alert>}
        <Field label="Your name" done={done.owner_name} error={form.errors.owner_name}><Input autoComplete="name" {...form.field('owner_name')} /></Field>
        <Field label="Kitchen name" done={done.kitchen_name} help="Customers see this name on your menu." error={form.errors.kitchen_name}><Input autoComplete="organization" {...form.field('kitchen_name')} /></Field>
        <PlacePicker value={place} onChange={(next) => form.set('place', next)} help="Where you cook." error={form.errors.place} />
        <Field label="Email" done={done.email} error={form.errors.email}><Input type="email" autoComplete="email" {...form.field('email')} /></Field>
        <Field label="Password" done={done.password} help="At least 8 characters. A short sentence is easy to remember." error={form.errors.password}><PasswordInput autoComplete="new-password" {...form.field('password')} /></Field>
        <Button type="submit" size="large" loading={form.isSending} loadingText="Creating your kitchen…">Create my kitchen</Button>
      </form>
    </AccountPage>
  )
}
