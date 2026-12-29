import { LogOut } from 'lucide-react'
import { RiderBadge } from '../../components/Badge.jsx'
import { Button } from '../../components/Button.jsx'
import { Card } from '../../components/Card.jsx'
import { PageTitle } from '../../components/PageTitle.jsx'
import { PasswordCard } from '../../components/PasswordCard.jsx'
import { QueryView } from '../../components/QueryView.jsx'
import { logOut } from '../../lib/api.js'
import { useRider } from '../../lib/queries.js'

export default function Profile() {
  const query = useRider()
  return (
    <>
      <PageTitle title="Profile" action={<Button look="quiet" icon={LogOut} onClick={logOut}>Log out</Button>} />
      <QueryView query={query} rows={6}>
        {(rider) => (
          <div className="grid items-start gap-4 lg:grid-cols-2">
            <Card title="About you" action={<RiderBadge status={rider.status} />}>
              <dl className="flex flex-col gap-2">
                <Fact name="Name">{rider.name}</Fact>
                <Fact name="Email">{rider.email}</Fact>
                <Fact name="Mobile number">{rider.phone || 'Not saved yet'}</Fact>
                <Fact name="Your city">{rider.city_name}</Fact>
                <Fact name="Deliveries at the same time">{rider.capacity}</Fact>
              </dl>
              <p className="mt-3 text-muted">The admin changes these details and your city. Please ask them when something is wrong.</p>
            </Card>
            <PasswordCard email={rider.email} path="/rider/password" />
          </div>
        )}
      </QueryView>
    </>
  )
}

const Fact = ({ name, children }) => <div className="flex flex-wrap justify-between gap-x-4 border-b border-line pb-2"><dt className="text-muted">{name}</dt><dd dir="auto" className="min-w-0 font-semibold break-words">{children}</dd></div>
