import { Bike, Check, CookingPot, PackageCheck, Sparkle, ThumbsUp, X } from 'lucide-react'
import { statusNames } from '@shared/order-status.js'
import { cx } from '../lib/cx.js'

const tones = {
  plain: 'border-line bg-page text-ink',
  primary: 'border-primary bg-primary-tint text-primary',
  good: 'border-coriander bg-coriander-tint text-coriander',
  attention: 'border-turmeric bg-turmeric-tint text-ink',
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
  rejected: ['bad', X],
  cancelled: ['bad', X],
}

/** An order's status. Owners and customers have their own words for it. The word is always there, so color is never the only sign. */
export function StatusBadge({ status, names = statusNames }) {
  const [tone, icon] = statusLooks[status]
  return <Badge tone={tone} icon={icon}>{names[status]}</Badge>
}
