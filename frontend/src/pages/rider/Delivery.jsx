import { useState } from 'react'
import { useNavigate, useParams } from 'react-router'
import { trackedStatuses } from '@shared/delivery.js'
import { Alert } from '../../components/Alert.jsx'
import { DeliveryBadge } from '../../components/Badge.jsx'
import { Button } from '../../components/Button.jsx'
import { Card } from '../../components/Card.jsx'
import { DeliveryFacts } from '../../components/DeliveryFacts.jsx'
import { ConfirmDialog } from '../../components/Dialog.jsx'
import { EventList } from '../../components/EventList.jsx'
import { Money } from '../../components/Money.jsx'
import { PageTitle } from '../../components/PageTitle.jsx'
import { QueryView } from '../../components/QueryView.jsx'
import { ReasonDialog } from '../../components/ReasonDialog.jsx'
import { EmptyState } from '../../components/States.jsx'
import { Tracking } from '../../components/Tracking.jsx'
import { api } from '../../lib/api.js'
import { longDate } from '../../lib/dates.js'
import { useAction, useRiderDelivery } from '../../lib/queries.js'
import { useSharedPlace } from '../../lib/share-place.js'
import { RiderMessageButton } from '../messages/StartButton.jsx'

/** What the rider presses. The order here is the order of the buttons. */
const steps = {
  accepted: 'Accept delivery',
  at_pickup: 'I am at the kitchen',
  picked_up: 'I have the food',
  in_transit: 'Start driving',
  at_customer: 'I am at the customer',
  delivered: 'Delivered',
  returned: 'The kitchen has it back',
  returning: 'Bring it back',
  failed: 'Could not deliver',
  pending: 'Give it back',
}
const next = {
  pending: 'Nobody has this order. You can take it.', assigned: 'Can you take this order?', accepted: 'Go to the kitchen.', at_pickup: 'Check the food, then take it.', picked_up: 'Go to the customer.',
  in_transit: 'You are on the way to the customer.', at_customer: 'Give the food to the customer.', failed: 'Try again, or bring the food back to the kitchen.', returning: 'Bring the food back to the kitchen.',
  delivered: 'This delivery is done. Thank you.', returned: 'The food is back in the kitchen.', cancelled: 'This order was cancelled. You do not need to do anything.',
}
const reasons = {
  pending: ['I am too far away', 'My bike has a problem', 'The kitchen is closed', 'The food is not ready'],
  failed: ['Nobody opens the door', 'The customer does not answer the phone', 'I cannot find the address', 'The customer does not want the food'],
}

export default function Delivery() {
  const { reference } = useParams()
  const query = useRiderDelivery(reference)
  // It was given to somebody else while this page was open.
  if (query.error?.status === 404) return <EmptyState title="This delivery is not yours" action={<Button to="/rider">Your deliveries</Button>}>It was given to somebody else, or the kitchen brings it itself.</EmptyState>
  return <QueryView query={query} rows={6} errorHeading="h1">{(data) => <Content delivery={data} />}</QueryView>
}

function Content({ delivery }) {
  const { reference, status } = delivery
  const navigate = useNavigate()
  const [asking, setAsking] = useState(null)
  const { place } = useSharedPlace()
  const move = useAction((step) => api.post(`/rider/deliveries/${reference}/status`, step), {
    changes: 'rider',
    onDone: (answer) => { setAsking(null); if (!answer.delivery) navigate('/rider') },
  })
  const press = (step) => (['pending', 'failed', 'delivered'].includes(step) ? setAsking(step) : move.mutate({ status: step }))
  const buttons = Object.keys(steps).filter((step) => delivery.next.includes(step))
  const nameOf = (step) => (step === 'pending' && status === 'assigned' ? 'Say no' : step === 'in_transit' && status === 'failed' ? 'Try again' : steps[step])
  const isMine = status !== 'pending'
  const isRunning = trackedStatuses.includes(status)
  const chat = (kind, children) => delivery.can_chat && <RiderMessageButton base="/rider/messages" kind={kind} reference={reference}>{children}</RiderMessageButton>
  return (
    <>
      <PageTitle title={`Delivery ${reference}`} action={<Button look="quiet" to="/rider">All deliveries</Button>}>For {longDate(delivery.delivery_date)}</PageTitle>
      <div className="grid items-start gap-4 lg:grid-cols-2">
        <div className="flex min-w-0 flex-col gap-4">
          <Card>
            <div aria-live="polite" className="flex flex-col items-start gap-2"><DeliveryBadge status={status} /><p className="text-lg font-semibold">{next[status]}</p></div>
            {buttons.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-2">
                {buttons.map((step, index) => <Button key={step} look={index === 0 ? 'main' : 'quiet'} loading={move.isPending && move.variables?.status === step} onClick={() => press(step)}>{nameOf(step)}</Button>)}
              </div>
            )}
          </Card>
          {isRunning && <Card title="On the map"><Tracking isMe delivery={{ ...delivery, location: place ?? delivery.location }} /></Card>}
          {delivery.events.length > 0 && <Card title="What happened"><EventList events={delivery.events} /></Card>}
        </div>
        <div className="flex min-w-0 flex-col gap-4">
          {isMine && !delivery.has_account && isRunning && <Alert title="This customer has no account">You cannot write to them here. Please call.</Alert>}
          <DeliveryFacts delivery={delivery} isHidden={['pending', 'assigned'].includes(status)} kitchenAction={chat('kitchen_rider', 'Write to the kitchen')} customerAction={delivery.has_account && chat('customer_rider', 'Write to the customer')} />
        </div>
      </div>
      <ReasonDialog
        open={asking === 'pending' || asking === 'failed'} onClose={() => setAsking(null)} choices={reasons[asking]}
        title={asking === 'failed' ? 'Why could you not deliver it?' : status === 'assigned' ? 'Why can you not take it?' : 'Why do you give it back?'}
        confirmLabel={asking && nameOf(asking)} loading={move.isPending} error={move.error?.fields?.reason} onConfirm={(reason) => move.mutate({ status: asking, reason })}
      >
        {asking === 'failed' ? 'The customer and the kitchen see this reason.' : 'The kitchen and the admin see this reason. The order then waits for somebody else.'}
      </ReasonDialog>
      <ConfirmDialog open={asking === 'delivered'} onClose={() => setAsking(null)} onConfirm={() => move.mutate({ status: 'delivered' })} loading={move.isPending} look="main" title="Does the customer have the food?" confirmLabel="Yes, delivered">
        {delivery.payment_status === 'paid' ? 'It is already paid.' : <>Take <Money paisa={delivery.total_paisa} className="font-semibold" /> from the customer for the kitchen.</>} You cannot undo this.
      </ConfirmDialog>
    </>
  )
}
