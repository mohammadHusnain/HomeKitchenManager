import { all, one, run } from './connection.js'
import { menuRows } from './menu.js'

export const listCart = (userId) => all(`${menuRows('c.quantity,')} JOIN cart_items c ON c.menu_item_id = m.id WHERE c.user_id = ? ORDER BY m.menu_date, m.kitchen_id, m.id`, userId)
export const findCartItem = (userId, menuItemId) => one('SELECT * FROM cart_items WHERE user_id = ? AND menu_item_id = ?', userId, menuItemId)
export const countCartItems = (userId) => one('SELECT COUNT(*) AS count FROM cart_items WHERE user_id = ?', userId).count
export const countPortions = (userId) => one('SELECT COALESCE(SUM(quantity), 0) AS count FROM cart_items WHERE user_id = ?', userId).count
export const saveCartItem = (userId, menuItemId, quantity) => run(`
  INSERT INTO cart_items (user_id, menu_item_id, quantity) VALUES (?, ?, ?)
  ON CONFLICT (user_id, menu_item_id) DO UPDATE SET quantity = excluded.quantity`, userId, menuItemId, quantity)
export const deleteCartItem = (userId, menuItemId) => run('DELETE FROM cart_items WHERE user_id = ? AND menu_item_id = ?', userId, menuItemId)
export const clearCart = (userId) => run('DELETE FROM cart_items WHERE user_id = ?', userId)
