import { ChevronRight } from 'lucide-react'
import { Link } from 'react-router'
import { DeliveryBadge } from '../../components/Badge.jsx'
import { Money } from '../../components/Money.jsx'
import { momentText } from '../../lib/dates.js'

/** From which kitchen to which area. The street is on the page of the delivery. */
export function DeliveryRows({ deliveries }) {
  return (
    <ul className="rounded-card bg-surface px-4">
      {deliveries.map((row) => (
        <li key={row.reference} className="border-b border-line last:border-0">
          <Link to={`/rider/deliveries/${row.reference}`} className="group flex items-center gap-3 py-3 text-ink no-underline">
            <span className="min-w-0 flex-1">
              <span className="flex flex-wrap items-center gap-2"><span className="font-semibold tabular-nums group-hover:underline">{row.reference}</span><DeliveryBadge status={row.status} /></span>
              <span className="block"><span dir="auto">{row.kitchen.name}</span>, {row.kitchen.area}</span>
              <span className="block text-muted">to {row.customer_area}. {row.portions} {row.portions === 1 ? 'portion' : 'portions'}, {momentText(row.changed_at)}</span>
            </span>
            <span className="text-right"><Money paisa={row.total_paisa} className="block font-semibold" /><span className="text-sm text-muted">{row.payment_status === 'paid' ? 'Paid' : 'Not paid'}</span></span>
            <ChevronRight aria-hidden="true" className="size-icon shrink-0 text-muted" />
          </Link>
        </li>
      ))}
    </ul>
  )
}
