import { useState } from 'react'
import { Phone } from 'lucide-react'
import { portionsReturned } from '@shared/order-status.js'
import { StatusBadge } from '../../components/Badge.jsx'
import { Button } from '../../components/Button.jsx'
import { DeliveryCard, hasRiderPart } from '../../components/DeliveryCard.jsx'
import { Drawer } from '../../components/Dialog.jsx'
import { EventList } from '../../components/EventList.jsx'
import { Switch } from '../../components/Inputs.jsx'
import { Money } from '../../components/Money.jsx'
import { QueryView } from '../../components/QueryView.jsx'
import { ReasonDialog } from '../../components/ReasonDialog.jsx'
import { ShareLink } from '../../components/ShareLink.jsx'
import { TotalRows } from '../../components/TotalRows.jsx'
import { api } from '../../lib/api.js'
import { longDate, momentText } from '../../lib/dates.js'
import { useAction, useOrder } from '../../lib/queries.js'
import { OrderMessageButton, RiderMessageButton } from '../messages/StartButton.jsx'
import { stepName, useStatusChange } from './order-actions.js'

/** Everything about one order. It is open while there is an id. */
export function OrderDrawer({ id, onClose }) {
  const order = useOrder(id)
  const change = useStatusChange()
  const [stopping, setStopping] = useState(null)
  const move = (status, reason) => change.mutate({ id, status, reason }, { onSuccess: () => setStopping(null) })
  return (
    <>
      <Drawer open={Boolean(id)} onClose={onClose} title={order.data?.customer_name ?? 'Order'}>
        <QueryView query={order} rows={6}>{(data) => <Details order={data} change={change} onMove={move} onStop={setStopping} />}</QueryView>
      </Drawer>
      <ReasonDialog
        open={stopping !== null}
        onClose={() => setStopping(null)}
        onConfirm={(reason) => move(stopping, reason)}
        loading={change.isPending}
        title={stopping === 'rejected' ? 'Reject this order?' : 'Cancel this order?'}
        confirmLabel={stopping === 'rejected' ? 'Reject' : 'Cancel order'}
        // The food is cooked by then, so the customer should hear why.
        isOptional={['new', 'accepted'].includes(order.data?.status)}
        choices={['We are sold out', 'We have to close today', 'We cannot reach you']}
        error={change.error?.fields?.reason}
      >
        Its portions go back to your menu, and the customer sees your reason. You cannot undo this.
      </ReasonDialog>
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
            ? <Button key={status} look="quiet" onClick={() => onStop(status)}>{stepName(order, status)}</Button>
            : <Button key={status} loading={change.isPending} onClick={() => onMove(status)}>{stepName(order, status)}</Button>))}
        </div>
      )}
      {order.delivery && (
        <div className="border-t border-line pt-4">
          <h3 className="mb-2 font-semibold">Rider</h3>
          {hasRiderPart(order)
            ? <DeliveryCard delivery={order.delivery} side="kitchen" chat={<RiderMessageButton base="/app/messages" kind="kitchen_rider" reference={order.reference}>Write to the rider</RiderMessageButton>} />
            : <p className="text-muted">{order.status === 'cancelled' ? 'No rider is needed any more.' : 'You deliver this order yourself.'}</p>}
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
        <EventList events={order.events} />
      </div>
      <div className="border-t border-line pt-4"><ShareLink path={`/track/${order.tracking_code}`} label="Tracking link for the customer" /></div>
    </div>
  )
}
