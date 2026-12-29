import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { ArrowLeft, Check, CheckCheck, SendHorizontal } from 'lucide-react'
import { Link } from 'react-router'
import { customerStatusNames, statusNames } from '@shared/order-status.js'
import { Avatar } from '../../components/Avatar.jsx'
import { StatusBadge } from '../../components/Badge.jsx'
import { Button } from '../../components/Button.jsx'
import { Field } from '../../components/Field.jsx'
import { Textarea } from '../../components/Inputs.jsx'
import { QueryView } from '../../components/QueryView.jsx'
import { TextLink } from '../../components/TextLink.jsx'
import { cx } from '../../lib/cx.js'
import { momentText } from '../../lib/dates.js'
import { onLive, tellLive } from '../../lib/live.js'
import { markRead, newMessageId, sendMessage, useMessages } from '../../lib/messages.js'
import { hasRider, orderLinks, sideNames } from './sides.js'

const LONGEST = 2000
const TYPING_PAUSE = 3_000

/** One open conversation: its history, who is typing, and the box to write in. */
export function Conversation({ id, base }) {
  const query = useMessages(id)
  // What this person has just sent, until the backend has saved it.
  const [waiting, setWaiting] = useState([])
  const send = async (message) => {
    setWaiting((list) => [...list.filter((row) => row.client_id !== message.client_id), message])
    try {
      await sendMessage({ conversation_id: id, body: message.body, client_id: message.client_id })
      setWaiting((list) => list.filter((row) => row.client_id !== message.client_id))
    } catch (error) {
      const problem = error.code ? error.message : 'No connection.'
      setWaiting((list) => list.map((row) => (row.client_id === message.client_id ? { ...row, problem } : row)))
    }
  }
  return (
    <section aria-label="Conversation" className="flex min-h-0 min-w-0 flex-col">
      <QueryView query={query}>
        {({ pages }) => {
          const { conversation } = pages[0]
          const messages = pages.flatMap((page) => page.messages).toReversed()
          const known = new Set(messages.map((message) => message.client_id))
          return (
            <>
              <Head conversation={conversation} base={base} />
              <History query={query} conversation={conversation} messages={messages} waiting={waiting.filter((row) => !known.has(row.client_id))} onRetry={({ client_id, body }) => send({ client_id, body })} />
              {conversation.can_write
                ? <Writer id={id} onSend={(body) => send({ client_id: newMessageId(), body })} />
                : <p role="status" className="border-t border-line p-3 text-center text-muted">This delivery is over, so nobody can write here any more.</p>}
            </>
          )
        }}
      </QueryView>
    </section>
  )
}

function Head({ conversation, base }) {
  const { contact, order, my_side } = conversation
  const isCustomer = my_side === 'customer'
  return (
    <header className="flex items-center gap-3 border-b border-line px-4 py-3">
      <Link to={base} className="inline-flex size-control shrink-0 items-center justify-center rounded-full text-ink hover:bg-primary-tint lg:hidden"><ArrowLeft aria-hidden="true" className="size-icon" /><span className="sr-only">All conversations</span></Link>
      <Avatar person={contact} />
      <div className="min-w-0 flex-1">
        <h2 dir="auto" className="truncate text-lg font-semibold">{contact.name}</h2>
        {isCustomer && conversation.kind === 'kitchen' && <TextLink to={`/portal/menu/kitchens/${conversation.kitchen_slug}`}>See the menu</TextLink>}
        {order && <p>{hasRider(conversation) && `${sideNames[conversation.other_side]}, `}<TextLink to={orderLinks[my_side](order)}>Order {order.reference}</TextLink></p>}
      </div>
      {order && <span className="max-sm:sr-only"><StatusBadge status={order.status} names={isCustomer ? customerStatusNames : statusNames} /></span>}
    </header>
  )
}

function useTyping(id) {
  const [isTyping, setIsTyping] = useState(false)
  useEffect(() => {
    let timer
    const set = (value) => {
      clearTimeout(timer)
      setIsTyping(value)
      // "typing:stop" can get lost with the connection.
      if (value) timer = setTimeout(() => setIsTyping(false), 2 * TYPING_PAUSE)
    }
    const stop = onLive((event) => {
      if (event.type === 'typing:start' && event.conversation_id === id) set(true)
      if (event.type === 'typing:stop' && event.conversation_id === id) set(false)
      if (event.type === 'message:new' && event.message.conversation_id === id) set(false)
    })
    return () => { stop(); clearTimeout(timer) }
  }, [id])
  return isTyping
}

/** Tells the backend what was seen, but only while the page is really on the screen. */
function useMarkRead(conversation, messages) {
  const newest = messages.findLast((message) => message.side !== conversation.my_side)?.id
  const told = useRef(0)
  useEffect(() => {
    const tell = () => {
      if (!newest || newest <= told.current || document.visibilityState !== 'visible') return
      told.current = newest
      markRead(conversation.id, newest)
    }
    tell()
    document.addEventListener('visibilitychange', tell)
    return () => document.removeEventListener('visibilitychange', tell)
  }, [conversation.id, newest])
}

