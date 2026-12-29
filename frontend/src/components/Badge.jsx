import { Bike, Check, CircleAlert, CircleDot, Clock, CookingPot, MapPin, Moon, PackageCheck, Sparkle, Store, ThumbsUp, Undo2, X } from 'lucide-react'
import { deliveryNames, riderStates } from '@shared/delivery.js'
import { statusNames } from '@shared/order-status.js'
import { cx } from '../lib/cx.js'

const tones = {
  plain: 'border-line bg-page text-ink',
  primary: 'border-primary bg-primary-tint text-primary',
  good: 'border-leaf bg-leaf-tint text-leaf',
  attention: 'border-latte bg-latte-tint text-ink',
  bad: 'border-danger bg-danger-tint text-danger',
}

export function Badge({ tone = 'plain', icon: Icon, children }) {
  return (
    <span className={cx('inline-flex items-center gap-1 rounded-full border px-2 text-sm font-semibold whitespace-nowrap', tones[tone])}>
      {Icon && <Icon aria-hidden="true" className="size-3" />}
      {children}
    </span>
  )
}

const statusLooks = {
  new: ['attention', Sparkle],
  accepted: ['primary', ThumbsUp],
  cooking: ['primary', CookingPot],
  ready: ['primary', PackageCheck],
  on_the_way: ['primary', Bike],
  delivered: ['good', Check],
  failed: ['bad', CircleAlert],
  returned: ['attention', Undo2],
  rejected: ['bad', X],
  cancelled: ['bad', X],
}

/** An order's status. Owners and customers have their own words for it. The word is always there, so color is never the only sign. */
export function StatusBadge({ status, names = statusNames }) {
  const [tone, icon] = statusLooks[status]
  return <Badge tone={tone} icon={icon}>{names[status]}</Badge>
}

const deliveryLooks = {
  pending: ['attention', Clock],
  assigned: ['attention', Bike],
  accepted: ['primary', ThumbsUp],
  at_pickup: ['primary', Store],
  picked_up: ['primary', PackageCheck],
  in_transit: ['primary', Bike],
  at_customer: ['primary', MapPin],
  delivered: ['good', Check],
  failed: ['bad', CircleAlert],
  returning: ['attention', Undo2],
  returned: ['plain', Undo2],
  cancelled: ['bad', X],
}
/** The step of the rider's delivery. */
export function DeliveryBadge({ status }) {
  const [tone, icon] = deliveryLooks[status]
  return <Badge tone={tone} icon={icon}>{deliveryNames[status]}</Badge>
}

const riderLooks = { available: ['good', CircleDot], busy: ['attention', Bike], offline: ['plain', Moon], inactive: ['bad', X] }
export function RiderBadge({ status }) {
  const [tone, icon] = riderLooks[status]
  return <Badge tone={tone} icon={icon}>{riderStates[status]}</Badge>
}
