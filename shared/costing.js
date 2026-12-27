// Every costing formula of the project lives here. Money is always whole paisa.
// The backend uses this file for each saved or reported number.
// The frontend uses it only for previews while someone is typing.

/** Rs 10, in paisa. Suggested prices are rounded up to this. */
const PRICE_STEP = 1000

/** Quantity × unit price. The quantity is counted in thousandths, so 0.3 × 550 is exact. */
export function lineCost(quantity, unitPricePaisa) {
  const thousandths = Math.round(quantity * 1000)
  return Math.round((thousandths * unitPricePaisa) / 1000)
}

/** Batch cost: the sum of every recipe row. */
export function batchCost(recipe) {
  return recipe.reduce((sum, row) => sum + lineCost(row.quantity, row.unit_price_paisa), 0)
}

/** Profit as a percentage of the price, with two decimals. There is no margin without a price. */
export function marginPercent(profitPaisa, pricePaisa) {
  if (pricePaisa === 0) return null
  return Math.round((profitPaisa / pricePaisa) * 10000) / 100
}

/**
 * Everything about the cost of one dish. All results except batch_cost_paisa are for one portion.
 * dish needs: price_paisa, portions_per_batch, packaging_cost_paisa, other_cost_paisa
 * recipe rows need: quantity, unit_price_paisa
 */
export function dishCosting(dish, recipe) {
  const batch = batchCost(recipe)
  const ingredients = Math.round(batch / dish.portions_per_batch)
  const cost = ingredients + dish.packaging_cost_paisa + dish.other_cost_paisa
  const profit = dish.price_paisa - cost
  return {
    batch_cost_paisa: batch,
    ingredient_cost_paisa: ingredients,
    cost_paisa: cost,
    profit_paisa: profit,
    margin_percent: marginPercent(profit, dish.price_paisa),
    is_loss: profit < 0,
  }
}

/**
 * Cost ÷ (1 − margin), rounded up to the next Rs 10. A price that is already a multiple of Rs 10 stays.
 * The margin is a whole percent, so the sum uses whole numbers only and cannot drift.
 */
export function suggestedPrice(costPaisa, marginWholePercent) {
  const steps = (costPaisa * 100) / ((100 - marginWholePercent) * PRICE_STEP)
  return Math.ceil(steps) * PRICE_STEP
}

/** Adds up sold rows for a report. Rows need: quantity, saved_price_paisa, saved_cost_paisa. */
export function salesTotals(rows) {
  const portions = rows.reduce((sum, row) => sum + row.quantity, 0)
  const revenue = rows.reduce((sum, row) => sum + row.quantity * row.saved_price_paisa, 0)
  const cost = rows.reduce((sum, row) => sum + row.quantity * row.saved_cost_paisa, 0)
  return {
    portions,
    revenue_paisa: revenue,
    cost_paisa: cost,
    profit_paisa: revenue - cost,
    margin_percent: marginPercent(revenue - cost, revenue),
  }
}
