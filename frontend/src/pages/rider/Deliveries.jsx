import { riderStates } from '@shared/delivery.js'
import { Alert } from '../../components/Alert.jsx'
import { RiderBadge } from '../../components/Badge.jsx'
import { Card } from '../../components/Card.jsx'
import { PageTitle } from '../../components/PageTitle.jsx'
import { QueryView } from '../../components/QueryView.jsx'
import { EmptyState } from '../../components/States.jsx'
import { api } from '../../lib/api.js'
import { cx } from '../../lib/cx.js'
import { useAction, useRider, useRiderDeliveries } from '../../lib/queries.js'
import { DeliveryRows } from './DeliveryRows.jsx'

/** What to answer first, then what is on the road, then what waits in the city. */
export default function Deliveries() {
  const rider = useRider()
  const active = useRiderDeliveries('active')
  const requests = useRiderDeliveries('requests')
  return (
    <>
      <PageTitle title="Deliveries">{rider.data && `You are the rider of ${rider.data.city_name}.`}</PageTitle>
      <QueryView query={rider} rows={2}>{(data) => <Availability rider={data} />}</QueryView>
      <QueryView query={active}>
        {(rows) => {
          const asked = rows.filter((row) => row.status === 'assigned')
          const running = rows.filter((row) => row.status !== 'assigned')
          return (
            <>
              {asked.length > 0 && <Part title="Can you take this?" text="Answer within 10 minutes. After that the order waits for somebody else."><DeliveryRows deliveries={asked} /></Part>}
              <Part title="Your deliveries now">
                {running.length > 0 ? <DeliveryRows deliveries={running} /> : <div className="rounded-card bg-surface"><EmptyState title="Nothing to deliver right now">When a kitchen in your city has food ready, you see it here at once.</EmptyState></div>}
              </Part>
            </>
          )
        }}
      </QueryView>
      <QueryView query={requests} rows={2}>
        {(rows) => rows.length > 0 && <Part title={`Waiting in ${rider.data?.city_name ?? 'your city'}`} text="Nobody has these orders. You can take one."><DeliveryRows deliveries={rows} /></Part>}
      </QueryView>
    </>
  )
}

function Part({ title, text, children }) {
  return (
    <section className="mb-6">
      <h2 className="text-xl">{title}</h2>
      {text && <p className="text-muted">{text}</p>}
      <div className="mt-2">{children}</div>
    </section>
  )
}

function Availability({ rider }) {
  const change = useAction((state) => api.put('/rider/state', { state }), { changes: 'rider', success: ({ rider: now }) => `You are ${riderStates[now.state].toLowerCase()} now.` })
  if (!rider.is_active) return <div className="mb-6"><Alert tone="attention" title="Your account is switched off">You get no deliveries. Please ask the admin.</Alert></div>
  return (
    <Card className="mb-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="flex flex-wrap items-center gap-2 font-semibold">Can you work now? <RiderBadge status={rider.status} /></p>
          <p className="text-sm text-muted">You have {rider.active_deliveries} of {rider.capacity} deliveries that you can carry at the same time.</p>
        </div>
        <div role="group" aria-label="Can you work now?" className="flex gap-1 rounded-control bg-page p-1">
          {['available', 'busy', 'offline'].map((state) => (
            <button
              key={state} type="button" aria-pressed={rider.state === state} disabled={change.isPending} onClick={() => rider.state !== state && change.mutate(state)}
              className={cx('min-h-control rounded-control px-3 font-semibold transition-colors', rider.state === state ? 'bg-primary text-surface' : 'text-ink hover:bg-primary-tint')}
            >
              {riderStates[state]}
            </button>
          ))}
        </div>
      </div>
    </Card>
  )
}
