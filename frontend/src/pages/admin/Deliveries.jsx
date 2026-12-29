import { useSearchParams } from 'react-router'
import { cities } from '@shared/places.js'
import { DeliveryBadge } from '../../components/Badge.jsx'
import { Button } from '../../components/Button.jsx'
import { Field } from '../../components/Field.jsx'
import { Select } from '../../components/Inputs.jsx'
import { PageTitle } from '../../components/PageTitle.jsx'
import { QueryView } from '../../components/QueryView.jsx'
import { EmptyState } from '../../components/States.jsx'
import { Table } from '../../components/Table.jsx'
import { Tabs } from '../../components/Tabs.jsx'
import { momentText } from '../../lib/dates.js'
import { useAdminDeliveries } from '../../lib/queries.js'

const lists = [
  { value: 'running', label: 'Running', empty: 'No rider has an order right now.' },
  { value: 'waiting', label: 'Waiting', empty: 'Every order that is ready has a rider.' },
  { value: 'problems', label: 'Problems', empty: 'No delivery has failed.' },
  { value: 'finished', label: 'Finished', empty: 'Finished deliveries appear here.' },
]

export default function Deliveries() {
  const [params, setParams] = useSearchParams()
  const list = lists.find((row) => row.value === params.get('state')) ?? lists[0]
  const city = cities.some((row) => row.id === params.get('city')) ? params.get('city') : ''
  const deliveries = useAdminDeliveries({ state: list.value, city })
  const update = (part) => setParams(Object.fromEntries(Object.entries({ state: list.value, city, ...part }).filter(([, value]) => value)), { replace: true })
  return (
    <>
      <PageTitle title="Deliveries">Orders from the moment they are ready. This list changes by itself.</PageTitle>
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <Tabs label="Which deliveries" items={lists} value={list.value} onChange={(state) => update({ state })} panelId="list" />
        <Field label="City" className="min-w-cell"><Select value={city} onChange={(event) => update({ city: event.target.value })}><option value="">All cities</option>{cities.map((row) => <option key={row.id} value={row.id}>{row.name}</option>)}</Select></Field>
      </div>
      <div id="list" role="tabpanel" aria-label={list.label}>
        <QueryView query={deliveries}>
          {(rows) => (rows.length === 0 ? <EmptyState title="Nothing here">{list.empty}</EmptyState> : (
            <div className="rounded-card bg-surface px-4 py-2"><Table
              caption="Deliveries"
              rows={rows}
              rowKey={(row) => row.reference}
              columns={[
                { key: 'reference', label: 'Order', lead: true, render: (row) => <span className="tabular-nums">{row.reference}<span className="block font-normal text-muted">{row.city}</span></span> },
                { key: 'status', label: 'Step', render: (row) => <DeliveryBadge status={row.status} /> },
                { key: 'from', label: 'From', render: (row) => <span className="min-w-0"><span dir="auto" className="block">{row.kitchen.name}</span><span className="text-muted">{row.kitchen.area}</span></span> },
                { key: 'to', label: 'To', render: (row) => row.customer_area },
                { key: 'rider', label: 'Rider', render: (row) => <span dir="auto">{row.rider_name ?? 'Nobody'}</span> },
                { key: 'changed', label: 'Since', render: (row) => <span className="whitespace-nowrap">{momentText(row.changed_at)}</span> },
                { key: 'open', label: 'Details', hideLabel: true, number: true, render: (row) => <Button look="quiet" to={`/admin/deliveries/${row.reference}`} aria-label={`Details of ${row.reference}`}>Details</Button> },
              ]}
            /></div>
          ))}
        </QueryView>
      </div>
    </>
  )
}
