import { useState } from 'react'
import { useLocation, useParams } from 'react-router'
import { useQueryClient } from '@tanstack/react-query'
import { Phone } from 'lucide-react'
import { Alert } from '../../components/Alert.jsx'
import { Badge } from '../../components/Badge.jsx'
import { Button } from '../../components/Button.jsx'
import { ConfirmDialog } from '../../components/Dialog.jsx'
import { Money } from '../../components/Money.jsx'
import { OrderSteps } from '../../components/OrderSteps.jsx'
import { QueryView } from '../../components/QueryView.jsx'
import { ShareLink } from '../../components/ShareLink.jsx'
import { TextLink } from '../../components/TextLink.jsx'
import { TotalRows } from '../../components/TotalRows.jsx'
import { api } from '../../lib/api.js'
import { cx } from '../../lib/cx.js'
import { longDate } from '../../lib/dates.js'
import { useAction, useTracking } from '../../lib/queries.js'

export default function TrackOrder() {
  const { code } = useParams()
  const tracking = useTracking(code)
  return (
    // As tall as the screen while it loads, so the footer does not jump.
    <div className={cx('mx-auto max-w-text px-4 pt-6 md:pt-12', tracking.isPending && 'min-h-dvh')}>
      <title>Track your order | Home Kitchen Manager</title>
      {/* The address holds a private code, so search engines must not keep it. */}
      <meta name="robots" content="noindex" />
      <QueryView query={tracking} rows={6} errorHeading="h1">{(order) => <Order order={order} code={code} />}</QueryView>
    </div>
  )
}

function Order({ order, code }) {
  const { kitchen } = order
  const [isCancelling, setIsCancelling] = useState(false)
  // Only known right after ordering, not when someone opens the link.
  const seenTotal = useLocation().state?.seenTotal ?? order.total_paisa
  const client = useQueryClient()
  const cancel = useAction(() => api.post(`/public/orders/${encodeURIComponent(code)}/cancel`), {
    success: 'Your order was cancelled.',
    onDone: ({ order: cancelled }) => {
      client.setQueryData(['tracking', code], cancelled)
      setIsCancelling(false)
    },
  })
  const close = () => {
    setIsCancelling(false)
    // The kitchen may have answered in the meantime.
    if (cancel.isError) client.invalidateQueries({ queryKey: ['tracking', code] })
  }

  return (
    <div data-theme={kitchen.menu_theme} className="flex flex-col gap-8">
      <header className="border-b-4 border-primary pb-4">
        <p dir="auto" className="font-semibold text-primary">{kitchen.name}</p>
        <h1 className="text-3xl">Your order for {longDate(order.delivery_date)}</h1>
      </header>
      {seenTotal !== order.total_paisa && (
        <Alert tone="attention" title="The price changed while you were ordering">
          You saw <Money paisa={seenTotal} />. The total is <Money paisa={order.total_paisa} /> now.{order.can_cancel && ' You can still cancel this order.'}
        </Alert>
      )}
      <section aria-label="Order status" aria-live="polite"><OrderSteps status={order.status} /></section>
      <section aria-labelledby="order-items">
        <div className="mb-3 flex items-center justify-between gap-4">
          <h2 id="order-items" className="text-xl">What you ordered</h2>
          <Badge tone={order.payment_status === 'paid' ? 'good' : 'plain'}>{order.payment_status === 'paid' ? 'Paid' : 'Not paid yet'}</Badge>
        </div>
        <ul className="mb-3 flex flex-col gap-2">
          {order.items.map((item) => (
            <li key={item.dish_name} className="flex justify-between gap-4">
              <span dir="auto" className="min-w-0">{item.quantity} × {item.dish_name}</span>
              <Money paisa={item.line_total_paisa} />
            </li>
          ))}
        </ul>
        <TotalRows subtotal={order.subtotal_paisa} delivery={order.delivery_fee_paisa} total={order.total_paisa} />
      </section>
      <section aria-label="Help with this order" className="flex flex-col gap-4 border-t border-line pt-6">
        <ShareLink path={`/track/${order.tracking_code}`} label="Keep this link" help="It is the only way back to this page. The page updates by itself." />
        <div className="flex flex-wrap items-center gap-2">
          {kitchen.phone && <Button look="quiet" icon={Phone} href={`tel:${kitchen.phone}`}>Call the kitchen</Button>}
          {order.can_cancel && <Button look="quiet" onClick={() => setIsCancelling(true)}>Cancel order</Button>}
        </div>
        <p><TextLink to={`/k/${kitchen.slug}`}>Back to the menu</TextLink></p>
      </section>
      <ConfirmDialog open={isCancelling} onClose={close} onConfirm={() => cancel.mutate()} loading={cancel.isPending} error={cancel.error?.message} title="Cancel this order?" confirmLabel="Cancel order" cancelLabel="Keep order">
        The kitchen has not started yet, so you can still cancel. You cannot undo this.
      </ConfirmDialog>
    </div>
  )
}
