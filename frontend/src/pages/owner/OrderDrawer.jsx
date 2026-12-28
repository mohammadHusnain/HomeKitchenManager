import { useState } from 'react'
import { Phone } from 'lucide-react'
import { portionsReturned, statusNames } from '@shared/order-status.js'
import { StatusBadge } from '../../components/Badge.jsx'
import { Button } from '../../components/Button.jsx'
import { ConfirmDialog, Drawer } from '../../components/Dialog.jsx'
import { Switch } from '../../components/Inputs.jsx'
import { Money } from '../../components/Money.jsx'
import { QueryView } from '../../components/QueryView.jsx'
import { ShareLink } from '../../components/ShareLink.jsx'
import { TotalRows } from '../../components/TotalRows.jsx'
import { api } from '../../lib/api.js'
import { longDate, momentText } from '../../lib/dates.js'
import { useAction, useOrder } from '../../lib/queries.js'
import { OrderMessageButton } from '../messages/StartButton.jsx'
import { stepNames, useStatusChange } from './order-actions.js'

/** Everything about one order. It is open while there is an id. */
export function OrderDrawer({ id, onClose }) {
  const order = useOrder(id)
  const change = useStatusChange()
  const [stopping, setStopping] = useState(null)
  const move = (status) => change.mutate({ id, status }, { onSettled: () => setStopping(null) })
  return (
    <>
      <Drawer open={Boolean(id)} onClose={onClose} title={order.data?.customer_name ?? 'Order'}>
        <QueryView query={order} rows={6}>{(data) => <Details order={data} change={change} onMove={move} onStop={setStopping} />}</QueryView>
      </Drawer>
      <ConfirmDialog
        open={stopping !== null}
        onClose={() => setStopping(null)}
        onConfirm={() => move(stopping)}
        loading={change.isPending}
        title={stopping === 'rejected' ? 'Reject this order?' : 'Cancel this order?'}
        confirmLabel={stepNames[stopping]}
      >
        Its portions go back to your menu, and the customer sees it on the tracking page. You cannot undo this.
      </ConfirmDialog>
    </>
  )
}

function Details({ order, change, onMove, onStop }) {
  const payment = useAction((isPaid) => api.patch(`/orders/${order.id}/payment`, { payment_status: isPaid ? 'paid' : 'unpaid' }), { changes: 'orders' })
  const profit = order.items.reduce((sum, item) => sum + item.profit_paisa, 0)
  return (
    <div className="flex flex-col gap-6">
      <div>
        <StatusBadge status={order.status} />
        <p className="mt-2 text-lg font-semibold">{longDate(order.delivery_date)}</p>
        <p className="text-muted">Order {order.reference}, placed {momentText(order.created_at)}</p>
      </div>
      {order.next_statuses.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {order.next_statuses.map((status) => (portionsReturned.includes(status)
            ? <Button key={status} look="quiet" onClick={() => onStop(status)}>{stepNames[status]}</Button>
            : <Button key={status} loading={change.isPending} onClick={() => onMove(status)}>{stepNames[status]}</Button>))}
        </div>
      )}
      <div className="flex flex-col items-start gap-2 border-t border-line pt-4">
        <p dir="auto">{order.address}{order.area && `, ${order.area}`}</p>
        {order.instructions && <p dir="auto" className="rounded-control bg-latte-tint px-3 py-2">{order.instructions}</p>}
        <div className="flex flex-wrap gap-2">
          <Button look="quiet" icon={Phone} href={`tel:${order.phone}`}>{order.phone}</Button>
          {order.has_account && <OrderMessageButton base="/app/messages" reference={order.reference}>Write to the customer</OrderMessageButton>}
        </div>
      </div>
      <div className="border-t border-line pt-4">
        <ul className="mb-3 flex flex-col gap-2">
          {order.items.map((item) => (
            <li key={item.id} className="flex justify-between gap-4">
              <span dir="auto" className="min-w-0">{item.quantity} × {item.dish_name}</span>
              <Money paisa={item.line_total_paisa} />
            </li>
          ))}
        </ul>
        <TotalRows subtotal={order.subtotal_paisa} delivery={order.delivery_fee_paisa} total={order.total_paisa} />
        <p className="mt-2 flex justify-between gap-4 text-muted"><span>{profit < 0 ? 'Your loss on the dishes' : 'Your profit on the dishes'}</span><Money paisa={Math.abs(profit)} /></p>
      </div>
      <div className="flex items-center justify-between gap-4 border-t border-line pt-4">
        <span className="font-semibold">Paid</span>
        <Switch label="Paid" checked={order.payment_status === 'paid'} disabled={payment.isPending} onChange={(isPaid) => payment.mutate(isPaid)} />
      </div>
      <div className="border-t border-line pt-4">
        <h3 className="mb-2 font-semibold">What happened</h3>
        <ul>{order.history.map((row) => <li key={row.status} className="flex justify-between gap-4 py-1"><span>{statusNames[row.status]}</span><span className="text-muted">{momentText(row.created_at)}</span></li>)}</ul>
      </div>
      <div className="border-t border-line pt-4"><ShareLink path={`/track/${order.tracking_code}`} label="Tracking link for the customer" /></div>
    </div>
  )
}
