// Checkout, and the orders of one customer.
import { placeName } from '../../../shared/places.js'
import { clearCart } from '../db/cart.js'
import { transaction } from '../db/connection.js'
import { findKitchen } from '../db/kitchens.js'
import { findOrderOfCustomer, listOpenOrdersOfCustomer, listOrderItems, listOrdersOfCustomer, listSteps } from '../db/orders.js'
import { conflict, notFound } from '../lib/errors.js'
import { getCart } from './cart.js'
import { highlights } from './catalog.js'
import { trackingOf } from './deliveries.js'
import { historyOf } from './order-events.js'
import { cancelOrder, createOrder, view } from './ordering.js'
import { rememberContact } from './profile.js'

const PAGE = 10

/** One line in a list. */
const summary = (order) => ({
  id: order.id, reference: order.reference, status: order.status, payment_status: order.payment_status, delivery_date: order.delivery_date, created_at: order.created_at, total_paisa: order.total_paisa,
  items: listOrderItems(order.id).map(({ dish_name, quantity }) => ({ dish_name, quantity })), kitchen: { name: findKitchen(order.kitchen_id).name },
})

/** Someone else's order gives the same answer as one that does not exist. */
function find(user, reference) {
  const order = findOrderOfCustomer(user.id, reference)
  if (!order) throw notFound('order')
  return order
}

export function get(user, reference) {
  const order = find(user, reference)
  return { ...view(order), customer_name: order.customer_name, phone: order.phone, area: placeName(order.place), address: order.address, instructions: order.instructions, history: listSteps(order.id), events: historyOf(order.id, { forCustomer: true }), delivery: trackingOf(order.id) }
}

export function list(user, { state, before = Number.MAX_SAFE_INTEGER }) {
  const rows = listOrdersOfCustomer(user.id, { state, before, limit: PAGE + 1 })
  const page = rows.slice(0, PAGE)
  return { orders: page.map(summary), next_before: rows.length > PAGE ? page.at(-1).id : null }
}

/**
 * Turns the cart into one order for each kitchen and day. All of them are saved, or none.
 * The backend looks up every price itself. The total that the customer saw is only compared with it.
 */
export const checkOut = (user, { seen_total_paisa, save_address, ...contact }) => transaction(() => {
  const cart = getCart(user)
  if (cart.groups.length === 0) throw conflict('CART_EMPTY', 'Your cart is empty.')
  if (!cart.can_order) throw conflict('CART_CHANGED', 'Something in your cart cannot be ordered any more. Please check your cart.')
  if (cart.total_paisa !== seen_total_paisa) throw conflict('CART_CHANGED', 'A price in your cart has changed. Please check the new total.')
  const orders = cart.groups.map((group) => createOrder(findKitchen(group.kitchen.id), { ...contact, delivery_date: group.date, items: group.items }, user.id))
  clearCart(user.id)
  if (save_address) rememberContact(user, contact)
  return orders.map(summary)
})

export const cancel = (user, reference) => transaction(() => {
  cancelOrder(find(user, reference), user)
  return get(user, reference)
})

/** The first page of the portal. */
export const home = (user, place) => ({
  open_orders: listOpenOrdersOfCustomer(user.id).map(summary),
  last_orders: listOrdersOfCustomer(user.id, { state: 'finished', limit: 3 }).map(summary),
  ...highlights(place),
})
