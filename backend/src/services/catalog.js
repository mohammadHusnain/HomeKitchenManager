// The dishes of all kitchens together, for the landing page and the customer portal.
import { categoryNames } from '../../../shared/schemas.js'
import { addDays, closesAt, isClosed } from '../../../shared/dates.js'
import { findKitchen } from '../db/kitchens.js'
import { listMenusOfOpenKitchens, listMostOrdered } from '../db/menu.js'
import { clock, today } from '../lib/clock.js'
import { isMonthFull } from './kitchens.js'

const LONGEST_LIST = 60
const PAGE = 12

/**
 * Every dish that a customer can order in the next seven days, once, with all its open days.
 * The dish itself shows the first day that still has portions. When all its days are sold out, it stays in the list with 0 left.
 * Costs, profits and order numbers are never part of a public answer. Popularity is only a place: 1, 2, 3.
 */
function openDishes() {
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
    if (!dishes.has(item.dish_id)) dishes.set(item.dish_id, {
      dish_id: item.dish_id, dish_name: item.dish_name, category: item.category, description: item.description, photo: item.photo,
      price_paisa: item.price_paisa, popularity: place.get(item.dish_id) ?? null,
      kitchen: { name: kitchen.name, slug: kitchen.slug, area: kitchen.area, delivery_fee_paisa: kitchen.delivery_fee_paisa, is_demo: Boolean(kitchen.is_demo) },
      days: [],
    })
    dishes.get(item.dish_id).days.push({
      menu_item_id: item.id, date: item.menu_date, closes_at: closesAt(item.menu_date, kitchen.closing_time), portions_left: Math.max(0, item.portion_limit - item.portions_ordered),
    })
  }
  return [...dishes.values()].map(withDay)
}

const withDay = (dish) => ({ ...dish, ...(dish.days.find((day) => day.portions_left > 0) ?? dish.days[0]) })

/** For the landing page. */
export const getDishesForSale = () => ({ dishes: openDishes().slice(0, LONGEST_LIST).map(({ days: _days, ...dish }) => dish) })

const last = Number.MAX_SAFE_INTEGER
const orders = {
  soonest: (a, b) => a.date.localeCompare(b.date),
  popular: (a, b) => (a.popularity ?? last) - (b.popularity ?? last),
  // Dishes get their number when they are added, so the highest number is the newest dish.
  newest: (a, b) => b.dish_id - a.dish_id,
  cheapest: (a, b) => a.price_paisa - b.price_paisa,
  dearest: (a, b) => b.price_paisa - a.price_paisa,
}
/** Whatever the order is, sold out dishes come last. */
const sorted = (dishes, order) => dishes.toSorted((a, b) => (a.portions_left === 0) - (b.portions_left === 0) || orders[order](a, b) || a.dish_id - b.dish_id)

/** One page of the portal's menu. With a day, each dish shows that day. */
export function browse({ search, category, date, sort, page }) {
  const words = search.toLowerCase().split(/\s+/).filter(Boolean)
  const found = openDishes()
    .filter((dish) => {
      const text = `${dish.dish_name} ${dish.description} ${dish.kitchen.name} ${dish.kitchen.area}`.toLowerCase()
      return (!category || dish.category === category) && words.every((word) => text.includes(word))
    })
    .flatMap((dish) => {
      if (!date) return [dish]
      const days = dish.days.filter((day) => day.date === date)
      return days.length > 0 ? [{ ...dish, ...days[0] }] : []
    })
  return { dishes: sorted(found, sort).slice((page - 1) * PAGE, page * PAGE), total: found.length, page, pages: Math.max(1, Math.ceil(found.length / PAGE)) }
}

/** The dish lists of the portal's first page. */
export function highlights() {
  const dishes = openDishes()
  return {
    next: sorted(dishes, 'soonest').slice(0, 8),
    popular: sorted(dishes.filter((dish) => dish.popularity), 'popular').slice(0, 4),
    newest: sorted(dishes, 'newest').slice(0, 4),
    categories: categoryNames.map((name) => ({ name, dishes: dishes.filter((dish) => dish.category === name).length })).filter((row) => row.dishes > 0),
  }
}
