import { useState } from 'react'
import { LogOut, Pencil, Plus, Trash2 } from 'lucide-react'
import { placeName } from '@shared/places.js'
import { addressSchema, passwordSchema, profileSchema } from '@shared/schemas.js'
import { Alert } from '../../components/Alert.jsx'
import { Avatar } from '../../components/Avatar.jsx'
import { Badge } from '../../components/Badge.jsx'
import { Button } from '../../components/Button.jsx'
import { Card } from '../../components/Card.jsx'
import { ConfirmDialog, Dialog } from '../../components/Dialog.jsx'
import { Field } from '../../components/Field.jsx'
import { IconButton } from '../../components/IconButton.jsx'
import { Checkbox, Input, PasswordInput, Textarea } from '../../components/Inputs.jsx'
import { PageTitle } from '../../components/PageTitle.jsx'
import { PlacePicker } from '../../components/PlacePicker.jsx'
import { QueryView } from '../../components/QueryView.jsx'
import { TextLink } from '../../components/TextLink.jsx'
import { useToast } from '../../components/Toast.jsx'
import { UnsavedGuard } from '../../components/UnsavedGuard.jsx'
import { api, logOut } from '../../lib/api.js'
import { momentText } from '../../lib/dates.js'
import { refresh, useAction, useProfile } from '../../lib/queries.js'
import { useForm } from '../../lib/useForm.js'
import { SupportButton } from '../messages/StartButton.jsx'

export default function Profile() {
  const query = useProfile()
  return (
    <>
      <PageTitle title="Profile" action={<Button look="quiet" icon={LogOut} onClick={logOut}>Log out</Button>} />
      <QueryView query={query} rows={8}>
        {({ profile, addresses }) => (
          <div className="grid items-start gap-6 lg:grid-cols-2">
            <div className="flex min-w-0 flex-col gap-6"><Details profile={profile} /><Password profile={profile} /></div>
            <div className="flex min-w-0 flex-col gap-6">
              <Addresses addresses={addresses} />
              <Card title="Help">
                <p className="mb-4">You cannot change your email yourself, because it is your login. Our support team helps with that, and with closing your account.</p>
                <SupportButton />
              </Card>
            </div>
          </div>
        )}
      </QueryView>
    </>
  )
}

function Details({ profile }) {
  const toast = useToast()
  const initial = { name: profile.name, phone: profile.phone }
  const form = useForm({
    schema: profileSchema, initial,
    send: (values) => api.put('/customer/profile', values),
    onDone: async (answer) => {
      await refresh('profile')
      form.reset({ name: answer.profile.name, phone: answer.profile.phone })
      toast.good('Your profile is saved.')
    },
  })
  const isChanged = Object.keys(initial).some((key) => form.values[key] !== initial[key])
  return (
    <Card title="About you">
      <UnsavedGuard when={isChanged && !form.isSending} />
      <div className="mb-6 flex items-center gap-4">
        <Avatar person={profile} className="size-16 text-xl" />
        <div className="min-w-0">
          <p dir="auto" className="font-semibold">{profile.email}</p>
          <p className="text-sm text-muted">Customer since {momentText(profile.created_at).split(',')[0]} {profile.created_at.slice(0, 4)}{profile.has_google && '. Connected with Google'}</p>
        </div>
      </div>
      <form onSubmit={form.submit} noValidate className="flex flex-col gap-4">
        {form.failure && <Alert tone="bad">{form.failure}</Alert>}
        <Field label="Name" error={form.errors.name}><Input dir="auto" autoComplete="name" {...form.field('name')} /></Field>
        <Field label="Mobile number" help="Such as 03001234567. The checkout fills it in for you." error={form.errors.phone}><Input type="tel" autoComplete="tel" {...form.field('phone')} /></Field>
        <Button type="submit" loading={form.isSending} className="self-start">Save</Button>
      </form>
    </Card>
  )
}

