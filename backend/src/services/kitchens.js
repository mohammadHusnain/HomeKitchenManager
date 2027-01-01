import { plans } from '../../../shared/plans.js'
import { countActiveDishes } from '../db/dishes.js'
import { findKitchen, setPlan, updateKitchen } from '../db/kitchens.js'
import { countOrdersOfAllSince, countOrdersSince } from '../db/orders.js'
import { monthStart } from '../lib/clock.js'

export const kitchenView = (kitchen) => ({
  id: kitchen.id, name: kitchen.name, slug: kitchen.slug, phone: kitchen.phone, area: kitchen.area, place: kitchen.place, address: kitchen.address, delivery_km: kitchen.delivery_km, delivery_fee_paisa: kitchen.delivery_fee_paisa,
  closing_time: kitchen.closing_time, menu_theme: kitchen.menu_theme, plan: kitchen.plan, is_active: Boolean(kitchen.is_active),
})

const ordersThisMonth = (kitchen) => countOrdersSince(kitchen.id, monthStart())

/** True when the Free plan's orders of this month are used up. */
export function isMonthFull(kitchen, orders) {
  const limit = plans[kitchen.plan].order_limit
  return limit !== null && (orders ?? ordersThisMonth(kitchen)) >= limit
}

/** The same for many kitchens, with one question to the database: returns isFull(kitchen). */
export function findFullKitchens() {
  const orders = new Map(countOrdersOfAllSince(monthStart()).map((row) => [row.kitchen_id, row.count]))
  return (kitchen) => isMonthFull(kitchen, orders.get(kitchen.id) ?? 0)
}

export const getSettings = (kitchen) => ({
  kitchen: kitchenView(kitchen),
  usage: {
    active_dishes: countActiveDishes(kitchen.id), dish_limit: plans[kitchen.plan].dish_limit,
    orders_this_month: ordersThisMonth(kitchen), order_limit: plans[kitchen.plan].order_limit,
  },
})

export function changeSettings(kitchen, values) {
  updateKitchen(kitchen.id, values)
  return kitchenView(findKitchen(kitchen.id))
}

/** A demo. No money and no card is involved. */
export function changePlan(kitchen, plan) {
  setPlan(kitchen.id, plan)
  return kitchenView(findKitchen(kitchen.id))
}
