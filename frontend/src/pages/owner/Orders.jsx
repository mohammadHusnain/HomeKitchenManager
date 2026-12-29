import { useState } from 'react'
import { useSearchParams } from 'react-router'
import { deliveryNames, isOver } from '@shared/delivery.js'
import { statusNames } from '@shared/order-status.js'
import { Badge, StatusBadge } from '../../components/Badge.jsx'
import { Button } from '../../components/Button.jsx'
import { Field } from '../../components/Field.jsx'
import { Input, Select } from '../../components/Inputs.jsx'
import { Money } from '../../components/Money.jsx'
import { PageTitle } from '../../components/PageTitle.jsx'
import { QueryView } from '../../components/QueryView.jsx'
import { EmptyState } from '../../components/States.jsx'
import { Table } from '../../components/Table.jsx'
import { dateParam, dayName, longDate, shortDate } from '../../lib/dates.js'
import { useOrders } from '../../lib/queries.js'
import { OrderDrawer } from './OrderDrawer.jsx'
import { stepName, useStatusChange } from './order-actions.js'

export default function Orders() {
  const [params, setParams] = useSearchParams()
  const filters = { date: dateParam(params, 'date') ?? '', status: Object.hasOwn(statusNames, params.get('status')) ? params.get('status') : '' }
  const orders = useOrders(filters)
  const change = useStatusChange()
  // The open order is in the address, so the dashboard can link to it.
  const openId = params.get('order')
  const [isChanging, setIsChanging] = useState(null)

  const update = (part) => {
    const next = { ...filters, order: openId ?? '', ...part }
    setParams(Object.fromEntries(Object.entries(next).filter(([, value]) => value)), { replace: true })
  }
  const move = (order, status) => {
    setIsChanging(order.id)
    change.mutate({ id: order.id, status }, { onSettled: () => setIsChanging(null) })
  }
  const isFiltered = Boolean(filters.date || filters.status)

  return (
    <>
      <PageTitle title="Orders">{filters.date ? `Orders for ${longDate(filters.date)}.` : 'Orders for today and later.'}</PageTitle>
      <div className="mb-6 flex flex-wrap items-end gap-4 rounded-card bg-surface p-4">
        <Field label="Day" className="flex-1 sm:flex-none"><Input type="date" value={filters.date} onChange={(event) => update({ date: event.target.value })} /></Field>
        <Field label="Status" className="flex-1 sm:flex-none">
          <Select value={filters.status} onChange={(event) => update({ status: event.target.value })}>
            <option value="">All</option>
            {Object.keys(statusNames).map((status) => <option key={status} value={status}>{statusNames[status]}</option>)}
          </Select>
        </Field>
        {isFiltered && <Button look="quiet" onClick={() => update({ date: '', status: '' })}>Clear filters</Button>}
      </div>
      <QueryView query={orders} rows={6}>
        {(data) => (
          <>
            {data.days.length > 0 && <ToCook days={data.days} />}
            {data.orders.length === 0 ? (
              isFiltered
                ? <EmptyState title="No orders match" action={<Button look="quiet" onClick={() => update({ date: '', status: '' })}>Clear filters</Button>}>Choose another day or status.</EmptyState>
                : <EmptyState plate="karahi" title="No orders yet" action={<Button to="/app/menu">Open weekly menu</Button>}>Put dishes on your menu and share its link. New orders appear here by themselves.</EmptyState>
            ) : (
              <div className="rounded-card bg-surface px-4 py-2"><Table
                caption="Orders"
                rows={data.orders}
                columns={[
                  { key: 'customer', label: 'Customer', lead: true, render: (order) => <span dir="auto">{order.customer_name}{order.area && <span className="block font-normal text-muted">{order.area}</span>}</span> },
                  { key: 'day', label: 'For', render: (order) => <span className="whitespace-nowrap">{dayName(order.delivery_date)}, {shortDate(order.delivery_date)}</span> },
                  { key: 'portions', label: 'Portions', number: true },
                  { key: 'total', label: 'Total', number: true, render: (order) => <Money paisa={order.total_paisa} /> },
                  { key: 'status', label: 'Status', render: (order) => <span className="inline-flex flex-wrap justify-end gap-1 md:justify-start"><StatusBadge status={order.status} />{order.payment_status === 'paid' && <Badge>Paid</Badge>}<RiderNote order={order} /></span> },
                  {
                    key: 'actions', label: 'Next step', hideLabel: true, number: true, render: (order) => {
                      // Without a rider the kitchen decides itself, but not by accident: that choice is in the details.
                      const next = ['pending', 'assigned'].includes(order.delivery_status) && order.status === 'ready' ? undefined : order.next_statuses.find((status) => status !== 'cancelled')
                      return (
                        <span className="flex w-full flex-wrap justify-end gap-2">
                          <Button look="quiet" aria-label={`Details of the order from ${order.customer_name}`} onClick={() => update({ order: String(order.id) })}>Details</Button>
                          {next && <Button look={order.status === 'new' ? 'main' : 'quiet'} aria-label={`${stepName(order, next)}: order from ${order.customer_name}`} loading={isChanging === order.id} onClick={() => move(order, next)}>{stepName(order, next)}</Button>}
                        </span>
                      )
                    },
                  },
                ]}
              /></div>
            )}
          </>
        )}
      </QueryView>
      <OrderDrawer id={openId} onClose={() => update({ order: '' })} />
    </>
  )
}

/** Who has the food, as long as it is not over. */
function RiderNote({ order }) {
  if (!order.delivery_status || isOver(order.delivery_status)) return null
  return <span dir="auto" className="w-full text-sm text-muted">{deliveryNames[order.delivery_status]}{order.rider_name && `: ${order.rider_name}`}</span>
}

/** How much to cook, day by day. Only accepted and cooking orders count. */
function ToCook({ days }) {
  return (
    <section aria-labelledby="to-cook" className="mb-6">
      <h2 id="to-cook" className="mb-4 text-2xl">Portions to cook</h2>
      <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {days.map((day) => (
          <li key={day.date} className="ticket bg-latte-tint py-4 pr-6 pl-8">
            <p className="mb-2 flex items-baseline justify-between gap-4 text-lg font-semibold"><span>{dayName(day.date)}, {shortDate(day.date)}</span><span className="text-3xl font-medium tabular-nums">{day.portions_to_cook}</span></p>
            {day.dishes.map((dish) => <p key={dish.dish_name} className="flex justify-between gap-4 border-t border-ink/10 py-1"><span dir="auto" className="min-w-0">{dish.dish_name}</span><span className="tabular-nums">{dish.portions}</span></p>)}
          </li>
        ))}
      </ul>
    </section>
  )
}
