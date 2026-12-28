import { all, one, run } from './connection.js'

export const listDishes = (kitchenId) => all('SELECT * FROM dishes WHERE kitchen_id = ? AND is_hidden = 0 ORDER BY name', kitchenId)
export const findDish = (kitchenId, id) => one('SELECT * FROM dishes WHERE kitchen_id = ? AND id = ?', kitchenId, id)
export const findDishByName = (kitchenId, name) => one('SELECT id FROM dishes WHERE kitchen_id = ? AND name = ? AND is_hidden = 0', kitchenId, name)
export const countActiveDishes = (kitchenId) => one('SELECT COUNT(*) AS count FROM dishes WHERE kitchen_id = ? AND is_hidden = 0', kitchenId).count
export const listPhotoNames = (kitchenId) => all("SELECT photo FROM dishes WHERE kitchen_id = ? AND photo <> ''", kitchenId).map((row) => row.photo)

const recipeRows = `
  SELECT r.dish_id, r.ingredient_id, i.name AS ingredient_name, i.unit, i.unit_price_paisa, r.quantity, i.is_hidden
  FROM recipe_items r JOIN ingredients i ON i.id = r.ingredient_id`

export const listRecipe = (dishId) => all(`${recipeRows} WHERE r.dish_id = ? ORDER BY r.id`, dishId)
/** The recipes of all visible dishes in one question, instead of one question for each dish. */
export const listRecipes = (kitchenId) => all(`${recipeRows} JOIN dishes d ON d.id = r.dish_id WHERE d.kitchen_id = ? AND d.is_hidden = 0 ORDER BY r.id`, kitchenId)

const fields = (dish) => [dish.name, dish.category, dish.description, dish.photo, dish.price_paisa, dish.portions_per_batch, dish.packaging_cost_paisa, dish.other_cost_paisa]

export const insertDish = (kitchenId, dish) => Number(run(`
  INSERT INTO dishes (name, category, description, photo, price_paisa, portions_per_batch, packaging_cost_paisa, other_cost_paisa, kitchen_id)
  VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`, ...fields(dish), kitchenId).lastInsertRowid)

export const updateDish = (id, dish) => run(`
  UPDATE dishes SET name = ?, category = ?, description = ?, photo = ?, price_paisa = ?, portions_per_batch = ?, packaging_cost_paisa = ?, other_cost_paisa = ?
  WHERE id = ?`, ...fields(dish), id)

export function replaceRecipe(dishId, recipe) {
  run('DELETE FROM recipe_items WHERE dish_id = ?', dishId)
  for (const row of recipe) run('INSERT INTO recipe_items (dish_id, ingredient_id, quantity) VALUES (?, ?, ?)', dishId, row.ingredient_id, row.quantity)
}

export const wasDishOnMenu = (id) => one('SELECT 1 FROM menu_items WHERE dish_id = ?', id) !== undefined
export const hideDish = (id) => run('UPDATE dishes SET is_hidden = 1 WHERE id = ?', id)
export const deleteDish = (id) => run('DELETE FROM dishes WHERE id = ?', id)
