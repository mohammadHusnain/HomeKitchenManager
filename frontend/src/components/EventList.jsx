import { eventNames } from '@shared/delivery.js'
import { momentText } from '../lib/dates.js'

const roles = { system: 'The website', customer: 'Customer', owner: 'Kitchen', rider: 'Rider', admin: 'Support team' }

/** Everything that happened with an order, the oldest first. The staff also see who did it. */
export function EventList({ events }) {
  return (
    <ol className="flex flex-col">
      {events.map((row) => (
        <li key={row.id} className="border-b border-line py-1 last:border-0">
          <span className="flex items-baseline justify-between gap-4"><span>{eventNames[row.event]}</span><span className="shrink-0 text-sm text-muted">{momentText(row.created_at)}</span></span>
          {row.actor_role && (
            <span dir="auto" className="block text-sm text-muted">
              {roles[row.actor_role]}{row.actor_name && `: ${row.actor_name}`}{row.rider_name && row.actor_role !== 'rider' && `, rider: ${row.rider_name}`}
            </span>
          )}
          {row.reason && <span dir="auto" className="block text-sm">{row.reason}</span>}
        </li>
      ))}
    </ol>
  )
}
