// The dishes of all kitchens together, for the landing page.
import { addDays, closesAt, isClosed } from '../../../shared/dates.js'
import { findKitchen } from '../db/kitchens.js'
import { listMenusOfOpenKitchens, listMostOrdered } from '../db/menu.js'
import { clock, today } from '../lib/clock.js'
import { isMonthFull } from './kitchens.js'

const LONGEST_LIST = 60

/**
 * Every dish that a customer can order in the next seven days, once, with its first open day.
 * A dish that is sold out on all its days stays in the list with 0 portions left.
 * Costs, profits and order numbers are never part of a public answer. Popularity is only a place: 1, 2, 3.
 */
export function getDishesForSale() {
  const now = clock.now()
  const kitchens = new Map()
  const kitchenOf = (id) => {
    if (!kitchens.has(id)) {
      const kitchen = findKitchen(id)
      kitchens.set(id, { ...kitchen, isFull: isMonthFull(kitchen) })
    }
    return kitchens.get(id)
  }
  const place = new Map(listMostOrdered(addDays(today(), -28)).map((row, index) => [row.dish_id, index + 1]))

  const dishes = new Map()
  for (const item of listMenusOfOpenKitchens(today(), addDays(today(), 6))) {
    const kitchen = kitchenOf(item.kitchen_id)
    if (kitchen.isFull || isClosed(item.menu_date, kitchen.closing_time, now)) continue
    const left = Math.max(0, item.portion_limit - item.portions_ordered)
    const known = dishes.get(item.dish_id)
    if (known && (known.portions_left > 0 || left === 0)) continue
    dishes.set(item.dish_id, {
      dish_id: item.dish_id, menu_item_id: item.id, dish_name: item.dish_name, category: item.category, description: item.description, photo: item.photo,
      price_paisa: item.price_paisa, portions_left: left, date: item.menu_date, closes_at: closesAt(item.menu_date, kitchen.closing_time), popularity: place.get(item.dish_id) ?? null,
      kitchen: { name: kitchen.name, slug: kitchen.slug, area: kitchen.area, delivery_fee_paisa: kitchen.delivery_fee_paisa, is_demo: Boolean(kitchen.is_demo) },
    })
  }
  return { dishes: [...dishes.values()].slice(0, LONGEST_LIST) }
}
