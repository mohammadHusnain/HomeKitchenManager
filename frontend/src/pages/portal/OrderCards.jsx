import { ChevronRight } from 'lucide-react'
import { Link } from 'react-router'
import { customerStatusNames, orderSteps } from '@shared/order-status.js'
import { Badge, StatusBadge } from '../../components/Badge.jsx'
import { Money } from '../../components/Money.jsx'
import { cx } from '../../lib/cx.js'
import { dayName, shortDate } from '../../lib/dates.js'

const dishesOf = (order) => order.items.map((item) => `${item.quantity} × ${item.dish_name}`).join(', ')

/** An order that is still on its way: a kitchen ticket with its progress. */
export function OpenOrder({ order }) {
  const now = orderSteps.indexOf(order.status)
  return (
    <li className="min-w-0">
      <Link to={`/portal/orders/${order.reference}`} className="ticket group block h-full bg-latte px-8 py-6 text-ink no-underline">
        <p className="flex items-baseline justify-between gap-4"><span dir="auto" className="min-w-0 font-semibold">{order.kitchen.name}</span><span className="text-sm tabular-nums">{order.reference}</span></p>
        <p className="mt-4 text-3xl font-medium tracking-tight">{customerStatusNames[order.status]}</p>
        <p className="mt-1">For {dayName(order.delivery_date)}, {shortDate(order.delivery_date)}</p>
        <span aria-hidden="true" className="mt-4 flex gap-1">{orderSteps.map((step, index) => <span key={step} className={cx('h-1 flex-1 rounded-full', index <= now ? 'bg-ink' : 'bg-ink/20')} />)}</span>
        <span className="mt-4 inline-flex items-center gap-1 font-semibold group-hover:underline">Follow this order <ChevronRight aria-hidden="true" className="size-4" /></span>
      </Link>
    </li>
  )
}

export function OrderList({ orders }) {
  return (
    <ul className="rounded-card bg-surface px-4 md:px-6">
      {orders.map((order) => (
        <li key={order.reference} className="border-b border-line last:border-0">
          <Link to={`/portal/orders/${order.reference}`} className="group flex items-center gap-4 rounded-control py-4 text-ink no-underline">
            <span className="flex min-w-0 flex-1 flex-col gap-1 md:flex-row md:items-center md:gap-6">
              <span className="min-w-0 flex-1">
                <span className="block font-semibold tabular-nums group-hover:text-primary group-hover:underline">{order.reference}</span>
                <span dir="auto" className="line-clamp-2 text-muted">{dishesOf(order)}</span>
              </span>
              <span className="text-sm text-muted md:w-cell md:shrink-0"><span dir="auto" className="block">{order.kitchen.name}</span>{dayName(order.delivery_date)}, {shortDate(order.delivery_date)}</span>
              <span className="flex flex-wrap items-center gap-2 md:w-cell md:shrink-0 md:justify-end"><StatusBadge status={order.status} names={customerStatusNames} />{order.payment_status === 'paid' && <Badge>Paid</Badge>}</span>
            </span>
            <Money paisa={order.total_paisa} className="font-semibold md:min-w-16 md:text-right" />
            <ChevronRight aria-hidden="true" className="size-icon shrink-0 text-muted" />
          </Link>
        </li>
      ))}
    </ul>
  )
}
