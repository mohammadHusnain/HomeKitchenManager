import { useSearchParams } from 'react-router'
import { PageTitle } from '../../components/PageTitle.jsx'
import { QueryView } from '../../components/QueryView.jsx'
import { EmptyState } from '../../components/States.jsx'
import { Tabs } from '../../components/Tabs.jsx'
import { useRiderDeliveries } from '../../lib/queries.js'
import { DeliveryRows } from './DeliveryRows.jsx'

const lists = [{ value: 'completed', label: 'Completed' }, { value: 'cancelled', label: 'Cancelled and returned' }]

export default function History() {
  const [params, setParams] = useSearchParams()
  const state = params.get('list') === 'cancelled' ? 'cancelled' : 'completed'
  const query = useRiderDeliveries(state)
  return (
    <>
      <PageTitle title="History" />
      <Tabs label="Which deliveries" items={lists} value={state} onChange={(list) => setParams({ list }, { replace: true })} panelId="list" className="mb-3" />
      <div id="list" role="tabpanel" aria-label={lists.find((list) => list.value === state).label}>
        <QueryView query={query}>
          {(rows) => (rows.length > 0 ? <DeliveryRows deliveries={rows} /> : <EmptyState title="Nothing here yet">{state === 'completed' ? 'Every order that you deliver stays in this list.' : 'Orders that were cancelled or went back to the kitchen appear here.'}</EmptyState>)}
        </QueryView>
      </div>
    </>
  )
}
