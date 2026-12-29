import { useState } from 'react'
import { Phone } from 'lucide-react'
import { useLocation, useParams } from 'react-router'
import { customerStatusNames } from '@shared/order-status.js'
import { Alert } from '../../components/Alert.jsx'
import { Badge, StatusBadge } from '../../components/Badge.jsx'
import { Button } from '../../components/Button.jsx'
import { Card } from '../../components/Card.jsx'
import { DeliveryCard, hasRiderPart } from '../../components/DeliveryCard.jsx'
import { ConfirmDialog } from '../../components/Dialog.jsx'
import { EventList } from '../../components/EventList.jsx'
import { Money } from '../../components/Money.jsx'
import { OrderSteps } from '../../components/OrderSteps.jsx'
import { PageTitle } from '../../components/PageTitle.jsx'
import { QueryView } from '../../components/QueryView.jsx'
import { TextLink } from '../../components/TextLink.jsx'
import { TotalRows } from '../../components/TotalRows.jsx'
import { api } from '../../lib/api.js'
import { longDate, momentText } from '../../lib/dates.js'
import { useAction, useMyOrder } from '../../lib/queries.js'
import { OrderMessageButton, RiderMessageButton } from '../messages/StartButton.jsx'

export default function Order() {
  const { reference } = useParams()
  const order = useMyOrder(reference)
  return <QueryView query={order} rows={6} errorHeading="h1">{(data) => <Content order={data} />}</QueryView>
}

function Content({ order }) {
  const { kitchen } = order
  const isNew = useLocation().state?.placed
  const [isCancelling, setIsCancelling] = useState(false)
  const cancel = useAction(() => api.post(`/customer/orders/${order.reference}/cancel`), { changes: 'myOrders', success: 'Your order was cancelled.', onDone: () => setIsCancelling(false) })
  return (
    <>
      <PageTitle title={`Order ${order.reference}`} action={<Button look="quiet" to="/portal/orders">All orders</Button>}>Placed {momentText(order.created_at)}.</PageTitle>
      {isNew && order.status === 'new' && <div className="mb-6"><Alert tone="good" title="Your order is placed">The kitchen knows about it. You see here when it answers. You pay when the food arrives.</Alert></div>}
      <div className="grid items-start gap-4 lg:grid-cols-2">
        <div className="flex min-w-0 flex-col gap-4">
          <Card>
            <div className="mb-4 flex flex-wrap items-start justify-between gap-4">
              <div><h2 dir="auto" className="text-2xl">{kitchen.name}</h2><p className="text-muted">For {longDate(order.delivery_date)}</p></div>
              <StatusBadge status={order.status} names={customerStatusNames} />
            </div>
            <div aria-live="polite"><OrderSteps status={order.status} history={order.history} delivery={order.delivery?.status} /></div>
            <div className="mt-6 flex flex-wrap gap-2 border-t border-line pt-4">
              <OrderMessageButton look="main" base="/portal/messages" reference={order.reference}>Write to the kitchen</OrderMessageButton>
              {kitchen.phone && <Button look="quiet" icon={Phone} href={`tel:${kitchen.phone}`}>Call</Button>}
              {order.can_cancel && <Button look="quiet" onClick={() => setIsCancelling(true)}>Cancel order</Button>}
            </div>
          </Card>
          {hasRiderPart(order) && (
            <Card title="Your rider">
              <DeliveryCard delivery={order.delivery} side="customer" chat={<RiderMessageButton base="/portal/messages" kind="customer_rider" reference={order.reference}>Write to the rider</RiderMessageButton>} />
            </Card>
          )}
        </div>
        <div className="flex min-w-0 flex-col gap-4">
          <section aria-labelledby="order-items" className="receipt bg-surface px-6 pt-6">
            <div className="mb-4 flex items-center justify-between gap-4"><h2 id="order-items" className="text-2xl">What you ordered</h2><Badge tone={order.payment_status === 'paid' ? 'good' : 'plain'}>{order.payment_status === 'paid' ? 'Paid' : 'Not paid yet'}</Badge></div>
            <ul className="mb-4 flex flex-col gap-2">
              {order.items.map((item) => <li key={item.dish_name} className="flex justify-between gap-4"><span dir="auto" className="min-w-0">{item.quantity} × {item.dish_name}</span><Money paisa={item.line_total_paisa} /></li>)}
            </ul>
            <TotalRows subtotal={order.subtotal_paisa} delivery={order.delivery_fee_paisa} total={order.total_paisa} />
          </section>
          <Card title="What happened"><EventList events={order.events} /></Card>
          <Card title="Delivery">
            <p dir="auto" className="font-semibold">{order.customer_name}</p>
            <p>{order.phone}</p>
            <p dir="auto" className="whitespace-pre-line">{order.address}{order.area && `, ${order.area}`}</p>
            {order.instructions && <p dir="auto" className="mt-2 text-muted">{order.instructions}</p>}
            <p className="mt-4"><TextLink to={`/portal/menu?search=${encodeURIComponent(kitchen.name)}`}>More from this kitchen</TextLink></p>
          </Card>
        </div>
      </div>
      <ConfirmDialog open={isCancelling} onClose={() => setIsCancelling(false)} onConfirm={() => cancel.mutate()} loading={cancel.isPending} error={cancel.error?.message} title="Cancel this order?" confirmLabel="Cancel order" cancelLabel="Keep order">
        The kitchen has not started yet, so you can still cancel. You cannot undo this.
      </ConfirmDialog>
    </>
  )
}