function History({ query, conversation, messages, waiting, onRetry }) {
  const box = useRef(null)
  const isAtEnd = useRef(true)
  const oldHeight = useRef(0)
  const isTyping = useTyping(conversation.id)
  useMarkRead(conversation, messages)
  const oldest = messages[0]?.id

  // Older messages are added above. The place on the screen must not jump.
  useLayoutEffect(() => {
    const list = box.current
    if (oldHeight.current) list.scrollTop += list.scrollHeight - oldHeight.current
    oldHeight.current = 0
  }, [oldest])
  // A new message moves into view, except while someone reads further up.
  useLayoutEffect(() => { if (isAtEnd.current) box.current.scrollTop = box.current.scrollHeight }, [messages.length, waiting.length, isTyping])

  const showOlder = () => {
    oldHeight.current = box.current.scrollHeight
    query.fetchNextPage()
  }
  const lastMine = messages.findLast((message) => message.side === conversation.my_side)?.id
  return (
    // tabIndex: people who use the keyboard must be able to scroll here.
    <div
      ref={box}
      role="log"
      aria-label={`Messages with ${conversation.contact.name}`}
      tabIndex={0}
      onScroll={({ currentTarget: list }) => { isAtEnd.current = list.scrollHeight - list.scrollTop - list.clientHeight < 80 }}
      className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto bg-page p-4"
    >
      {query.hasNextPage && <Button look="quiet" className="self-center" loading={query.isFetchingNextPage} loadingText="Loading…" onClick={showOlder}>Show older messages</Button>}
      {messages.length + waiting.length === 0 && <p className="m-auto text-center text-muted">Nobody has written yet. Say hello.</p>}
      {messages.map((message) => {
        const isMine = message.side === conversation.my_side
        const isRead = message.id <= conversation.other_read_id
        const hasArrived = isRead || message.id <= conversation.other_got_id
        return (
          <Bubble key={message.client_id} isMine={isMine} body={message.body} note={(
            <>
              {momentText(message.created_at)}
              {isMine && (hasArrived ? <CheckCheck aria-hidden="true" className={cx('size-4', isRead && 'text-leaf')} /> : <Check aria-hidden="true" className="size-4" />)}
              {isMine && <span className={message.id === lastMine ? undefined : 'sr-only'}>{isRead ? 'Read' : hasArrived ? 'Delivered' : 'Sent'}</span>}
            </>
          )} />
        )
      })}
      {waiting.map((message) => (
        <Bubble key={message.client_id} isMine body={message.body} note={message.problem
          ? <span role="alert" className="font-semibold text-danger">Not sent. {message.problem} <button type="button" className="min-h-6 underline" onClick={() => onRetry(message)}>Try again</button></span>
          : 'Sending…'} />
      ))}
      {isTyping && <p className="text-sm text-muted"><span dir="auto">{conversation.contact.name}</span> is writing…</p>}
    </div>
  )
}

function Bubble({ isMine, body, note }) {
  return (
    <div className={cx('flex max-w-4/5 flex-col gap-1', isMine ? 'items-end self-end' : 'items-start self-start')}>
      <p dir="auto" className={cx('rounded-card px-4 py-2 whitespace-pre-wrap', isMine ? 'bg-primary text-surface' : 'bg-surface')}><span className="sr-only">{isMine ? 'You: ' : ''}</span>{body}</p>
      <p className="flex items-center gap-1 text-sm text-muted">{note}</p>
    </div>
  )
}

function Writer({ id, onSend }) {
  const [text, setText] = useState('')
  const typing = useRef({ isOn: false, timer: null })
  const stopTyping = () => {
    clearTimeout(typing.current.timer)
    if (typing.current.isOn) tellLive('typing:stop', { conversation_id: id })
    typing.current.isOn = false
  }
  useEffect(() => () => clearTimeout(typing.current.timer), [])

  const change = (value) => {
    setText(value)
    if (!value.trim()) return stopTyping()
    if (!typing.current.isOn) typing.current.isOn = tellLive('typing:start', { conversation_id: id })
    clearTimeout(typing.current.timer)
    typing.current.timer = setTimeout(stopTyping, TYPING_PAUSE)
    return undefined
  }
  const submit = (event) => {
    event.preventDefault()
    if (!text.trim()) return
    stopTyping()
    onSend(text.trim())
    setText('')
  }
  // Enter sends and Shift+Enter makes a new line. On a touch screen, Enter always makes a new line.
  const onKeyDown = (event) => {
    if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing && window.matchMedia('(pointer: fine)').matches) submit(event)
  }
  return (
    <form onSubmit={submit} className="flex items-end gap-2 border-t border-line p-3">
      <Field label="Your message" hideLabel className="flex-1"><Textarea dir="auto" rows={1} maxLength={LONGEST} placeholder="Write a message" className="grows" value={text} onChange={(event) => change(event.target.value)} onKeyDown={onKeyDown} /></Field>
      <Button type="submit" size="icon" aria-label="Send" title="Send" disabled={!text.trim()}><SendHorizontal aria-hidden="true" className="size-icon" /></Button>
    </form>
  )
}
