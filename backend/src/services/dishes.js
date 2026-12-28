import { dishCosting, lineCost, suggestedPrice } from '../../../shared/costing.js'
import { plans } from '../../../shared/plans.js'
import { transaction } from '../db/connection.js'
import { countActiveDishes, deleteDish, findDish, findDishByName, hideDish, insertDish, listDishes, listRecipe, listRecipes, replaceRecipe, updateDish, wasDishOnMenu } from '../db/dishes.js'
import { findIngredient } from '../db/ingredients.js'
import { AppError, conflict, invalid, notFound } from '../lib/errors.js'
import { isOwnUpload } from './photos.js'

const rowView = (dish, recipe) => ({
  id: dish.id, name: dish.name, category: dish.category, description: dish.description, photo: dish.photo, price_paisa: dish.price_paisa,
  portions_per_batch: dish.portions_per_batch, packaging_cost_paisa: dish.packaging_cost_paisa, other_cost_paisa: dish.other_cost_paisa,
  costing: dishCosting(dish, recipe),
})

function view(dish) {
  const recipe = listRecipe(dish.id)
  return {
    ...rowView(dish, recipe),
    recipe: recipe.map(({ ingredient_id, ingredient_name, unit, unit_price_paisa, quantity, is_hidden }) => ({
      ingredient_id, ingredient_name, unit, unit_price_paisa, quantity, line_cost_paisa: lineCost(quantity, unit_price_paisa), is_hidden: Boolean(is_hidden),
    })),
  }
}

function find(kitchen, id) {
  const dish = findDish(kitchen.id, id)
  if (!dish) throw notFound('dish')
  return dish
}

/** The cost of one portion with today's ingredient prices. */
export const costOf = (dish) => dishCosting(dish, listRecipe(dish.id)).cost_paisa

export function list(kitchen) {
  const recipes = Map.groupBy(listRecipes(kitchen.id), (row) => row.dish_id)
  const dishes = listDishes(kitchen.id).map((dish) => rowView(dish, recipes.get(dish.id) ?? []))
  return { dishes, active_count: dishes.length, dish_limit: plans[kitchen.plan].dish_limit }
}

export const get = (kitchen, id) => view(find(kitchen, id))

function checkDish(kitchen, values, old) {
  const taken = 'You already have a dish with this name.'
  const other = findDishByName(kitchen.id, values.name)
  if (other && other.id !== old?.id) throw conflict('NAME_TAKEN', taken, { name: taken })
  if (values.photo.startsWith('upload-') && !isOwnUpload(kitchen, values.photo)) throw invalid({ photo: 'Choose the photo again.' })
  // A deleted ingredient may stay in the recipe that already has it, but not enter a new one.
  const kept = new Set(old ? listRecipe(old.id).map((row) => row.ingredient_id) : [])
  const wrong = values.recipe.map((row, index) => [index, kept.has(row.ingredient_id) || findIngredient(kitchen.id, row.ingredient_id)]).filter(([, isFine]) => !isFine)
  if (wrong.length > 0) throw invalid(Object.fromEntries(wrong.map(([index]) => [`recipe.${index}.ingredient_id`, 'Pick one of your ingredients.'])))
}

export const add = (kitchen, values) => transaction(() => {
  const limit = plans[kitchen.plan].dish_limit
  if (limit !== null && countActiveDishes(kitchen.id) >= limit) {
    throw new AppError(403, 'DISH_LIMIT_REACHED', `The Free plan allows ${limit} active dishes. Upgrade to Pro or delete a dish.`)
  }
  checkDish(kitchen, values)
  const id = insertDish(kitchen.id, values)
  replaceRecipe(id, values.recipe)
  return get(kitchen, id)
})

/** Old orders keep the price and cost that were saved with them. */
export const change = (kitchen, id, values) => transaction(() => {
  const dish = find(kitchen, id)
  // Deleted in another tab. Saving it would look fine, but it would never appear again.
  if (dish.is_hidden) throw notFound('dish')
  checkDish(kitchen, values, dish)
  updateDish(dish.id, values)
  replaceRecipe(dish.id, values.recipe)
  return get(kitchen, dish.id)
})

/** A dish that was ever on a menu is hidden, because orders and reports point to it. */
export const remove = (kitchen, id) => transaction(() => {
  const dish = find(kitchen, id)
  if (wasDishOnMenu(dish.id)) {
    hideDish(dish.id)
    return 'hidden'
  }
  deleteDish(dish.id)
  return 'deleted'
})

export function suggest(kitchen, id, margin) {
  const cost_paisa = costOf(find(kitchen, id))
  return { margin_percent: margin, cost_paisa, suggested_price_paisa: suggestedPrice(cost_paisa, margin) }
}
