import { plans } from '@shared/plans.js'
import { Badge } from './Badge.jsx'
import { Money } from './Money.jsx'
import { Table } from './Table.jsx'

const limit = (count) => (count === null ? 'No limit' : `Up to ${count}`)
const rows = [
  { id: 'price', label: 'Price for a month', show: (plan) => <Money paisa={plan.price_paisa} /> },
  { id: 'dishes', label: 'Active dishes', show: (plan) => limit(plan.dish_limit) },
  { id: 'orders', label: 'Orders in a calendar month', show: (plan) => limit(plan.order_limit) },
  { id: 'report', label: 'Weekly profit report', show: (plan) => (plan.has_csv ? 'On screen and as a CSV file' : 'On screen') },
  { id: 'rest', label: 'Menu link, ordering and tracking', show: () => 'Included' },
]

/** The PRD's limits side by side. */
export function PlanTable() {
  return (
    <Table
      caption="Free and Pro compared"
      rows={rows}
      columns={[
        { key: 'label', label: 'What you get', lead: true },
        { key: 'free', label: 'Free', render: (row) => row.show(plans.free) },
        { key: 'pro', label: <span className="inline-flex items-center gap-2">Pro <Badge tone="attention">Demo</Badge></span>, phoneLabel: 'Pro (demo)', render: (row) => row.show(plans.pro) },
      ]}
    />
  )
}
