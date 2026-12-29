// What happens around an order: its history, the bells of all sides and the live pages.
import { afterSaving } from '../db/connection.js'
import { findDelivery, insertEvent, listEvents } from '../db/deliveries.js'
import { findKitchen } from '../db/kitchens.js'
import { findOrderById, insertStep, listOrderItems, setStatus } from '../db/orders.js'
import { listUserIds } from '../db/users.js'
import { clock } from '../lib/clock.js'
import { tell } from '../live/connections.js'
import { notify } from './notifications.js'

const because = (reason) => (reason ? ` ${reason}` : '')
const texts = {
  new: (order, kitchen) => `Your order ${order} was sent to ${kitchen}.`,
  accepted: (order, kitchen) => `${kitchen} confirmed your order ${order}.`,
  cooking: (order, kitchen) => `${kitchen} is preparing your order ${order}.`,
  ready: (order) => `Your order ${order} is packed and ready.`,
  on_the_way: (order) => `Your order ${order} is on the way.`,
  delivered: (order) => `Your order ${order} was delivered. Enjoy your meal.`,
  rejected: (order, kitchen, reason) => `${kitchen} could not take your order ${order}.${because(reason)}`,
  cancelled: (order, kitchen, reason) => `${kitchen} cancelled your order ${order}.${because(reason)}`,
  failed: (order, _kitchen, reason) => `Your order ${order} could not be delivered.${because(reason)}`,
  returned: (order) => `Your order ${order} went back to the kitchen. Please call them.`,
}

/** "2 × Chicken biryani, 1 × Raita and 2 more" */
export function dishesOf(order) {
  const names = listOrderItems(order.id).map((item) => `${item.quantity} × ${item.dish_name}`)
  return names.slice(0, 3).join(', ') + (names.length > 3 ? ` and ${names.length - 3} more` : '')
}

/** Writes one line into the history. Without an actor it was the system. A guest has a role and no id. */
export function record(orderId, event, { actor = { role: 'system' }, rider_id = null, reason = '' } = {}) {
  insertEvent({
    order_id: orderId, event, order_status: findOrderById(orderId).status, delivery_status: findDelivery(orderId)?.status ?? null,
    actor_id: actor.id ?? null, actor_role: actor.role, rider_id, reason, created_at: clock.now().toISOString(),
  })
}

const isAbout = { rejected: true, cancelled: true, failed: true }
/** The customer sees what happened and when, and why something went wrong. Names of people stay with the staff. */
export const historyOf = (orderId, { forCustomer = false } = {}) => listEvents(orderId)
  .filter(({ event }) => !forCustomer || !['rider_pending', 'rider_assigned', 'rider_reassigned', 'rider_rejected', 'rider_released', 'rider_unavailable', 'rider_offline'].includes(event))
  .map(({ id, event, reason, created_at, actor_name, actor_role, rider_name }) => (forCustomer
    ? { id, event, reason: isAbout[event] ? reason : '', created_at }
    : { id, event, reason, created_at, actor_name, actor_role, rider_name }))

/** Every open page of this order loads it again: the customer, the kitchen, the rider and the admin. `also` is a rider who has just lost it. */
export function tellAll(orderId, also = []) {
  const order = findOrderById(orderId)
  const { owner_id } = findKitchen(order.kitchen_id)
  const delivery = findDelivery(orderId)
  const event = { order_id: order.id, reference: order.reference, status: order.status, payment_status: order.payment_status }
  afterSaving(() => {
    tell([owner_id, order.customer_id].filter(Boolean), 'order:status', event)
    if (delivery) tell([delivery.rider_id, ...also, ...listUserIds('admin')].filter(Boolean), 'delivery:changed', { reference: order.reference, status: delivery.status })
  })
}

/** Call this inside the transaction that saved the order. */
export function orderPlaced(order) {
  const kitchen = findKitchen(order.kitchen_id)
  insertStep(order.id, 'new', order.created_at)
  record(order.id, 'new', { actor: { id: order.customer_id, role: 'customer' } })
  if (order.customer_id) notify(order.customer_id, texts.new(order.reference, kitchen.name), { order_id: order.id })
  notify(kitchen.owner_id, `${order.customer_name} ordered ${dishesOf(order)}.`, { order_id: order.id })
  afterSaving(() => tell(kitchen.owner_id, 'order:new', { order_id: order.id, reference: order.reference }))
}

/**
 * The only place that changes the status of an order. `event` is the line in the history, when it is not the status itself.
 * The person who did it needs no message about it.
 */
export function moveOrder(order, status, { actor, reason = '', event = status, rider_id } = {}) {
  const kitchen = findKitchen(order.kitchen_id)
  setStatus(order.id, status)
  insertStep(order.id, status, clock.now().toISOString())
  record(order.id, event, { actor, reason, rider_id })
  const isByCustomer = actor?.role === 'customer'
  if (order.customer_id && !isByCustomer) notify(order.customer_id, texts[status](order.reference, actor?.role === 'admin' ? 'The support team' : kitchen.name, reason), { order_id: order.id })
  if (isByCustomer) notify(kitchen.owner_id, `${order.customer_name} cancelled the order ${order.reference}.`, { order_id: order.id })
  tellAll(order.id)
}
