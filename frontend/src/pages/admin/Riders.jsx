import { useState } from 'react'
import { Pencil } from 'lucide-react'
import { riderStates } from '@shared/delivery.js'
import { cities } from '@shared/places.js'
import { riderSchema } from '@shared/schemas.js'
import { Alert } from '../../components/Alert.jsx'
import { Avatar } from '../../components/Avatar.jsx'
import { RiderBadge } from '../../components/Badge.jsx'
import { Button } from '../../components/Button.jsx'
import { Card } from '../../components/Card.jsx'
import { Dialog } from '../../components/Dialog.jsx'
import { Field } from '../../components/Field.jsx'
import { Checkbox, Input, NumberInput, Select } from '../../components/Inputs.jsx'
import { PageTitle } from '../../components/PageTitle.jsx'
import { QueryView } from '../../components/QueryView.jsx'
import { TextLink } from '../../components/TextLink.jsx'
import { useToast } from '../../components/Toast.jsx'
import { api } from '../../lib/api.js'
import { momentText } from '../../lib/dates.js'
import { refresh, useAdminRiders } from '../../lib/queries.js'
import { useForm } from '../../lib/useForm.js'

export default function Riders() {
  const riders = useAdminRiders()
  const [editing, setEditing] = useState(null)
  return (
    <>
      <PageTitle title="Riders">Every city has one rider. An order always goes to the rider of its own city.</PageTitle>
      <QueryView query={riders}>
        {(list) => (
          <>
            <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{list.map((rider) => <li key={rider.id}><Rider rider={rider} onEdit={() => setEditing(rider)} /></li>)}</ul>
            <Dialog open={editing !== null} onClose={() => setEditing(null)} title={`Change ${editing?.name ?? ''}`}>{editing && <RiderForm rider={editing} riders={list} onDone={() => setEditing(null)} />}</Dialog>
          </>
        )}
      </QueryView>
    </>
  )
}

function Rider({ rider, onEdit }) {
  return (
    <Card className="h-full">
      <div className="mb-3 flex items-center gap-3">
        <Avatar person={rider} />
        <div className="min-w-0 flex-1"><h2 dir="auto" className="truncate text-lg font-semibold">{rider.name}</h2><p className="text-muted">{rider.city_name}</p></div>
        <RiderBadge status={rider.status} />
      </div>
      <dl>
        <Fact name="Mobile number">{rider.phone ? <TextLink href={`tel:${rider.phone}`}>{rider.phone}</TextLink> : 'Not saved yet'}</Fact>
        <Fact name="Email">{rider.email}</Fact>
        <Fact name="Website">{rider.is_connected ? 'Open right now' : 'Not open right now'}</Fact>
        <Fact name="Has now">{rider.active_deliveries} of {rider.capacity} deliveries</Fact>
        <Fact name="Place">{rider.shares_location ? (rider.located_at ? `Shared, ${momentText(rider.located_at)}` : 'Not sent yet') : 'Not needed now'}</Fact>
        <Fact name={`Waiting in ${rider.city_name}`}>{rider.waiting > 0 ? <TextLink to={`/admin/deliveries?state=waiting&city=${rider.city}`}>{rider.waiting}</TextLink> : '0'}</Fact>
        <Fact name="Delivered in the city">{rider.delivered}</Fact>
      </dl>
      <Button look="quiet" icon={Pencil} className="mt-3" aria-label={`Change ${rider.name}`} onClick={onEdit}>Change</Button>
    </Card>
  )
}

const Fact = ({ name, children }) => <div className="flex flex-wrap justify-between gap-x-4 border-t border-line py-1"><dt className="text-muted">{name}</dt><dd className="min-w-0 break-words">{children}</dd></div>

function RiderForm({ rider, riders, onDone }) {
  const toast = useToast()
  const form = useForm({
    schema: riderSchema,
    initial: { name: rider.name, phone: rider.phone, city: rider.city, swaps: false, state: rider.state, capacity: String(rider.capacity), is_active: rider.is_active },
    toRequest: (values) => ({ ...values, capacity: Number(values.capacity) }),
    send: (values) => api.put(`/admin/riders/${rider.id}`, values),
    onDone: async () => { await refresh('admin'); toast.good('The rider is saved.'); onDone() },
  })
  const other = riders.find((row) => row.city === form.values.city && row.id !== rider.id)
  return (
    <form onSubmit={form.submit} noValidate className="flex flex-col gap-4">
      {form.failure && <Alert tone="bad">{form.failure}</Alert>}
      <Field label="Name" error={form.errors.name}><Input dir="auto" {...form.field('name')} /></Field>
      <Field label="Mobile number" help="The customer and the kitchen see it during a delivery." error={form.errors.phone}><Input type="tel" {...form.field('phone')} /></Field>
      <Field label="City" error={form.errors.city}><Select {...form.field('city')}>{cities.map((city) => <option key={city.id} value={city.id}>{city.name}</option>)}</Select></Field>
      {other && <Checkbox label={`${other.name} is there now. Change places: ${other.name} goes to ${rider.city_name}.`} checked={form.values.swaps} onChange={(event) => form.set('swaps', event.target.checked)} />}
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Can work now" error={form.errors.state}><Select {...form.field('state')}>{['available', 'busy', 'offline'].map((state) => <option key={state} value={state}>{riderStates[state]}</option>)}</Select></Field>
        <Field label="Deliveries at the same time" help="From 1 to 10." error={form.errors.capacity}><NumberInput {...form.number('capacity')} /></Field>
      </div>
      <Checkbox label="This account is on. Without it the rider gets no deliveries." checked={form.values.is_active} onChange={(event) => form.set('is_active', event.target.checked)} />
      <Button type="submit" loading={form.isSending} className="self-start">Save rider</Button>
    </form>
  )
}
