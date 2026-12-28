// What happens around an order: its history, the bells of both sides and the live pages.
import { afterSaving } from '../db/connection.js'
import { findKitchen } from '../db/kitchens.js'
import { insertStep, listOrderItems, setStatus } from '../db/orders.js'
import { clock } from '../lib/clock.js'
import { tell } from '../live/connections.js'
import { notify } from './notifications.js'

const texts = {
  new: (order, kitchen) => `Your order ${order} was sent to ${kitchen}.`,
  accepted: (order, kitchen) => `${kitchen} confirmed your order ${order}.`,
  cooking: (order, kitchen) => `${kitchen} is preparing your order ${order}.`,
  ready: (order) => `Your order ${order} is packed and ready.`,
  on_the_way: (order) => `Your order ${order} is on the way.`,
  delivered: (order) => `Your order ${order} was delivered. Enjoy your meal.`,
  rejected: (order, kitchen) => `${kitchen} could not take your order ${order}.`,
  cancelled: (order, kitchen) => `${kitchen} cancelled your order ${order}.`,
}

/** "2 × Chicken biryani, 1 × Raita and 2 more" */
function dishesOf(order) {
  const names = listOrderItems(order.id).map((item) => `${item.quantity} × ${item.dish_name}`)
  return names.slice(0, 3).join(', ') + (names.length > 3 ? ` and ${names.length - 3} more` : '')
}

const tellBoth = (order, kitchen, status, payment_status) => afterSaving(() => tell([kitchen.owner_id, order.customer_id].filter(Boolean), 'order:status', { order_id: order.id, reference: order.reference, status, payment_status }))

/** Call this inside the transaction that saved the order. */
export function orderPlaced(order) {
  const kitchen = findKitchen(order.kitchen_id)
  insertStep(order.id, 'new', order.created_at)
  if (order.customer_id) notify(order.customer_id, texts.new(order.reference, kitchen.name), { order_id: order.id })
  notify(kitchen.owner_id, `${order.customer_name} ordered ${dishesOf(order)}.`, { order_id: order.id })
  afterSaving(() => tell(kitchen.owner_id, 'order:new', { order_id: order.id, reference: order.reference }))
}

/** The only place that changes a status. `byCustomer` is true when the customer did it, who then needs no message about it. */
export function moveOrder(order, status, { byCustomer = false } = {}) {
  const kitchen = findKitchen(order.kitchen_id)
  setStatus(order.id, status)
  insertStep(order.id, status, clock.now().toISOString())
  if (order.customer_id && !byCustomer) notify(order.customer_id, texts[status](order.reference, kitchen.name), { order_id: order.id })
  if (byCustomer) notify(kitchen.owner_id, `${order.customer_name} cancelled the order ${order.reference}.`, { order_id: order.id })
  tellBoth(order, kitchen, status, order.payment_status)
}

export const paymentChanged = (order, payment) => tellBoth(order, findKitchen(order.kitchen_id), order.status, payment)
