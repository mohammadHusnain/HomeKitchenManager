import { useLocation, useSearchParams } from 'react-router'
import { Alert } from '../../components/Alert.jsx'
import { Button } from '../../components/Button.jsx'
import { PageTitle } from '../../components/PageTitle.jsx'
import { QueryView } from '../../components/QueryView.jsx'
import { EmptyState } from '../../components/States.jsx'
import { Tabs } from '../../components/Tabs.jsx'
import { useMyOrders } from '../../lib/queries.js'
import { OpenOrder, OrderList } from './OrderCards.jsx'

const tabs = [{ value: 'open', label: 'Open' }, { value: 'finished', label: 'Finished' }]

export default function Orders() {
  const [params, setParams] = useSearchParams()
  const placed = useLocation().state?.placed
  const state = params.get('state') === 'finished' ? 'finished' : 'open'
  const orders = useMyOrders(state)
  return (
    <>
      <PageTitle title="Your orders" action={<Button look="quiet" to="/portal/orders/cart">Open the cart</Button>}>Every order changes here by itself when the kitchen moves on.</PageTitle>
      {placed && <div className="mb-6"><Alert tone="good" title="Your orders are placed">The kitchens know about {placed.join(' and ')}. You pay when the food arrives.</Alert></div>}
      <Tabs label="Orders" panelId="orders" items={tabs} value={state} onChange={(value) => setParams(value === 'open' ? {} : { state: value }, { replace: true })} className="mb-4" />
      <div id="orders" role="tabpanel" aria-label={tabs.find((tab) => tab.value === state).label}>
        <QueryView query={orders}>
          {({ pages }) => {
            const rows = pages.flatMap((page) => page.orders)
            if (rows.length === 0) {
              return state === 'open'
                ? <EmptyState plate="biryani" title="No open orders" action={<Button to="/portal/menu">Open the menu</Button>}>After you order, you can follow the kitchen here.</EmptyState>
                : <EmptyState title="Nothing finished yet">Delivered and cancelled orders are kept here.</EmptyState>
            }
            return (
              <>
                {state === 'open' ? <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{rows.map((order) => <OpenOrder key={order.reference} order={order} />)}</ul> : <OrderList orders={rows} />}
                {orders.hasNextPage && <Button look="quiet" className="mt-6" loading={orders.isFetchingNextPage} loadingText="Loading…" onClick={() => orders.fetchNextPage()}>Show older orders</Button>}
              </>
            )
          }}
        </QueryView>
      </div>
    </>
  )
}
