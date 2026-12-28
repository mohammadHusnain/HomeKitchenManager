import { all, one, run } from './connection.js'

// Portions are counted from the orders every time, never stored. A rejected or cancelled
// order gives its portions back by itself (portionsReturned in shared/order-status.js).
const menuRows = `
  SELECT m.id, m.menu_date, m.dish_id, d.name AS dish_name, d.category, d.description, d.price_paisa, d.is_hidden, m.portion_limit,
    (SELECT COALESCE(SUM(oi.quantity), 0) FROM order_items oi JOIN orders o ON o.id = oi.order_id
     WHERE oi.menu_item_id = m.id AND o.status NOT IN ('rejected', 'cancelled')) AS portions_ordered
  FROM menu_items m JOIN dishes d ON d.id = m.dish_id`

export const listMenu = (kitchenId, from, to) => all(`${menuRows} WHERE m.kitchen_id = ? AND m.menu_date BETWEEN ? AND ? ORDER BY m.menu_date, m.id`, kitchenId, from, to)
export const findMenuItem = (kitchenId, id) => one(`${menuRows} WHERE m.kitchen_id = ? AND m.id = ?`, kitchenId, id)
export const isOnMenu = (dishId, date) => one('SELECT 1 FROM menu_items WHERE dish_id = ? AND menu_date = ?', dishId, date) !== undefined
export const hasOrders = (id) => one('SELECT 1 FROM order_items WHERE menu_item_id = ?', id) !== undefined

export const insertMenuItem = (kitchenId, dishId, date, limit) => Number(
  run('INSERT INTO menu_items (kitchen_id, dish_id, menu_date, portion_limit) VALUES (?, ?, ?, ?)', kitchenId, dishId, date, limit).lastInsertRowid,
)
export const setPortionLimit = (id, limit) => run('UPDATE menu_items SET portion_limit = ? WHERE id = ?', limit, id)
export const deleteMenuItem = (id) => run('DELETE FROM menu_items WHERE id = ?', id)
