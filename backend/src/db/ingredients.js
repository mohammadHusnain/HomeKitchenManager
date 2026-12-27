import { all, one, run } from './connection.js'

const withDishCount = `
  SELECT i.*,
    (SELECT COUNT(*) FROM recipe_items r JOIN dishes d ON d.id = r.dish_id WHERE r.ingredient_id = i.id AND d.is_hidden = 0) AS dish_count
  FROM ingredients i`

export const listIngredients = (kitchenId) => all(`${withDishCount} WHERE i.kitchen_id = ? AND i.is_hidden = 0 ORDER BY i.name`, kitchenId)
export const findIngredient = (kitchenId, id) => one(`${withDishCount} WHERE i.kitchen_id = ? AND i.id = ? AND i.is_hidden = 0`, kitchenId, id)
export const findIngredientByName = (kitchenId, name) => one('SELECT id FROM ingredients WHERE kitchen_id = ? AND name = ? AND is_hidden = 0', kitchenId, name)
/** True for any recipe, also one of a hidden dish. */
export const isIngredientUsed = (id) => one('SELECT 1 FROM recipe_items WHERE ingredient_id = ?', id) !== undefined

export const insertIngredient = (kitchenId, { name, unit, unit_price_paisa }) => Number(
  run('INSERT INTO ingredients (kitchen_id, name, unit, unit_price_paisa) VALUES (?, ?, ?, ?)', kitchenId, name, unit, unit_price_paisa).lastInsertRowid,
)
export const updateIngredient = (id, { name, unit, unit_price_paisa }) => run('UPDATE ingredients SET name = ?, unit = ?, unit_price_paisa = ? WHERE id = ?', name, unit, unit_price_paisa, id)
export const hideIngredient = (id) => run('UPDATE ingredients SET is_hidden = 1 WHERE id = ?', id)
export const deleteIngredient = (id) => run('DELETE FROM ingredients WHERE id = ?', id)
