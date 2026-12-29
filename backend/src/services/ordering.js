// What customers can do: see a menu, place an order, follow it and cancel it.
import { randomBytes } from 'node:crypto'
import { addDays, closesAt, isClosed, sevenDays } from '../../../shared/dates.js'
import { deliversTo, placeName } from '../../../shared/places.js'
import { transaction } from '../db/connection.js'
import { findDelivery } from '../db/deliveries.js'
import { findDish } from '../db/dishes.js'
import { findKitchen, findKitchenBySlug } from '../db/kitchens.js'
import { findMenuItem, listMenu } from '../db/menu.js'
import { findOrderByCode, findOrderByReference, insertOrder, insertOrderItem, listOrderItems } from '../db/orders.js'
import { clock, today } from '../lib/clock.js'
import { AppError, conflict } from '../lib/errors.js'
import { costOf } from './dishes.js'
import { isMonthFull } from './kitchens.js'
import { moveOrder, orderPlaced } from './order-events.js'

/** A switched-off kitchen gives the same answer as an unknown address. */
function openKitchen(slug) {
  const kitchen = findKitchenBySlug(slug)
  if (!kitchen?.is_active) throw new AppError(404, 'KITCHEN_NOT_FOUND', 'This menu is not available. Please check the link with the kitchen.')
  return kitchen
}

/** Seven days from today. Costs and profits are never part of a public answer. */
export function getMenu(slug) {
  const kitchen = openKitchen(slug)
  const isFull = isMonthFull(kitchen)
  const items = Map.groupBy(listMenu(kitchen.id, today(), addDays(today(), 6)).filter((item) => !item.is_hidden), (item) => item.menu_date)
  return {
    kitchen: {
      name: kitchen.name, slug: kitchen.slug, area: kitchen.area, place: kitchen.place, delivery_km: kitchen.delivery_km, phone: kitchen.phone,
      delivery_fee_paisa: kitchen.delivery_fee_paisa, menu_theme: kitchen.menu_theme, is_demo: Boolean(kitchen.is_demo),
    },
    ordering: { is_open: !isFull, reason: isFull ? 'MONTH_LIMIT_REACHED' : null },
    days: sevenDays(today()).map((date) => ({
      date, closes_at: closesAt(date, kitchen.closing_time), is_closed: isClosed(date, kitchen.closing_time, clock.now()),
      items: (items.get(date) ?? []).map((item) => ({
        menu_item_id: item.id, dish_name: item.dish_name, category: item.category, description: item.description, photo: item.photo,
        price_paisa: item.price_paisa, portions_left: item.portion_limit - item.portions_ordered,
      })),
    })),
  }
}

/** Checks one chosen dish and looks up its real price and cost. */
function takePortions(kitchen, date, { menu_item_id, quantity }, index) {
  const item = findMenuItem(kitchen.id, menu_item_id)
  if (!item || item.menu_date !== date || item.is_hidden) throw conflict('ITEM_NOT_AVAILABLE', "A dish in your order is no longer on this day's menu.")
  const left = item.portion_limit - item.portions_ordered
  if (quantity > left) {
    const message = left === 0 ? 'This dish is sold out.' : `Only ${left} ${left === 1 ? 'portion' : 'portions'} left.`
    throw conflict('SOLD_OUT', message, { [`items.${index}.quantity`]: message })
  }
  const dish = findDish(kitchen.id, item.dish_id)
  return { menu_item_id: item.id, dish_name: dish.name, quantity, saved_price_paisa: dish.price_paisa, saved_cost_paisa: costOf(dish) }
}

/** Short enough to say on the phone. It is not a secret: only the customer and the kitchen can open it. */
function newReference() {
  let reference
  do reference = `HK-${randomBytes(4).toString('hex').toUpperCase()}`; while (findOrderByReference(reference))
  return reference
}

/**
 * Checking and saving are one transaction, so two people cannot buy the last portion.
 * The price and the cost are saved with the order. Later changes never touch it.
 * Guests and the checkout of the customer portal both end here. Returns the saved order.
 */
export const createOrder = (kitchen, values, customerId = null) => transaction(() => {
  if (isMonthFull(kitchen)) throw conflict('MONTH_LIMIT_REACHED', 'This kitchen is not taking more orders this month.')
  if (isClosed(values.delivery_date, kitchen.closing_time, clock.now())) throw conflict('DAY_CLOSED', 'Orders for this day are closed. Please pick another day.')
  if (!deliversTo(kitchen, values.place)) {
    const message = `${kitchen.name} does not deliver to ${placeName(values.place)}.`
    throw conflict('TOO_FAR', message, { place: message })
  }
  const items = values.items.map((row, index) => takePortions(kitchen, values.delivery_date, row, index))
  const subtotal = items.reduce((sum, item) => sum + item.quantity * item.saved_price_paisa, 0)
  const tracking_code = randomBytes(12).toString('hex')
  const id = insertOrder({
    kitchen_id: kitchen.id, tracking_code, reference: newReference(), customer_id: customerId, instructions: values.instructions ?? '', customer_name: values.customer_name, phone: values.phone, place: values.place, address: values.address, delivery_date: values.delivery_date,
    delivery_fee_paisa: kitchen.delivery_fee_paisa, total_paisa: subtotal + kitchen.delivery_fee_paisa, created_at: clock.now().toISOString(),
  })
  for (const item of items) insertOrderItem(id, item)
  const order = findOrderByCode(tracking_code)
  orderPlaced(order)
  return order
})

export const placeOrder = (slug, values, customerId) => view(createOrder(openKitchen(slug), values, customerId))

function findByCode(code) {
  const order = findOrderByCode(code)
  if (!order) throw new AppError(404, 'ORDER_NOT_FOUND', 'We could not find an order with this code. Please check the link.')
  return order
}

/** Anyone with the link can see this, so it leaves out the customer's name, phone and address. */
export function view(order) {
  const kitchen = findKitchen(order.kitchen_id)
  return {
    tracking_code: order.tracking_code, reference: order.reference, status: order.status, payment_status: order.payment_status, delivery_date: order.delivery_date, created_at: order.created_at,
    items: listOrderItems(order.id).map((item) => ({ dish_name: item.dish_name, quantity: item.quantity, price_paisa: item.saved_price_paisa, line_total_paisa: item.quantity * item.saved_price_paisa })),
    subtotal_paisa: order.total_paisa - order.delivery_fee_paisa, delivery_fee_paisa: order.delivery_fee_paisa, total_paisa: order.total_paisa,
    can_cancel: order.status === 'new',
    kitchen: { name: kitchen.name, slug: kitchen.slug, phone: kitchen.phone, menu_theme: kitchen.menu_theme },
    // Only the step. Who the rider is and where, only the customer's own account shows.
    delivery_status: findDelivery(order.id)?.status ?? null,
  }
}

export const track = (code) => view(findByCode(code))

/** Both kinds of customers may cancel until the kitchen has answered. */
export function cancelOrder(order, user) {
  if (order.status !== 'new') throw conflict('CANNOT_CANCEL', 'The kitchen has already answered this order. Please call them to change it.')
  moveOrder(order, 'cancelled', { actor: { id: user?.id, role: 'customer' } })
}
export const cancel = (code) => transaction(() => {
  cancelOrder(findByCode(code))
  return track(code)
})
