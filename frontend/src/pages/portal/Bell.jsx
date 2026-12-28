import { useState } from 'react'
import { Bell as BellIcon } from 'lucide-react'
import { Link } from 'react-router'
import { Count } from '../../components/AppNav.jsx'
import { Button } from '../../components/Button.jsx'
import { Drawer } from '../../components/Dialog.jsx'
import { QueryView } from '../../components/QueryView.jsx'
import { EmptyState } from '../../components/States.jsx'
import { api } from '../../lib/api.js'
import { cx } from '../../lib/cx.js'
import { momentText } from '../../lib/dates.js'
import { useAction, useNotifications } from '../../lib/queries.js'

const linkOf = (row) => (row.conversation_id ? `/portal/messages/${row.conversation_id}` : `/portal/orders/${row.order_reference}`)

/** Everything that happened to the orders and messages of this customer. */
export function Bell() {
  const [isOpen, setIsOpen] = useState(false)
  const notifications = useNotifications()
  const unread = notifications.data?.pages[0].unread_count ?? 0
  const read = useAction(() => api.post('/customer/notifications/read'), { changes: 'notifications' })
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
            if (rows.length === 0) return <EmptyState title="Nothing new">News about your orders and messages appears here.</EmptyState>
            return (
              <>
                <ul className="flex flex-col gap-2">
                  {rows.map((row) => (
                    <li key={row.id}>
                      <Link to={linkOf(row)} onClick={close} className={cx('block rounded-card px-4 py-3 text-ink no-underline transition-colors hover:bg-primary-tint', !row.is_read && 'bg-turmeric-tint')}>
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
