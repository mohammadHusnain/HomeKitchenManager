import { Phone } from 'lucide-react'
import { busyStatuses, trackedStatuses } from '@shared/delivery.js'
import { DeliveryBadge } from './Badge.jsx'
import { Button } from './Button.jsx'
import { Tracking } from './Tracking.jsx'

/** What each side should know about a step. The badge says the step itself. */
const texts = {
  customer: {
    pending: 'We are looking for a rider.', assigned: 'We have asked the rider of your city.', accepted: 'The rider goes to the kitchen now.', at_pickup: 'The rider picks up your food.', picked_up: 'The rider has your food.',
    in_transit: 'Your food is coming to you.', at_customer: 'The rider is at your place. Please open the door.', failed: 'The rider could not deliver it, and may try again.', returning: 'The food goes back to the kitchen. Please call them.',
    delivered: 'The rider brought your food.', returned: 'The food went back to the kitchen.',
  },
  kitchen: {
    pending: 'No rider can take it right now. It goes to your city\'s rider as soon as that is possible. You can also deliver it yourself.', assigned: 'The rider of the city was asked and has 10 minutes to answer.', accepted: 'The rider is coming to you.',
    at_pickup: 'The rider is at your kitchen. Please hand over the food.', picked_up: 'The rider has the food.', in_transit: 'The food is on its way to the customer.', at_customer: 'The rider is at the customer.',
    failed: 'The rider could not deliver it. They try again or bring it back.', returning: 'The rider brings the food back. Mark the order as returned when you have it.', delivered: 'The customer has the food.', returned: 'The food came back to you.',
  },
}

/** The rider's part of one order, for its customer and its kitchen. `chat` is the button that opens the conversation. */
export function DeliveryCard({ delivery, side, chat }) {
  const { status, rider } = delivery
  return (
    <div className="flex flex-col gap-3">
      <div aria-live="polite" className="flex flex-col items-start gap-1"><DeliveryBadge status={status} /><p>{texts[side][status]}</p></div>
      {rider && trackedStatuses.includes(status) && (
        <div className="flex flex-wrap items-center gap-2">
          <span dir="auto" className="mr-auto font-semibold">{rider.name}</span>
          {rider.phone && <Button look="quiet" icon={Phone} href={`tel:${rider.phone}`}>Call</Button>}
          {busyStatuses.includes(status) && chat}
        </div>
      )}
      <Tracking delivery={delivery} />
    </div>
  )
}

/** The kitchen brings some orders itself. Then the rider's part is over before it began. */
export const hasRiderPart = (order) => Boolean(order.delivery) && order.delivery.status !== 'cancelled'
