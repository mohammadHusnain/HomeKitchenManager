// The dishes of all kitchens together, for the landing page and the customer portal.
import { categoryNames } from '../../../shared/schemas.js'
import { distanceKm, servesPlace } from '../../../shared/places.js'
import { addDays, closesAt, isClosed } from '../../../shared/dates.js'
import { findKitchen, findKitchenBySlug, listOpenKitchens } from '../db/kitchens.js'
import { listMenusOfOpenKitchens, listMostOrdered } from '../db/menu.js'
import { clock, today } from '../lib/clock.js'
import { notFound } from '../lib/errors.js'
import { isMonthFull } from './kitchens.js'

const LONGEST_LIST = 60
const PAGE = 12

/** What customers see of a kitchen. */
const kitchenView = ({ name, slug, area, place, delivery_km, delivery_fee_paisa, is_demo }) => ({ name, slug, area, place, delivery_km, delivery_fee_paisa, is_demo: Boolean(is_demo) })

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
      kitchen: kitchenView(kitchen),
      days: [],
    })
    dishes.get(item.dish_id).days.push({
      menu_item_id: item.id, date: item.menu_date, closes_at: closesAt(item.menu_date, kitchen.closing_time), portions_left: Math.max(0, item.portion_limit - item.portions_ordered),
    })
  }
  return [...dishes.values()].map(withDay)
}

const dishesFor = (place) => openDishes().filter((dish) => servesPlace(dish.kitchen, place))

const withDay = (dish) => ({ ...dish, ...(dish.days.find((day) => day.portions_left > 0) ?? dish.days[0]) })

/** For the landing page: the dishes for one place, and where all kitchens are, for the map. */
export const getDishesForSale = (place) => ({
  dishes: dishesFor(place).slice(0, LONGEST_LIST).map(({ days: _days, ...dish }) => dish),
  kitchens: listOpenKitchens().filter((kitchen) => kitchen.place).map(({ name, slug, place: at, delivery_km }) => ({ name, slug, place: at, delivery_km })),
})

const last = Number.MAX_SAFE_INTEGER
const orders = {
  soonest: (a, b) => a.date.localeCompare(b.date),
  popular: (a, b) => (a.popularity ?? last) - (b.popularity ?? last),
  // Dishes get their number when they are added, so the highest number is the newest dish.
  newest: (a, b) => b.dish_id - a.dish_id,
  cheapest: (a, b) => a.price_paisa - b.price_paisa,
  dearest: (a, b) => b.price_paisa - a.price_paisa,
}
/** Whatever the order is, sold out dishes come last. Between equal dishes, the kitchen nearest to the chosen area comes first. */
const sorted = (dishes, order, place) => {
  const distance = ({ kitchen }) => distanceKm(kitchen.place, place) ?? 0
  return dishes.toSorted((a, b) => (a.portions_left === 0) - (b.portions_left === 0) || orders[order](a, b) || distance(a) - distance(b) || a.dish_id - b.dish_id)
}

/** Every typed word must be somewhere in the text. */
const finder = (search) => {
  const words = search.toLowerCase().split(/\s+/).filter(Boolean)
  return (...texts) => words.every((word) => texts.join(' ').toLowerCase().includes(word))
}
const pageOf = (rows, page) => ({ rows: rows.slice((page - 1) * PAGE, page * PAGE), count: { total: rows.length, page, pages: Math.max(1, Math.ceil(rows.length / PAGE)) } })

/** One page of the portal's menu, of all kitchens or of one. With a day, each dish shows that day. */
export function browse({ search, category, date, kitchen: slug, place, sort, page }) {
  const kitchen = slug === undefined ? null : findKitchenBySlug(slug)
  if (kitchen !== null && !kitchen?.is_active) throw notFound('kitchen')
  const fits = finder(search)
  const found = dishesFor(place)
    .filter((dish) => (!kitchen || dish.kitchen.slug === kitchen.slug) && (!category || dish.category === category) && fits(dish.dish_name, dish.description, dish.kitchen.name, dish.kitchen.area))
    .flatMap((dish) => {
      if (!date) return [dish]
      const days = dish.days.filter((day) => day.date === date)
      return days.length > 0 ? [{ ...dish, ...days[0] }] : []
    })
  const { rows, count } = pageOf(sorted(found, sort, place), page)
  return { kitchen: kitchen && kitchenView(kitchen), dishes: rows, ...count }
}

/** Every kitchen that is switched on: those with dishes to order first, then the nearest. The distance is only known when an area is chosen. */
export function listKitchens({ search, place, page }) {
  const fits = finder(search)
  const dishes = Map.groupBy(openDishes(), (dish) => dish.kitchen.slug)
  const kitchens = listOpenKitchens().filter((kitchen) => servesPlace(kitchen, place) && fits(kitchen.name, kitchen.area)).map((kitchen) => {
    const own = dishes.get(kitchen.slug) ?? []
    const distance = distanceKm(kitchen.place, place)
    return { ...kitchenView(kitchen), distance_km: distance === null ? null : Math.round(distance), dish_count: own.length, dishes: own.slice(0, 3).map(({ dish_name, category, photo }) => ({ dish_name, category, photo })) }
  })
  const { rows, count } = pageOf(kitchens.toSorted((a, b) => (b.dish_count > 0) - (a.dish_count > 0) || a.distance_km - b.distance_km), page)
  return { kitchens: rows, ...count }
}

/** The dish lists of the portal's first page. */
export function highlights(place) {
  const dishes = dishesFor(place)
  return {
    next: sorted(dishes, 'soonest', place).slice(0, 8),
    popular: sorted(dishes.filter((dish) => dish.popularity), 'popular', place).slice(0, 4),
    newest: sorted(dishes, 'newest', place).slice(0, 4),
    categories: categoryNames.map((name) => ({ name, dishes: dishes.filter((dish) => dish.category === name).length })).filter((row) => row.dishes > 0),
  }
}
