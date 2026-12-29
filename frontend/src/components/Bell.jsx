import { useState } from 'react'
import { Bell as BellIcon } from 'lucide-react'
import { Link } from 'react-router'
import { api } from '../lib/api.js'
import { cx } from '../lib/cx.js'
import { momentText } from '../lib/dates.js'
import { useAction, useCounts, useMe, useNotifications } from '../lib/queries.js'
import { Count } from './AppNav.jsx'
import { Button } from './Button.jsx'
import { Drawer } from './Dialog.jsx'
import { QueryView } from './QueryView.jsx'
import { EmptyState } from './States.jsx'

const orderLinks = {
  customer: (row) => `/portal/orders/${row.order_reference}`,
  owner: (row) => `/app/orders?order=${row.order_id}`,
  rider: (row) => `/rider/deliveries/${row.order_reference}`,
  admin: (row) => `/admin/deliveries/${row.order_reference}`,
}
const messageLinks = { customer: '/portal/messages', owner: '/app/messages', rider: '/rider/messages', admin: '/admin/support' }
const linkOf = (row, role) => (row.conversation_id ? `${messageLinks[role]}/${row.conversation_id}` : orderLinks[role](row))

/** New orders and messages for a kitchen, news about them for a customer, deliveries for a rider, and questions and problems for the support team. */
export function Bell() {
  const [isOpen, setIsOpen] = useState(false)
  const { role } = useMe().data.user
  const notifications = useNotifications(isOpen)
  const unread = useCounts().notifications
  const read = useAction(() => api.post('/notifications/read'), { changes: 'notifications' })
  // Closing marks everything as read, so the new ones stay marked while the list is open.
  const close = () => {
    setIsOpen(false)
    if (unread > 0) read.mutate()
  }
  return (
    <>
      <button type="button" aria-haspopup="dialog" onClick={() => setIsOpen(true)} className="relative inline-flex size-control items-center justify-center rounded-full transition-colors hover:bg-primary-tint hover:text-primary">
        <BellIcon aria-hidden="true" className="size-icon" />
        <span className="sr-only">Notifications</span>
        <Count className="absolute -top-1 -right-1">{unread}</Count>
      </button>
      <Drawer open={isOpen} onClose={close} title="Notifications">
        <QueryView query={notifications}>
          {({ pages }) => {
            const rows = pages.flatMap((page) => page.notifications)
            if (rows.length === 0) return <EmptyState title="Nothing new">News about orders, deliveries and messages appears here.</EmptyState>
            return (
              <>
                <ul className="flex flex-col gap-2">
                  {rows.map((row) => (
                    <li key={row.id}>
                      <Link to={linkOf(row, role)} onClick={close} className={cx('block rounded-card px-4 py-3 text-ink no-underline transition-colors hover:bg-primary-tint', !row.is_read && 'bg-latte-tint')}>
                        <span dir="auto" className={cx('block', !row.is_read && 'font-semibold')}>{row.text}</span>
                        <span className="text-sm text-muted">{momentText(row.created_at)}{!row.is_read && <span className="sr-only">, new</span>}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
                {notifications.hasNextPage && <Button look="quiet" className="mt-4 w-full" loading={notifications.isFetchingNextPage} loadingText="Loading…" onClick={() => notifications.fetchNextPage()}>Show older ones</Button>}
              </>
            )
          }}
        </QueryView>
      </Drawer>
    </>
  )
}
