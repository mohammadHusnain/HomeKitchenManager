// What the owner does with orders.
import { nextStatuses, statusNames } from '../../../shared/order-status.js'
import { transaction } from '../db/connection.js'
import { findOrder, listOrderItems, listOrders, listPortionsToCook, setPayment, setStatus } from '../db/orders.js'
import { today } from '../lib/clock.js'
import { conflict, notFound } from '../lib/errors.js'

/** Another kitchen's order gives the same answer as one that does not exist. */
function find(kitchen, id) {
  const order = findOrder(kitchen.id, id)
  if (!order) throw notFound('order')
  return order
}

export function get(kitchen, id) {
  const order = find(kitchen, id)
  return {
    id: order.id, tracking_code: order.tracking_code, customer_name: order.customer_name, phone: order.phone, address: order.address,
    delivery_date: order.delivery_date, status: order.status, payment_status: order.payment_status, created_at: order.created_at,
    items: listOrderItems(order.id).map(({ id: itemId, dish_name, quantity, saved_price_paisa, saved_cost_paisa }) => ({
      id: itemId, dish_name, quantity, saved_price_paisa, saved_cost_paisa, line_total_paisa: quantity * saved_price_paisa, profit_paisa: quantity * (saved_price_paisa - saved_cost_paisa),
    })),
    subtotal_paisa: order.total_paisa - order.delivery_fee_paisa, delivery_fee_paisa: order.delivery_fee_paisa, total_paisa: order.total_paisa,
    next_statuses: nextStatuses[order.status],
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
      id: order.id, customer_name: order.customer_name, phone: order.phone, delivery_date: order.delivery_date, status: order.status, payment_status: order.payment_status,
      portions: order.portions, total_paisa: order.total_paisa, created_at: order.created_at, next_statuses: nextStatuses[order.status],
    })),
  }
}

export const changeStatus = (kitchen, id, status) => transaction(() => {
  const order = find(kitchen, id)
  const allowed = nextStatuses[order.status]
  if (!allowed.includes(status)) {
    const next = allowed.length > 0 ? `It can only be ${allowed.map((step) => step === 'cooking' ? 'moved to cooking' : step === 'ready' ? 'marked as ready' : step).join(' or ')}.` : 'It cannot change any more.'
    throw conflict('STATUS_NOT_ALLOWED', `This order is ${statusNames[order.status]}. ${next}`)
  }
  setStatus(order.id, status)
  return get(kitchen, order.id)
})

export const changePayment = (kitchen, id, payment) => transaction(() => {
  setPayment(find(kitchen, id).id, payment)
  return get(kitchen, id)
})
