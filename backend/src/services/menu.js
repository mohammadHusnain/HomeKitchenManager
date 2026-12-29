import { addDays, closesAt, isClosed, mondayOf, sevenDays } from '../../../shared/dates.js'
import { transaction } from '../db/connection.js'
import { findDish } from '../db/dishes.js'
import { listDemoKitchens } from '../db/kitchens.js'
import { deleteMenuItem, findLastMenuDate, findMenuItem, hasOrders, insertMenuItem, isOnMenu, listMenu, setPortionLimit } from '../db/menu.js'
import { clock, today } from '../lib/clock.js'
import { conflict, notFound } from '../lib/errors.js'

const view = (item) => ({
  id: item.id, dish_id: item.dish_id, dish_name: item.dish_name, category: item.category, photo: item.photo, price_paisa: item.price_paisa, is_hidden: Boolean(item.is_hidden),
  portion_limit: item.portion_limit, portions_ordered: item.portions_ordered, portions_left: item.portion_limit - item.portions_ordered,
})

function find(kitchen, id) {
  const item = findMenuItem(kitchen.id, id)
  if (!item) throw notFound('menu dish')
  return item
}

function checkDay(date) {
  if (date < today()) throw conflict('DAY_PASSED', 'This day has passed, so its menu cannot change.')
}

export function getWeek(kitchen, week = today()) {
  const dates = sevenDays(mondayOf(week))
  const items = Map.groupBy(listMenu(kitchen.id, dates[0], dates[6]), (item) => item.menu_date)
  return {
    week_start: dates[0], week_end: dates[6], share_path: `/k/${kitchen.slug}`,
    days: dates.map((date) => ({
      date, is_past: date < today(), closes_at: closesAt(date, kitchen.closing_time), is_closed: isClosed(date, kitchen.closing_time, clock.now()),
      items: (items.get(date) ?? []).map(view),
    })),
  }
}

export const add = (kitchen, { dish_id, menu_date, portion_limit }) => transaction(() => {
  const dish = findDish(kitchen.id, dish_id)
  if (!dish || dish.is_hidden) throw notFound('dish')
  checkDay(menu_date)
  if (isOnMenu(dish.id, menu_date)) throw conflict('ALREADY_ON_MENU', 'This dish is already on this day. Change its limit instead.')
  return view(find(kitchen, insertMenuItem(kitchen.id, dish.id, menu_date, portion_limit)))
})

export const changeLimit = (kitchen, id, limit) => transaction(() => {
  const item = find(kitchen, id)
  checkDay(item.menu_date)
  const count = item.portions_ordered
  const message = `Customers already ordered ${count} ${count === 1 ? 'portion' : 'portions'}. The limit cannot be lower.`
  if (limit < count) throw conflict('LIMIT_TOO_LOW', message, { portion_limit: message })
  setPortionLimit(item.id, limit)
  return view(find(kitchen, item.id))
})

export const remove = (kitchen, id) => transaction(() => {
  const item = find(kitchen, id)
  checkDay(item.menu_date)
  if (hasOrders(item.id)) throw conflict('HAS_ORDERS', 'This dish has orders. Lower its limit to stop new ones.')
  deleteMenuItem(item.id)
})

/** Copies the week before. Everything that cannot be copied is listed, so the owner knows. */
export const copyLastWeek = (kitchen, week = today()) => transaction(() => {
  const week_start = mondayOf(week)
  const lastWeek = listMenu(kitchen.id, addDays(week_start, -7), addDays(week_start, -1))
  if (lastWeek.length === 0) throw conflict('NOTHING_TO_COPY', "Last week's menu is empty.")
  const skipped = []
  for (const item of lastWeek) {
    const date = addDays(item.menu_date, 7)
    const reason = date < today() ? 'day_passed' : item.is_hidden ? 'hidden' : isOnMenu(item.dish_id, date) ? 'already_there' : null
    if (reason) skipped.push({ dish_name: item.dish_name, date, reason })
    // A limit of 0 meant "no new orders" last week. The new week starts with room for one portion again.
    else insertMenuItem(kitchen.id, item.dish_id, date, Math.max(1, item.portion_limit))
  }
  return { week_start, copied_count: lastWeek.length - skipped.length, skipped }
})

/**
 * Nobody plans the menus of the demo kitchens, so after a week there would be nothing left to order.
 * This repeats their last seven planned days until a week from today. It only adds days after the last one, so a day that somebody changed stays as it is.
 */
export const renewDemoMenus = () => transaction(() => {
  const until = addDays(today(), 7)
  for (const { id } of listDemoKitchens()) {
    const last = findLastMenuDate(id)
    if (!last || last >= until) continue
    const days = Map.groupBy(listMenu(id, addDays(last, -6), last), (item) => item.menu_date)
    for (let date = last < today() ? today() : addDays(last, 1); date <= until; date = addDays(date, 1)) {
      let sameWeekday = date
      while (sameWeekday > last) sameWeekday = addDays(sameWeekday, -7)
      for (const item of days.get(sameWeekday) ?? []) if (!item.is_hidden) insertMenuItem(id, item.dish_id, date, Math.max(1, item.portion_limit))
    }
  }
})
