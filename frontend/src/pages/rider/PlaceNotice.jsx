import { MapPin } from 'lucide-react'
import { Alert } from '../../components/Alert.jsx'
import { Button } from '../../components/Button.jsx'
import { startSharing, useSharedPlace } from '../../lib/share-place.js'

const problems = {
  asking: ['info', 'Please allow your location', 'Your browser asks for it now. The customer and the kitchen see where you are until this delivery is over.'],
  denied: ['bad', 'Your location is blocked', 'Allow the location for this website in the settings of your browser, then try again. You can still do every step of the delivery.'],
  'no-signal': ['attention', 'Your phone does not find its place', 'Switch on GPS, or go outside. It tries again by itself.'],
  'not-sent': ['attention', 'Your place was not sent', 'The connection is weak. It is sent again as soon as it can be.'],
  'not-possible': ['attention', 'Your location cannot be shared here', 'Browsers allow it only on a secure address that starts with https. You can still do every step of the delivery.'],
}

/** Tells the rider honestly whether the others can see where they are. */
export function PlaceNotice() {
  const { status } = useSharedPlace()
  if (status === 'off') return null
  if (status === 'on') return <p role="status" className="mb-3 flex items-center gap-2 text-sm font-semibold text-leaf"><MapPin aria-hidden="true" className="size-4" />Your place is shared for this delivery. Keep this page open.</p>
  const [tone, title, text] = problems[status]
  return <div className="mb-3"><Alert tone={tone} title={title} action={status === 'denied' && <Button look="quiet" onClick={startSharing}>Try again</Button>}>{text}</Alert></div>
}
