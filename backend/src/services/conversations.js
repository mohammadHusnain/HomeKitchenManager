// Messages between two sides: the customer, the staff (the kitchen's owner, or the admin for support) and the rider of an order.
import { trackedStatuses } from '../../../shared/delivery.js'
import { afterSaving, transaction } from '../db/connection.js'
import { findChatMessage, findConversation, findKitchenConversation, findOrderConversation, findRiderConversation, findSupportConversation, insertChatMessage, insertConversation, listChatMessages, listConversations, listNotGot, setGot, setRead, sideOfRole } from '../db/conversations.js'
import { findDelivery } from '../db/deliveries.js'
import { findKitchenBySlug, findKitchenOfOwner } from '../db/kitchens.js'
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
  if (user.role === 'owner') return conversation.owner_id === user.id ? 'staff' : null
  // After the order was given to somebody else, the old rider has no business here any more.
  if (user.role === 'rider') return conversation.rider_id === user.id && conversation.order_rider_id === user.id ? 'rider' : null
  return conversation.kind === 'support' ? 'staff' : null
}

/** Someone else's conversation gives the same answer as one that does not exist. */
function open(user, id) {
  const conversation = findConversation(id)
  const side = conversation ? sideOf(user, conversation) : null
  if (!side) throw notFound('conversation')
  return { conversation, side }
}

const hasRider = (conversation) => conversation.rider_id !== null
const isMyRider = (conversation) => conversation.rider_id === conversation.order_rider_id
/** The people on each side. A side that this conversation does not have is empty, and so is an old rider's. */
const people = {
  customer: (conversation) => (conversation.customer_id ? [conversation.customer_id] : []),
  staff: (conversation) => (conversation.kind === 'support' ? listUserIds('admin') : conversation.owner_id ? [conversation.owner_id] : []),
  rider: (conversation) => (hasRider(conversation) && isMyRider(conversation) ? [conversation.rider_id] : []),
}
const everyoneIn = (conversation) => Object.values(people).flatMap((of) => of(conversation))
/** The other one of the two sides. */
function otherSide(conversation, side) {
  const sides = { customer_rider: ['customer', 'rider'], kitchen_rider: ['staff', 'rider'] }[conversation.kind] ?? ['customer', 'staff']
  return sides.find((each) => each !== side)
}
/** With a rider only while the delivery is running and still this rider's. */
const canWrite = (conversation) => !hasRider(conversation) || (isMyRider(conversation) && trackedStatuses.includes(conversation.delivery_status))

const messageView = ({ id, conversation_id, side, client_id, body, created_at }) => ({ id, conversation_id, side, client_id, body, created_at })

const supportTeam = 'Support team'
const contactOf = {
  customer: (row) => ({ name: row.customer_name, picture_url: row.customer_picture }),
  staff: (row) => ({ name: row.kitchen_name ?? supportTeam, picture_url: '' }),
  rider: (row) => ({ name: row.rider_name, picture_url: '' }),
}
function view(row, side) {
  const other = otherSide(row, side)
  return {
    id: row.id, kind: row.kind, my_side: side, other_side: other, can_write: canWrite(row),
    contact: contactOf[other](row),
    kitchen_slug: row.kitchen_slug,
    order: row.order_id ? { id: row.order_id, reference: row.order_reference, status: row.order_status, delivery_date: row.delivery_date } : null,
    last_message: row.last_body === null ? null : { id: row.last_message_id, body: row.last_body.slice(0, 120), side: row.last_side, created_at: row.last_at },
    // The other side has read up to here, and its browser has everything up to there.
    other_read_id: row[`${other}_read_id`], other_got_id: Math.max(row[`${other}_got_id`], row[`${other}_read_id`]),
    // Only the list counts them.
    ...(row.unread === undefined ? {} : { unread: row.unread }),
  }
}

export function list(user, before = NEWEST) {
  const rows = listConversations(user, before, CONVERSATIONS + 1)
  const page = rows.slice(0, CONVERSATIONS)
  const side = sideOfRole(user.role)
  return { conversations: page.map((row) => view(row, side)), next_before: rows.length > CONVERSATIONS ? page.at(-1).last_message_id : null }
}

