import { transaction } from '../db/connection.js'
import { deleteIngredient, findIngredient, findIngredientByName, hideIngredient, insertIngredient, isIngredientUsed, listIngredients, updateIngredient } from '../db/ingredients.js'
import { conflict, notFound } from '../lib/errors.js'

const view = ({ id, name, unit, unit_price_paisa, dish_count }) => ({ id, name, unit, unit_price_paisa, dish_count })

function find(kitchen, id) {
  const ingredient = findIngredient(kitchen.id, id)
  if (!ingredient) throw notFound('ingredient')
  return ingredient
}

function checkName(kitchen, name, ownId) {
  const other = findIngredientByName(kitchen.id, name)
  const message = 'You already have an ingredient with this name.'
  if (other && other.id !== ownId) throw conflict('NAME_TAKEN', message, { name: message })
}

export const list = (kitchen) => listIngredients(kitchen.id).map(view)

export const add = (kitchen, values) => transaction(() => {
  checkName(kitchen, values.name)
  return view(find(kitchen, insertIngredient(kitchen.id, values)))
})

/** A new price changes the cost of every dish that uses it, because costs are calculated when they are read. */
export const change = (kitchen, id, values) => transaction(() => {
  const ingredient = find(kitchen, id)
  checkName(kitchen, values.name, ingredient.id)
  // "2" in a recipe would silently change from 2 kg to 2 gram.
  const message = 'A recipe uses this unit. Add a new ingredient instead.'
  if (values.unit !== ingredient.unit && isIngredientUsed(ingredient.id)) throw conflict('UNIT_IN_USE', message, { unit: message })
  updateIngredient(ingredient.id, values)
  return view(find(kitchen, ingredient.id))
})

/** Used ingredients are hidden, so recipes keep working. Others are really deleted. */
export const remove = (kitchen, id) => transaction(() => {
  const ingredient = find(kitchen, id)
  if (isIngredientUsed(ingredient.id)) {
    hideIngredient(ingredient.id)
    return 'hidden'
  }
  deleteIngredient(ingredient.id)
  return 'deleted'
})
