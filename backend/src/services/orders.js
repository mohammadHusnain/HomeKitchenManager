// What the owner does with orders.
import { ownerNext, statusNames } from '../../../shared/order-status.js'
import { placeName } from '../../../shared/places.js'
import { transaction } from '../db/connection.js'
import { findOrder, listOrderItems, listOrders, listPortionsToCook, listSteps, setPayment } from '../db/orders.js'
import { today } from '../lib/clock.js'
import { conflict, invalid, notFound } from '../lib/errors.js'
import { returnToKitchen, startDelivery, stopForKitchen, trackingOf } from './deliveries.js'
import { historyOf, moveOrder, tellAll } from './order-events.js'

/** Another kitchen's order gives the same answer as one that does not exist. */
function find(kitchen, id) {
  const order = findOrder(kitchen.id, id)
  if (!order) throw notFound('order')
  return order
}

export function get(kitchen, id) {
  const order = find(kitchen, id)
  const delivery = trackingOf(order.id)
  return {
    id: order.id, reference: order.reference, tracking_code: order.tracking_code, has_account: order.customer_id !== null, instructions: order.instructions, customer_name: order.customer_name, phone: order.phone, area: placeName(order.place), address: order.address,
    delivery_date: order.delivery_date, status: order.status, payment_status: order.payment_status, created_at: order.created_at,
    items: listOrderItems(order.id).map(({ id: itemId, dish_name, quantity, saved_price_paisa, saved_cost_paisa }) => ({
      id: itemId, dish_name, quantity, saved_price_paisa, saved_cost_paisa, line_total_paisa: quantity * saved_price_paisa, profit_paisa: quantity * (saved_price_paisa - saved_cost_paisa),
    })),
    subtotal_paisa: order.total_paisa - order.delivery_fee_paisa, delivery_fee_paisa: order.delivery_fee_paisa, total_paisa: order.total_paisa,
    next_statuses: ownerNext(order.status, delivery?.status ?? null), history: listSteps(order.id), events: historyOf(order.id), delivery,
  }
}

/** Without a date: today and later. */
export function list(kitchen, { date, status }) {
  const from = date ?? today()
  const toCook = Map.groupBy(listPortionsToCook(kitchen.id, from, date), (row) => row.date)
  return {
    days: [...toCook].map(([day, rows]) => ({
      date: day, portions_to_cook: rows.reduce((sum, row) => sum + row.portions, 0), dishes: rows.map(({ dish_name, portions }) => ({ dish_name, portions })),
    })),
    orders: listOrders(kitchen.id, { from, to: date, status }).map((order) => ({
      id: order.id, reference: order.reference, customer_name: order.customer_name, phone: order.phone, area: placeName(order.place), delivery_date: order.delivery_date, status: order.status, payment_status: order.payment_status,
      portions: order.portions, total_paisa: order.total_paisa, created_at: order.created_at, next_statuses: ownerNext(order.status, order.delivery_status), delivery_status: order.delivery_status, rider_name: order.rider_name,
    })),
  }
}

const inWords = { cooking: 'moved to cooking', ready: 'marked as ready', on_the_way: 'sent out' }

/** The owner moves an order. What only a rider can do now is refused, and the message says so. */
export const changeStatus = (kitchen, id, status, reason = '') => transaction(() => {
  const order = find(kitchen, id)
  const delivery = trackingOf(order.id)?.status ?? null
  const allowed = ownerNext(order.status, delivery)
  if (!allowed.includes(status)) {
    const next = allowed.length > 0 ? `It can only be ${allowed.map((step) => inWords[step] ?? step).join(' or ')}.` : ['on_the_way', 'failed'].includes(order.status) ? 'The rider has it now.' : 'It cannot change any more.'
    throw conflict('STATUS_NOT_ALLOWED', `This order is ${statusNames[order.status]}. ${next}`)
  }
  const actor = { id: kitchen.owner_id, role: 'owner' }
  // The food is cooked by then, so the customer should hear why.
  if (status === 'cancelled' && order.status !== 'accepted' && !reason) throw invalid({ reason: 'Say why, so that the customer understands it.' })
  if (status === 'returned') {
    returnToKitchen(order.id, actor)
    return get(kitchen, order.id)
  }
  if (status === 'cancelled') stopForKitchen(order.id, 'cancelled', { actor, reason })
  if (order.status === 'ready' && status !== 'cancelled') stopForKitchen(order.id, 'self_delivery', { actor })
  moveOrder(order, status, { actor, reason })
  if (status === 'ready') startDelivery(order.id)
  return get(kitchen, order.id)
})

export const changePayment = (kitchen, id, payment) => transaction(() => {
  const order = find(kitchen, id)
  setPayment(order.id, payment)
  tellAll(order.id)
  return get(kitchen, id)
})