/** Finds the conversation with support, with a kitchen or about one order, or makes it. */
export const start = (user, { kind, kitchen_slug, order_reference }) => transaction(() => {
  if (['support', 'kitchen'].includes(kind) && user.role !== 'customer') throw new AppError(403, 'NOT_ALLOWED', 'Your account cannot open this page.')
  if (kind === 'support') {
    const known = findSupportConversation(user.id)
    return view(known ?? findConversation(insertConversation({ kind, customer_id: user.id })), 'customer')
  }
  if (kind === 'kitchen') {
    const kitchen = findKitchenBySlug(kitchen_slug)
    if (!kitchen?.is_active) throw notFound('kitchen')
    const known = findKitchenConversation(user.id, kitchen.id)
    return view(known ?? findConversation(insertConversation({ kind, customer_id: user.id, kitchen_id: kitchen.id })), 'customer')
  }
  if (kind !== 'order') return startWithRider(user, kind, order_reference)
  const order = findOrderByReference(order_reference)
  const isMine = order && (user.role === 'customer' ? order.customer_id === user.id : user.role === 'owner' && order.kitchen_id === findKitchenOfOwner(user.id).id)
  if (!isMine) throw notFound('order')
  if (!order.customer_id) throw conflict('NO_ACCOUNT', 'This customer ordered without an account. Please call them.')
  const known = findOrderConversation(order.id)
  return view(known ?? findConversation(insertConversation({ kind, customer_id: order.customer_id, kitchen_id: order.kitchen_id, order_id: order.id })), user.role === 'customer' ? 'customer' : 'staff')
})

/** The customer, the kitchen or the rider of an order opens the conversation. It always belongs to the rider who has the order now. */
function startWithRider(user, kind, reference) {
  const order = findOrderByReference(reference)
  const delivery = order && findDelivery(order.id)
  const isMine = delivery && {
    customer: kind === 'customer_rider' && order.customer_id === user.id,
    owner: kind === 'kitchen_rider' && delivery.owner_id === user.id,
    rider: delivery.rider_id === user.id,
  }[user.role]
  if (!isMine) throw notFound('order')
  if (kind === 'customer_rider' && !order.customer_id) throw conflict('NO_ACCOUNT', 'This customer ordered without an account. Please call them.')
  const known = delivery.rider_id && findRiderConversation(kind, order.id, delivery.rider_id)
  if (!known && !trackedStatuses.includes(delivery.status)) throw conflict('NO_RIDER', 'No rider has accepted this order yet.')
  return view(known ?? findConversation(insertConversation({ kind, order_id: order.id, rider_id: delivery.rider_id, ...(kind === 'customer_rider' ? { customer_id: order.customer_id } : { kitchen_id: order.kitchen_id }) })), sideOfRole(user.role))
}

/** The newest messages first. `before` is the id of the oldest message that the page already has. */
export function messages(user, id, before = NEWEST) {
  const { conversation, side } = open(user, id)
  const rows = listChatMessages(conversation.id, before, MESSAGES + 1)
  const page = rows.slice(0, MESSAGES)
  if (page.length > 0) arrived(user, conversation.id, page[0].id)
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
  if (!canWrite(conversation)) throw conflict('CHAT_CLOSED', 'This delivery is over, so nobody can write here any more.')
  if (!allowMessage(user.id)) throw new AppError(429, 'TOO_MANY_ATTEMPTS', 'Too many attempts. Please wait and try again.')
  const message = messageView(insertChatMessage({ conversation_id: conversation.id, sender_id: user.id, side, client_id, body, created_at: clock.now().toISOString() }))
  afterSaving(() => tell(everyoneIn(conversation), 'message:new', { message }))
  const from = side === 'staff' && !conversation.kitchen_name ? 'The support team' : contactOf[side](conversation).name
  const about = conversation.order_id ? ` about order ${conversation.order_reference}` : ''
  for (const receiver of people[otherSide(conversation, side)](conversation)) notify(receiver, `${from} wrote to you${about}.`, { conversation_id: conversation.id })
  return message
})

export const markRead = (user, id, messageId) => transaction(() => {
  const { conversation, side } = open(user, id)
  setRead(conversation.id, side, messageId)
  markConversationRead(user.id, conversation.id)
  const now = findConversation(conversation.id)
  afterSaving(() => tell(everyoneIn(conversation), 'message:read', { conversation_id: conversation.id, side, message_id: now[`${side}_read_id`] }))
})

/** A browser of this side has the message. The sender then sees "Delivered". */
export const arrived = (user, id, messageId) => transaction(() => {
  const { conversation, side } = open(user, id)
  if (messageId <= conversation[`${side}_got_id`]) return
  setGot(conversation.id, side, messageId)
  const now = findConversation(conversation.id)
  afterSaving(() => tell(people[otherSide(conversation, side)](conversation), 'message:delivered', { conversation_id: conversation.id, message_id: now[`${side}_got_id`] }))
})

/** Somebody opens the website: the list and its numbers bring everything that was written in the meantime. */
export const arrivedAll = (user) => transaction(() => { for (const row of listNotGot(user)) arrived(user, row.id, row.last_message_id) })

/** Never saved. Only the other side hears it. */
export function tellTyping(user, id, isTyping) {
  const { conversation, side } = open(user, id)
  tell(people[otherSide(conversation, side)](conversation), isTyping ? 'typing:start' : 'typing:stop', { conversation_id: conversation.id })
}
