// Messages between a customer and the staff: the kitchen's owner for an order, the admin for support.
import { afterSaving, transaction } from '../db/connection.js'
import { countUnread, findChatMessage, findConversation, findOrderConversation, findSupportConversation, insertChatMessage, insertConversation, listChatMessages, listConversations, setRead } from '../db/conversations.js'
import { findKitchenOfOwner } from '../db/kitchens.js'
import { markConversationRead } from '../db/notifications.js'
import { findOrderByReference } from '../db/orders.js'
import { listUserIds } from '../db/users.js'
import { clock } from '../lib/clock.js'
import { AppError, conflict, notFound } from '../lib/errors.js'
import { createLimiter } from '../lib/limiter.js'
import { tell } from '../live/connections.js'
import { notify } from './notifications.js'

const CONVERSATIONS = 30
const MESSAGES = 30
const NEWEST = Number.MAX_SAFE_INTEGER
const allowMessage = createLimiter(20, 10_000)

/** Which side of a conversation this person is on. null means that it is none of their business. */
function sideOf(user, conversation) {
  if (user.role === 'customer') return conversation.customer_id === user.id ? 'customer' : null
  if (user.role === 'owner') return conversation.kind === 'order' && conversation.owner_id === user.id ? 'staff' : null
  return conversation.kind === 'support' ? 'staff' : null
}

/** Someone else's conversation gives the same answer as one that does not exist. */
function open(user, id) {
  const conversation = findConversation(id)
  const side = conversation ? sideOf(user, conversation) : null
  if (!side) throw notFound('conversation')
  return { conversation, side }
}

const staffOf = (conversation) => (conversation.kind === 'order' ? [conversation.owner_id] : listUserIds('admin'))
const everyoneIn = (conversation) => [conversation.customer_id, ...staffOf(conversation)]

const messageView = ({ id, conversation_id, side, client_id, body, created_at }) => ({ id, conversation_id, side, client_id, body, created_at })

const supportTeam = 'Support team'
function view(row, side) {
  const isCustomer = side === 'customer'
  return {
    id: row.id, kind: row.kind, my_side: side,
    contact: isCustomer ? { name: row.kitchen_name ?? supportTeam, picture_url: '' } : { name: row.customer_name, picture_url: row.customer_picture },
    order: row.kind === 'order' ? { id: row.order_id, reference: row.order_reference, status: row.order_status, delivery_date: row.delivery_date } : null,
    last_message: row.last_body === null ? null : { id: row.last_message_id, body: row.last_body.slice(0, 120), side: row.last_side, created_at: row.last_at },
    // The other side has read up to here.
    other_read_id: isCustomer ? row.staff_read_id : row.customer_read_id,
    // Only the list counts them.
    ...(row.unread === undefined ? {} : { unread: row.unread }),
  }
}

export function list(user, before = NEWEST) {
  const rows = listConversations(user, before, CONVERSATIONS + 1)
  const page = rows.slice(0, CONVERSATIONS)
  const side = user.role === 'customer' ? 'customer' : 'staff'
  return { conversations: page.map((row) => view(row, side)), unread_count: countUnread(user), next_before: rows.length > CONVERSATIONS ? page.at(-1).last_message_id : null }
}

/** Finds the conversation about support or about one order, or makes it. */
export const start = (user, { kind, order_reference }) => transaction(() => {
  if (kind === 'support') {
    if (user.role !== 'customer') throw new AppError(403, 'NOT_ALLOWED', 'Your account cannot open this page.')
    const known = findSupportConversation(user.id)
    return view(known ?? findConversation(insertConversation({ kind, customer_id: user.id })), 'customer')
  }
  const order = findOrderByReference(order_reference)
  const isMine = order && (user.role === 'customer' ? order.customer_id === user.id : user.role === 'owner' && order.kitchen_id === findKitchenOfOwner(user.id).id)
  if (!isMine) throw notFound('order')
  if (!order.customer_id) throw conflict('NO_ACCOUNT', 'This customer ordered without an account. Please call them.')
  const known = findOrderConversation(order.id)
  return view(known ?? findConversation(insertConversation({ kind, customer_id: order.customer_id, kitchen_id: order.kitchen_id, order_id: order.id })), user.role === 'customer' ? 'customer' : 'staff')
})

/** The newest messages first. `before` is the id of the oldest message that the page already has. */
export function messages(user, id, before = NEWEST) {
  const { conversation, side } = open(user, id)
  const rows = listChatMessages(conversation.id, before, MESSAGES + 1)
  const page = rows.slice(0, MESSAGES)
  return { conversation: view(conversation, side), messages: page.map(messageView), next_before: rows.length > MESSAGES ? page.at(-1).id : null }
}

/** Saved first, then told. The same client_id twice gives the same message back and saves nothing new. */
export const send = (user, id, { body, client_id }) => transaction(() => {
  const { conversation, side } = open(user, id)
  const known = findChatMessage(user.id, client_id)
  if (known) {
    if (known.conversation_id !== conversation.id) throw conflict('ID_USED', 'This message id was already used.')
    return messageView(known)
  }
  if (!allowMessage(user.id)) throw new AppError(429, 'TOO_MANY_ATTEMPTS', 'Too many attempts. Please wait and try again.')
  const message = messageView(insertChatMessage({ conversation_id: conversation.id, sender_id: user.id, side, client_id, body, created_at: clock.now().toISOString() }))
  afterSaving(() => tell(everyoneIn(conversation), 'message:new', { message }))
  if (side === 'staff') {
    const text = conversation.kind === 'order' ? `${conversation.kitchen_name} wrote to you about order ${conversation.order_reference}.` : 'The support team wrote to you.'
    notify(conversation.customer_id, text, { conversation_id: conversation.id })
  }
  return message
})

export const markRead = (user, id, messageId) => transaction(() => {
  const { conversation, side } = open(user, id)
  setRead(conversation.id, side, messageId)
  if (side === 'customer') markConversationRead(user.id, conversation.id)
  const now = findConversation(conversation.id)
  afterSaving(() => tell(everyoneIn(conversation), 'message:read', { conversation_id: conversation.id, side, message_id: side === 'customer' ? now.customer_read_id : now.staff_read_id }))
})

/** Never saved. Only the other side hears it. */
export function tellTyping(user, id, isTyping) {
  const { conversation, side } = open(user, id)
  tell(side === 'customer' ? staffOf(conversation) : conversation.customer_id, isTyping ? 'typing:start' : 'typing:stop', { conversation_id: conversation.id })
}
