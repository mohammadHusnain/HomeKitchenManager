import { Bike, History, LogOut, MessagesSquare, UserRound } from 'lucide-react'
import { RequireRole } from '../components/RequireRole.jsx'
import { TopBar } from '../components/TopBar.jsx'
import { logOut } from '../lib/api.js'
import { useCounts, useMe, useRider } from '../lib/queries.js'
import { useSharing } from '../lib/share-place.js'
import { PlaceNotice } from '../pages/rider/PlaceNotice.jsx'
import { AppLayout } from './AppLayout.jsx'

const deliveries = { to: '/rider', end: true, label: 'Deliveries', icon: Bike }
const history = { to: '/rider/history', label: 'History', icon: History }
const profile = { to: '/rider/profile', label: 'Profile', icon: UserRound }
const leave = { label: 'Log out', icon: LogOut, onClick: logOut }

export default function RiderLayout() {
  return <RequireRole role="rider"><RiderFrame /></RequireRole>
}

function RiderFrame() {
  const { user } = useMe().data
  const rider = useRider().data
  const messages = { to: '/rider/messages', label: 'Messages', icon: MessagesSquare, count: useCounts().messages }
  const pages = [deliveries, history, messages, profile]
  // Here, around every page, so the place is also shared while the rider reads a message.
  useSharing(Boolean(rider?.shares_location))
  return (
    <AppLayout
      links={pages}
      extra={[leave]}
      bottom={pages}
      toolbar={<TopBar home="/rider" />}
      account={<div><p dir="auto" className="font-semibold">{user.name}</p>{rider && <p className="text-sm">{rider.city_name}</p>}</div>}
      notice={<PlaceNotice />}
    />
  )
}
