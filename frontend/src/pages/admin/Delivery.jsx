import { useState } from 'react'
import { useParams } from 'react-router'
import { riderStates } from '@shared/delivery.js'
import { assignSchema } from '@shared/schemas.js'
import { Alert } from '../../components/Alert.jsx'
import { DeliveryBadge } from '../../components/Badge.jsx'
import { Button } from '../../components/Button.jsx'
import { Card } from '../../components/Card.jsx'
import { DeliveryFacts } from '../../components/DeliveryFacts.jsx'
import { Dialog } from '../../components/Dialog.jsx'
import { EventList } from '../../components/EventList.jsx'
import { Field } from '../../components/Field.jsx'
import { Select, Textarea } from '../../components/Inputs.jsx'
import { PageTitle } from '../../components/PageTitle.jsx'
import { QueryView } from '../../components/QueryView.jsx'
import { ReasonDialog } from '../../components/ReasonDialog.jsx'
import { TextLink } from '../../components/TextLink.jsx'
import { Tracking } from '../../components/Tracking.jsx'
import { api } from '../../lib/api.js'
import { longDate } from '../../lib/dates.js'
import { refresh, useAction, useAdminDelivery, useAdminRiders } from '../../lib/queries.js'
import { useForm } from '../../lib/useForm.js'

const steps = { pending: 'Take it from the rider', delivered: 'Mark as delivered', failed: 'Mark as failed', returning: 'Mark for return', returned: 'Mark as returned', cancelled: 'Cancel order' }

export default function Delivery() {
  const { reference } = useParams()
  const query = useAdminDelivery(reference)
  return <QueryView query={query} rows={6} errorHeading="h1">{(data) => <Content delivery={data} />}</QueryView>
}

function Content({ delivery }) {
  const { reference, status, rider } = delivery
  const [asking, setAsking] = useState(null)
  const [isAssigning, setIsAssigning] = useState(false)
  const move = useAction((step) => api.post(`/admin/deliveries/${reference}/status`, step), { changes: 'admin', success: 'The delivery is changed.', onDone: () => setAsking(null) })
  return (
    <>
      <PageTitle title={`Delivery ${reference}`} action={<Button look="quiet" to="/admin/deliveries">All deliveries</Button>}>For {longDate(delivery.delivery_date)}, {delivery.city}</PageTitle>
      <div className="grid items-start gap-4 lg:grid-cols-2">
        <div className="flex min-w-0 flex-col gap-4">
          <Card>
            <DeliveryBadge status={status} />
            <p className="mt-2">{rider ? <><span dir="auto" className="font-semibold">{rider.name}</span>{rider.phone && <>, <TextLink href={`tel:${rider.phone}`}>{rider.phone}</TextLink></>}</> : 'No rider has this order.'}</p>
            <div className="mt-3 flex flex-wrap gap-2">
              {delivery.can_assign && <Button onClick={() => setIsAssigning(true)}>{rider ? 'Give to another rider' : 'Choose a rider'}</Button>}
              {delivery.next.map((step) => <Button key={step} look="quiet" onClick={() => setAsking(step)}>{steps[step]}</Button>)}
            </div>
          </Card>
          <Tracking delivery={delivery} />
        </div>
        <div className="flex min-w-0 flex-col gap-4">
          <DeliveryFacts delivery={delivery} />
          <Card title="What happened"><EventList events={delivery.events} /></Card>
        </div>
      </div>
      <Dialog open={isAssigning} onClose={() => setIsAssigning(false)} title="Choose a rider"><AssignForm delivery={delivery} onDone={() => setIsAssigning(false)} /></Dialog>
      <ReasonDialog
        open={asking !== null} onClose={() => setAsking(null)} title={`${steps[asking] ?? ''}?`} confirmLabel={steps[asking]} look={['cancelled', 'failed'].includes(asking) ? 'danger' : 'main'}
        loading={move.isPending} error={move.error?.fields?.reason} onConfirm={(reason) => move.mutate({ status: asking, reason })}
      >
        This is normally the work of the rider or the kitchen. Your reason stays in the history.
      </ReasonDialog>
    </>
  )
}

function AssignForm({ delivery, onDone }) {
  const riders = useAdminRiders()
  return <QueryView query={riders}>{(list) => <AssignFields delivery={delivery} riders={list} onDone={onDone} />}</QueryView>
}

function AssignFields({ delivery, riders, onDone }) {
  const own = riders.find((rider) => rider.city_name === delivery.city)
  const form = useForm({
    schema: assignSchema,
    initial: { rider_id: String((own ?? riders[0]).id), reason: '' },
    toRequest: (values) => ({ ...values, rider_id: Number(values.rider_id) }),
    send: (values) => api.post(`/admin/deliveries/${delivery.reference}/assign`, values),
    onDone: async () => { await refresh('admin'); onDone() },
  })
  const chosen = riders.find((rider) => String(rider.id) === form.values.rider_id)
  const isForeign = chosen.city_name !== delivery.city
  return (
    <form onSubmit={form.submit} noValidate className="flex flex-col gap-4">
      {form.failure && <Alert tone="bad">{form.failure}</Alert>}
      <Field label="Rider" error={form.errors.rider_id}>
        <Select {...form.field('rider_id')}>{riders.map((rider) => <option key={rider.id} value={rider.id}>{rider.name}, {rider.city_name}: {riderStates[rider.status].toLowerCase()}</option>)}</Select>
      </Field>
      {isForeign && <Alert tone="attention" title={`This order belongs to ${delivery.city}`}>{chosen.name} is the rider of {chosen.city_name}. Do this only when it cannot be solved in another way.</Alert>}
      <Field label={isForeign ? 'Reason' : 'Reason (optional)'} error={form.errors.reason}><Textarea dir="auto" maxLength={300} {...form.field('reason')} /></Field>
      <Button type="submit" loading={form.isSending} className="self-start">Give the order to this rider</Button>
    </form>
  )
}
