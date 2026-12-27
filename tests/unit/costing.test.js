import { describe, expect, test } from 'vitest'
import { batchCost, dishCosting, lineCost, marginPercent, salesTotals, suggestedPrice } from '../../shared/costing.js'

// The worked example from the PRD.
const biryaniRecipe = [
  { quantity: 2, unit_price_paisa: 65000 },
  { quantity: 1.5, unit_price_paisa: 35000 },
  { quantity: 0.3, unit_price_paisa: 55000 },
  { quantity: 1, unit_price_paisa: 20000 },
  { quantity: 1, unit_price_paisa: 11000 },
]
const biryani = { price_paisa: 40000, portions_per_batch: 10, packaging_cost_paisa: 2000, other_cost_paisa: 1500 }

describe('Costing', () => {
  test('T1: the biryani example costs Rs 265, earns Rs 135 and has a margin of 33.75%', () => {
    expect(batchCost(biryaniRecipe)).toBe(230000)
    expect(dishCosting(biryani, biryaniRecipe)).toEqual({
      batch_cost_paisa: 230000, ingredient_cost_paisa: 23000, cost_paisa: 26500,
      profit_paisa: 13500, margin_percent: 33.75, is_loss: false,
    })
  })

  test('T2: a 40% margin suggests Rs 450', () => {
    expect(suggestedPrice(26500, 40)).toBe(45000)
  })

  test('a suggested price that is already a multiple of Rs 10 stays the same', () => {
    expect(suggestedPrice(24000, 40)).toBe(40000)
    expect(suggestedPrice(24001, 40)).toBe(41000)
    for (let margin = 1; margin <= 90; margin += 1) {
      const price = 100000
      expect(suggestedPrice((price * (100 - margin)) / 100, margin)).toBe(price)
    }
  })

  test('the parts of the price always add up, even when the batch does not divide evenly', () => {
    const dish = { price_paisa: 10000, portions_per_batch: 3, packaging_cost_paisa: 333, other_cost_paisa: 77 }
    const result = dishCosting(dish, [{ quantity: 1, unit_price_paisa: 10000 }])
    expect(result.ingredient_cost_paisa).toBe(3333)
    expect(result.ingredient_cost_paisa + 333 + 77 + result.profit_paisa).toBe(10000)
  })

  test('small decimal quantities are exact', () => {
    expect(lineCost(0.3, 55000)).toBe(16500)
    expect(lineCost(1.005, 100000)).toBe(100500)
    expect(lineCost(0.001, 65000)).toBe(65)
  })

  test('a price below cost is a loss, and a price equal to cost is not', () => {
    const recipe = [{ quantity: 1, unit_price_paisa: 10000 }]
    const dish = { portions_per_batch: 1, packaging_cost_paisa: 0, other_cost_paisa: 0 }
    expect(dishCosting({ ...dish, price_paisa: 9000 }, recipe)).toMatchObject({ profit_paisa: -1000, is_loss: true })
    expect(dishCosting({ ...dish, price_paisa: 10000 }, recipe)).toMatchObject({ profit_paisa: 0, is_loss: false })
  })

  test('40 delivered biryani portions bring Rs 16,000, cost Rs 10,600 and earn Rs 5,400', () => {
    const rows = [{ quantity: 25, saved_price_paisa: 40000, saved_cost_paisa: 26500 }, { quantity: 15, saved_price_paisa: 40000, saved_cost_paisa: 26500 }]
    expect(salesTotals(rows)).toEqual({ portions: 40, revenue_paisa: 1600000, cost_paisa: 1060000, profit_paisa: 540000, margin_percent: 33.75 })
  })

  test('a week without sales has no margin', () => {
    expect(salesTotals([]).margin_percent).toBeNull()
    expect(marginPercent(0, 0)).toBeNull()
  })
})
