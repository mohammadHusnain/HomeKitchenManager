import { Card } from '../../components/Card.jsx'
import { PageTitle } from '../../components/PageTitle.jsx'
import { QueryView } from '../../components/QueryView.jsx'
import { StatNumber } from '../../components/StatNumber.jsx'
import { EmptyState } from '../../components/States.jsx'
import { TextLink } from '../../components/TextLink.jsx'
import { momentText } from '../../lib/dates.js'
import { useAdminMessages, useAdminOverview } from '../../lib/queries.js'

export default function Overview() {
  const overview = useAdminOverview()
  const messages = useAdminMessages()
  return (
    <>
      <PageTitle title="Overview" />
      <QueryView query={overview} rows={2}>
        {({ kitchens, plans, orders }) => (
          <div className="mb-6 grid gap-4 sm:grid-cols-3 md:gap-6">
            <div className="rounded-dialog bg-aubergine p-6 text-surface"><StatNumber tone="inherit" label="Kitchens" note={`${kitchens.active} on, ${kitchens.switched_off} switched off`} large>{kitchens.total}</StatNumber></div>
            <div className="rounded-dialog bg-turmeric p-6"><StatNumber tone="inherit" label="On the Pro plan" note={`${plans.free} on Free`} large>{plans.pro}</StatNumber></div>
            <div className="rounded-dialog bg-coriander p-6 text-surface"><StatNumber tone="inherit" label="Orders this month" note={`${orders.total} in total`} large>{orders.this_month}</StatNumber></div>
          </div>
        )}
      </QueryView>
      <Card title="Messages" className="md:p-8">
        <QueryView query={messages}>
          {(list) => (list.length === 0 ? <EmptyState title="No messages yet">Messages from the contact page appear here.</EmptyState> : (
            <ul>
              {list.map((item) => (
                <li key={item.id} className="border-b border-line py-6 first:pt-0 last:border-0 last:pb-0">
                  <p className="flex flex-wrap justify-between gap-x-4"><span dir="auto" className="text-lg font-semibold">{item.name}</span><span className="text-muted">{momentText(item.created_at)}</span></p>
                  <p dir="auto" className="my-1 max-w-text whitespace-pre-line">{item.message}</p>
                  <TextLink href={`mailto:${item.email}`}>{item.email}</TextLink>
                </li>
              ))}
            </ul>
          ))}
        </QueryView>
      </Card>
    </>
  )
}
