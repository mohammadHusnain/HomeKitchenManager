// The cart of a customer. It may hold dishes of several kitchens and days.
import { addDays, closesAt, isClosed } from '../../../shared/dates.js'
import { clearCart, countCartItems, deleteCartItem, findCartItem, listCart, saveCartItem } from '../db/cart.js'
import { transaction } from '../db/connection.js'
import { findKitchen } from '../db/kitchens.js'
import { findAnyMenuItem } from '../db/menu.js'
import { clock, today } from '../lib/clock.js'
import { conflict, notFound } from '../lib/errors.js'
import { isMonthFull } from './kitchens.js'

const MOST_DISHES = 30
const MOST_PORTIONS = 100

const leftOf = (item) => Math.max(0, item.portion_limit - item.portions_ordered)

/** Why this dish cannot be ordered in this quantity right now, or null. */
function problemOf(item, kitchen, quantity) {
  if (!kitchen.is_active || item.is_hidden || item.menu_date > addDays(today(), 6)) return 'This dish is not available any more.'
  if (isMonthFull(kitchen)) return 'This kitchen is not taking more orders this month.'
  if (isClosed(item.menu_date, kitchen.closing_time, clock.now())) return 'Orders for this day are closed.'
  const left = leftOf(item)
  if (left === 0) return 'This dish is sold out.'
  return quantity > left ? `Only ${left} ${left === 1 ? 'portion' : 'portions'} left.` : null
}

/**
 * Prices, delivery fees and free portions are looked up every time, so the cart always shows today's truth.
 * One group is one kitchen and one day. It becomes one order.
 */
export function getCart(user) {
  const groups = [...Map.groupBy(listCart(user.id), (item) => `${item.kitchen_id} ${item.menu_date}`).values()].map((rows) => {
    const kitchen = findKitchen(rows[0].kitchen_id)
    const items = rows.map((item) => ({
      menu_item_id: item.id, dish_name: item.dish_name, category: item.category, photo: item.photo, price_paisa: item.price_paisa, quantity: item.quantity,
      line_total_paisa: item.quantity * item.price_paisa, portions_left: leftOf(item), problem: problemOf(item, kitchen, item.quantity),
    }))
    const subtotal_paisa = items.reduce((sum, item) => sum + item.line_total_paisa, 0)
    return {
      kitchen: { id: kitchen.id, name: kitchen.name, slug: kitchen.slug, area: kitchen.area, place: kitchen.place, delivery_km: kitchen.delivery_km }, date: rows[0].menu_date, closes_at: closesAt(rows[0].menu_date, kitchen.closing_time),
      items, subtotal_paisa, delivery_fee_paisa: kitchen.delivery_fee_paisa, total_paisa: subtotal_paisa + kitchen.delivery_fee_paisa,
    }
  })
  return {
    groups,
    portions: groups.flatMap((group) => group.items).reduce((sum, item) => sum + item.quantity, 0),
    total_paisa: groups.reduce((sum, group) => sum + group.total_paisa, 0),
    can_order: groups.length > 0 && groups.every((group) => group.items.every((item) => !item.problem)),
  }
}

function save(user, menuItemId, quantity) {
  const item = findAnyMenuItem(menuItemId)
  if (!item) throw notFound('dish')
  const problem = quantity > MOST_PORTIONS ? `Order ${MOST_PORTIONS} portions or fewer.` : problemOf(item, findKitchen(item.kitchen_id), quantity)
  if (problem) throw conflict('CANNOT_ADD', problem, { quantity: problem })
  saveCartItem(user.id, menuItemId, quantity)
  return getCart(user)
}

/** Adds to what is already in the cart. */
export const add = (user, { menu_item_id, quantity }) => transaction(() => {
  const known = findCartItem(user.id, menu_item_id)
  if (!known && countCartItems(user.id) >= MOST_DISHES) throw conflict('CART_FULL', `A cart holds ${MOST_DISHES} dishes. Please order these first.`)
  return save(user, menu_item_id, (known?.quantity ?? 0) + quantity)
})

export const setQuantity = (user, menuItemId, quantity) => transaction(() => {
  if (!findCartItem(user.id, menuItemId)) throw notFound('dish')
  return save(user, menuItemId, quantity)
})

/** Removing something twice is not a mistake. */
export function remove(user, menuItemId) {
  deleteCartItem(user.id, menuItemId)
  return getCart(user)
}

export function clear(user) {
  clearCart(user.id)
  return getCart(user)
}
