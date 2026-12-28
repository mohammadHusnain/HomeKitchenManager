import { MessageCircle } from 'lucide-react'
import { NavLink, useParams } from 'react-router'
import { Count } from '../../components/AppNav.jsx'
import { Avatar } from '../../components/Avatar.jsx'
import { Badge } from '../../components/Badge.jsx'
import { Button } from '../../components/Button.jsx'
import { PageTitle } from '../../components/PageTitle.jsx'
import { QueryView } from '../../components/QueryView.jsx'
import { EmptyState } from '../../components/States.jsx'
import { cx } from '../../lib/cx.js'
import { momentText } from '../../lib/dates.js'
import { useLiveStatus } from '../../lib/live.js'
import { useConversations } from '../../lib/messages.js'
import { useMe } from '../../lib/queries.js'
import { Conversation } from './Conversation.jsx'
import { SupportButton } from './StartButton.jsx'

const texts = {
  customer: { base: '/portal/messages', title: 'Messages', text: 'Ask a cook what is available and what it costs, or write to our support team.', empty: 'Choose a kitchen to ask its cook, or write to our support team.' },
  owner: { base: '/app/messages', title: 'Messages', text: 'Questions from customers about your dishes and their orders.', empty: 'When a customer writes to you, you see it here at once.' },
  admin: { base: '/admin/support', title: 'Support', text: 'Questions from customers to the support team.', empty: 'When a customer asks for help, you see it here at once.' },
}

/** The same page for customers, owners and the admin. The backend decides which conversations each of them gets. */
export default function Messages() {
  const { role } = useMe().data.user
  const { id } = useParams()
  const openId = /^[1-9]\d{0,14}$/.test(id ?? '') ? Number(id) : null
  const conversations = useConversations()
  const { base, title, text, empty } = texts[role]
  return (
    <>
      {/* On a phone, an open conversation gets the whole screen. */}
      {openId && <h1 className="sr-only lg:hidden">{title}</h1>}
      <div className={openId ? 'max-lg:hidden' : undefined}><PageTitle title={title} action={role === 'customer' && <><Button to="/portal/menu/kitchens">Choose a kitchen</Button><SupportButton /></>}>{text}</PageTitle></div>
      <div className="chat-size grid overflow-hidden rounded-card bg-surface lg:grid-cols-chat">
        <section aria-label="Conversations" className={cx('min-h-0 flex-col overflow-y-auto border-line lg:flex lg:border-r', openId ? 'hidden' : 'flex')}>
          <Connection />
          <QueryView query={conversations}>
            {({ pages }) => {
              const rows = pages.flatMap((page) => page.conversations)
              if (rows.length === 0) return <EmptyState title="No messages yet">{empty}</EmptyState>
              return (
                <>
                  <ul>{rows.map((row) => <Row key={row.id} row={row} to={`${base}/${row.id}`} />)}</ul>
                  {conversations.hasNextPage && <Button look="quiet" className="m-4" loading={conversations.isFetchingNextPage} loadingText="Loading…" onClick={() => conversations.fetchNextPage()}>Show older ones</Button>}
                </>
              )
            }}
          </QueryView>
        </section>
        {openId ? <Conversation key={openId} id={openId} base={base} /> : (
          <div className="hidden flex-col items-center justify-center gap-3 p-8 text-center text-muted lg:flex">
            <MessageCircle aria-hidden="true" className="size-12" />
            <p>Choose a conversation on the left.</p>
          </div>
        )}
      </div>
    </>
  )
}

const connections = {
  open: ['bg-coriander', 'Live. New messages appear at once.'],
  connecting: ['bg-turmeric', 'Connecting…'],
  lost: ['bg-danger', 'Not live. New messages appear every 15 seconds.'],
}
function Connection() {
  const [color, text] = connections[useLiveStatus()]
  return <p role="status" className="flex items-center gap-2 border-b border-line px-4 py-3 text-sm text-muted"><span aria-hidden="true" className={cx('size-2 shrink-0 rounded-full', color)} />{text}</p>
}

function Row({ row, to }) {
  const { contact, order, last_message: last } = row
  return (
    <li className="border-b border-line last:border-0">
      <NavLink to={to} className={({ isActive }) => cx('flex items-start gap-3 px-4 py-3 text-ink no-underline transition-colors', isActive ? 'bg-primary-tint' : 'hover:bg-page')}>
        <Avatar person={contact} />
        <span className="min-w-0 flex-1">
          <span className="flex items-baseline justify-between gap-2">
            <span dir="auto" className="truncate font-semibold">{contact.name}</span>
            {last && <span className="shrink-0 text-sm text-muted">{momentText(last.created_at)}</span>}
          </span>
          {order && <Badge>Order {order.reference}</Badge>}
          <span className="flex items-center justify-between gap-2">
            <span dir="auto" className={cx('truncate', row.unread > 0 ? 'font-semibold' : 'text-muted')}>{last ? `${last.side === row.my_side ? 'You: ' : ''}${last.body}` : 'No messages yet'}</span>
            <Count>{row.unread}</Count>
          </span>
        </span>
      </NavLink>
    </li>
  )
}