function Addresses({ addresses }) {
  // null: closed. {}: a new address.
  const [editing, setEditing] = useState(null)
  const [removing, setRemoving] = useState(null)
  const remove = useAction((id) => api.delete(`/customer/addresses/${id}`), { changes: 'profile', success: 'The address is removed.', onDone: () => setRemoving(null) })
  return (
    <Card title="Addresses" action={<Button look="quiet" icon={Plus} onClick={() => setEditing({})}>Add</Button>}>
      {addresses.length === 0 ? <p className="text-muted">No address saved yet. A saved address makes the checkout faster.</p> : (
        <ul>
          {addresses.map((row) => (
            <li key={row.id} className="flex items-start gap-2 border-t border-line py-3 last:pb-0">
              <span className="min-w-0 flex-1">
                <span className="flex flex-wrap items-center gap-2"><span dir="auto" className="font-semibold">{row.label}</span>{row.is_default && <Badge tone="primary">Used first</Badge>}</span>
                <span dir="auto" className="whitespace-pre-line text-muted">{row.address}{row.place && `, ${placeName(row.place)}`}</span>
              </span>
              <IconButton label={`Change ${row.label}`} icon={Pencil} onClick={() => setEditing(row)} />
              <IconButton label={`Remove ${row.label}`} icon={Trash2} look="danger" onClick={() => setRemoving(row)} />
            </li>
          ))}
        </ul>
      )}
      <Dialog open={editing !== null} onClose={() => setEditing(null)} title={editing?.id ? 'Change address' : 'New address'}>{editing && <AddressForm row={editing} onDone={() => setEditing(null)} />}</Dialog>
      <ConfirmDialog open={removing !== null} onClose={() => setRemoving(null)} onConfirm={() => remove.mutate(removing.id)} loading={remove.isPending} title="Remove this address?" confirmLabel="Remove">Your old orders keep their address.</ConfirmDialog>
    </Card>
  )
}

function AddressForm({ row, onDone }) {
  const form = useForm({
    schema: addressSchema,
    initial: { label: row.label ?? '', place: row.place ?? '', address: row.address ?? '', is_default: row.is_default ?? false },
    send: (values) => (row.id ? api.put(`/customer/addresses/${row.id}`, values) : api.post('/customer/addresses', values)),
    onDone: async () => { await refresh('profile'); onDone() },
  })
  return (
    <form onSubmit={form.submit} noValidate className="flex flex-col gap-4">
      {form.failure && <Alert tone="bad">{form.failure}</Alert>}
      <Field label="Name of this address" help="Such as Home or Office." error={form.errors.label}><Input dir="auto" {...form.field('label')} /></Field>
      <PlacePicker value={form.values.place} onChange={(place) => form.set('place', place)} error={form.errors.place} />
      <Field label="Address" help="House, street and a landmark." error={form.errors.address}><Textarea dir="auto" rows={3} autoComplete="street-address" {...form.field('address')} /></Field>
      <Checkbox label="Use this address first" checked={form.values.is_default} onChange={(event) => form.set('is_default', event.target.checked)} />
      <Button type="submit" loading={form.isSending}>Save address</Button>
    </form>
  )
}

function Password({ profile }) {
  const toast = useToast()
  const form = useForm({
    schema: passwordSchema,
    initial: { old_password: '', password: '', password_again: '' },
    send: (values) => api.put('/customer/password', values),
    onDone: () => { form.reset(); toast.good('Your password is changed. Other devices are logged out.') },
  })
  if (!profile.has_password) return <Card title="Password"><p>You log in with Google, so you need no password here. If you want one too, use <TextLink to="/forgot-password">Forgot your password</TextLink>.</p></Card>
  return (
    <Card title="Password">
      <form onSubmit={form.submit} noValidate className="flex flex-col gap-4">
        {form.failure && <Alert tone="bad">{form.failure}</Alert>}
        {/* Hidden, but password managers need it to know which account this is. */}
        <input type="email" autoComplete="username" value={profile.email} readOnly hidden />
        <Field label="Password now" error={form.errors.old_password}><PasswordInput autoComplete="current-password" {...form.field('old_password')} /></Field>
        <Field label="New password" help="At least 8 characters." error={form.errors.password}><PasswordInput autoComplete="new-password" {...form.field('password')} /></Field>
        <Field label="New password again" error={form.errors.password_again}><PasswordInput autoComplete="new-password" {...form.field('password_again')} /></Field>
        <Button type="submit" loading={form.isSending} className="self-start">Change password</Button>
      </form>
    </Card>
  )
}
