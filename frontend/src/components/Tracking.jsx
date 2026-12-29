import { trackedStatuses } from '@shared/delivery.js'
import { ageText, isOld, minutesLeft, useNow } from '../lib/tracking.js'
import { DeliveryMap } from './DeliveryMap.jsx'

/** Where the rider is, how old that news is, and a rough time when it can be known. Shown only while the rider has the delivery. */
export function Tracking({ delivery, isMe = false }) {
  const now = useNow()
  const { status, location, pickup, dropoff } = delivery
  if (!trackedStatuses.includes(status) || (!location && !pickup && !dropoff)) return null
  const isLate = Boolean(location) && isOld(location, now)
  const minutes = minutesLeft(delivery, now)
  return (
    <div className="flex flex-col gap-2">
      <DeliveryMap pickup={pickup} dropoff={dropoff} location={location} isOld={isLate} />
      <p className="text-sm">
        {!location && (isMe ? 'Your place is not on the map yet.' : 'The rider\'s phone has not sent its place yet.')}
        {location && !isLate && <><span className="font-semibold">{isMe ? 'Your place' : 'Rider'} seen {ageText(location, now)}.</span> Exact to about {location.accuracy_m} m.</>}
        {isLate && <span className="font-semibold">The last place is from {ageText(location, now)}. The phone may have no connection.</span>}
      </p>
      {minutes && <p className="text-sm"><span className="font-semibold">Roughly {minutes[0]} to {minutes[1]} minutes to the customer&apos;s area.</span> A guess from the straight distance, without traffic.</p>}
      <p className="text-sm text-muted">Kitchen and customer stand in the middle of their area, not at the exact house.</p>
    </div>
  )
}
