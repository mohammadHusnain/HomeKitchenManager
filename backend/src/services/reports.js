// Profit counts delivered orders only, with the price and cost saved in each order. Delivery fees are not profit.
import { salesTotals } from '../../../shared/costing.js'
import { addDays, mondayOf } from '../../../shared/dates.js'
import { plans } from '../../../shared/plans.js'
import { findFirstSteps } from '../db/kitchens.js'
import { countOrdersForDay, listNewOrders, listPortionsToCook, listSales } from '../db/orders.js'
import { today } from '../lib/clock.js'
import { AppError } from '../lib/errors.js'

export function weekly(kitchen, week = today()) {
  const week_start = mondayOf(week)
  const week_end = addDays(week_start, 6)
  const rows = listSales(kitchen.id, week_start, week_end)
  // Grouped by dish, not by name: a renamed dish stays one row and shows its newest name.
  const dishes = [...Map.groupBy(rows, (row) => row.dish_id)].map(([dish_id, sold]) => {
    const totals = salesTotals(sold)
    return { dish_id, dish_name: sold.at(-1).dish_name, ...totals, is_loss: totals.profit_paisa < 0 }
  })
  return {
    week_start, week_end,
    totals: { orders_count: new Set(rows.map((row) => row.order_id)).size, ...salesTotals(rows) },
    dishes: dishes.toSorted((a, b) => b.profit_paisa - a.profit_paisa),
  }
}

export function dashboard(kitchen) {
  const day = today()
  const toCook = listPortionsToCook(kitchen.id, day, day)
  const { week_start, week_end, totals, dishes } = weekly(kitchen)
  const best = dishes[0]
  const steps = Object.entries(findFirstSteps(kitchen.id)).map(([name, isDone]) => [name, Boolean(isDone)])
  return {
    today: day,
    first_steps: Object.fromEntries(steps),
    today_orders_count: countOrdersForDay(kitchen.id, day),
    portions_to_cook: toCook.reduce((sum, row) => sum + row.portions, 0),
    dishes_to_cook: toCook.map(({ dish_name, portions }) => ({ dish_name, portions })),
    new_orders: listNewOrders(kitchen.id).map(({ id, customer_name, delivery_date, portions, total_paisa }) => ({ id, customer_name, delivery_date, portions, total_paisa })),
    week: { week_start, week_end, ...totals },
    best_dish: best ? { dish_id: best.dish_id, dish_name: best.dish_name, profit_paisa: best.profit_paisa } : null,
  }
}

/** Quotes a text for a spreadsheet. A leading ' stops Excel from running a name such as "=1+1". */
function cell(text) {
  const safe = /^[=+\-@\t\r]/.test(text) ? `'${text}` : text
  return /[",\r\n]/.test(safe) ? `"${safe.replaceAll('"', '""')}"` : safe
}
const rupees = (paisa) => (paisa / 100).toFixed(2)

export function weeklyCsv(kitchen, week) {
  if (!plans[kitchen.plan].has_csv) throw new AppError(403, 'PRO_ONLY', 'CSV download is part of the Pro plan.')
  const { week_start, totals, dishes } = weekly(kitchen, week)
  const line = (name, row) => [cell(name), row.portions, rupees(row.revenue_paisa), rupees(row.cost_paisa), rupees(row.profit_paisa), row.margin_percent ?? ''].join(',')
  const lines = ['Dish,Portions,Revenue (Rs),Cost (Rs),Profit (Rs),Margin (%)', ...dishes.map((dish) => line(dish.dish_name, dish)), line('Total', totals)]
  // The first character tells Excel that the text is UTF-8, so Urdu names are readable.
  return { fileName: `profit-${week_start}.csv`, text: `\uFEFF${lines.join('\r\n')}\r\n` }
}
