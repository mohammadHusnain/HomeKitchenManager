import { all, one, run } from './connection.js'

export const findOrder = (kitchenId, id) => one('SELECT * FROM orders WHERE kitchen_id = ? AND id = ?', kitchenId, id)
export const findOrderById = (id) => one('SELECT * FROM orders WHERE id = ?', id)
export const findOrderByCode = (code) => one('SELECT * FROM orders WHERE tracking_code = ?', code)
export const findOrderByReference = (reference) => one('SELECT * FROM orders WHERE reference = ?', reference)
export const findOrderOfCustomer = (customerId, reference) => one('SELECT * FROM orders WHERE customer_id = ? AND reference = ?', customerId, reference)
export const listOrderItems = (orderId) => all('SELECT * FROM order_items WHERE order_id = ? ORDER BY id', orderId)

/** `to` and `status` may be null, which means "any". New orders come first. */
export const listOrders = (kitchenId, { from, to = null, status = null }) => all(`
  SELECT o.*, (SELECT SUM(quantity) FROM order_items WHERE order_id = o.id) AS portions, d.status AS delivery_status, r.name AS rider_name
  FROM orders o LEFT JOIN deliveries d ON d.order_id = o.id LEFT JOIN users r ON r.id = d.rider_id
  WHERE o.kitchen_id = ? AND o.delivery_date >= ? AND (? IS NULL OR o.delivery_date <= ?) AND (? IS NULL OR o.status = ?)
  ORDER BY (o.status = 'new') DESC, o.delivery_date, o.id`, kitchenId, from, to, to, status, status)

export const listNewOrders = (kitchenId) => all(`
  SELECT o.id, o.customer_name, o.delivery_date, o.total_paisa, (SELECT SUM(quantity) FROM order_items WHERE order_id = o.id) AS portions
  FROM orders o WHERE o.kitchen_id = ? AND o.status = 'new' ORDER BY o.delivery_date, o.id`, kitchenId)

/** What still has to be cooked (toCook in shared/order-status.js), by day and dish. */
export const listPortionsToCook = (kitchenId, from, to = null) => all(`
  SELECT o.delivery_date AS date, d.name AS dish_name, SUM(oi.quantity) AS portions
  FROM order_items oi JOIN orders o ON o.id = oi.order_id JOIN menu_items m ON m.id = oi.menu_item_id JOIN dishes d ON d.id = m.dish_id
  WHERE o.kitchen_id = ? AND o.status IN ('accepted', 'cooking') AND o.delivery_date >= ? AND (? IS NULL OR o.delivery_date <= ?)
  GROUP BY o.delivery_date, d.id ORDER BY o.delivery_date, portions DESC, d.name`, kitchenId, from, to, to)

/** Rejected and cancelled orders are left out. */
export const countOrdersForDay = (kitchenId, date) => one(`
  SELECT COUNT(*) AS count FROM orders WHERE kitchen_id = ? AND delivery_date = ? AND status NOT IN ('rejected', 'cancelled')`, kitchenId, date).count

/** Every order counts toward the plan limit, also a cancelled one. */
/** For every kitchen that has some: [{ kitchen_id, count }] */
export const countOrdersOfAllSince = (moment) => all('SELECT kitchen_id, COUNT(*) AS count FROM orders WHERE created_at >= ? GROUP BY kitchen_id', moment)
export const countOrdersSince = (kitchenId, moment) => one('SELECT COUNT(*) AS count FROM orders WHERE kitchen_id = ? AND created_at >= ?', kitchenId, moment).count
export const countAllOrders = (since) => one('SELECT COUNT(*) AS total, COALESCE(SUM(created_at >= ?), 0) AS this_month FROM orders', since)

/** The newest first. `before` is the id where the page before ended. `state` is "open", "finished" or null for all. */
export const listOrdersOfCustomer = (customerId, { state = null, before = Number.MAX_SAFE_INTEGER, limit }) => all(`
  SELECT * FROM orders WHERE customer_id = ? AND id < ? AND (? IS NULL OR (status IN ('delivered', 'rejected', 'cancelled', 'returned')) = (? = 'finished'))
  ORDER BY id DESC LIMIT ?`, customerId, before, state, state, limit)
export const listOpenOrdersOfCustomer = (customerId) => all(`
  SELECT * FROM orders WHERE customer_id = ? AND status NOT IN ('delivered', 'rejected', 'cancelled', 'returned') ORDER BY delivery_date, id LIMIT 6`, customerId)

/** The sold rows of delivered orders. The oldest order comes first. */
export const listSales = (kitchenId, from, to) => all(`
  SELECT oi.order_id, m.dish_id, oi.dish_name, oi.quantity, oi.saved_price_paisa, oi.saved_cost_paisa
  FROM order_items oi JOIN orders o ON o.id = oi.order_id JOIN menu_items m ON m.id = oi.menu_item_id
  WHERE o.kitchen_id = ? AND o.status = 'delivered' AND o.delivery_date BETWEEN ? AND ?
  ORDER BY o.id, oi.id`, kitchenId, from, to)

export const insertOrder = (order) => Number(run(`
  INSERT INTO orders (kitchen_id, tracking_code, reference, customer_id, customer_name, phone, place, address, instructions, delivery_date, delivery_fee_paisa, total_paisa, created_at)
  VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
order.kitchen_id, order.tracking_code, order.reference, order.customer_id, order.customer_name, order.phone, order.place, order.address, order.instructions, order.delivery_date, order.delivery_fee_paisa, order.total_paisa, order.created_at).lastInsertRowid)

export const insertOrderItem = (orderId, item) => run(`
  INSERT INTO order_items (order_id, menu_item_id, dish_name, quantity, saved_price_paisa, saved_cost_paisa) VALUES (?, ?, ?, ?, ?, ?)`,
orderId, item.menu_item_id, item.dish_name, item.quantity, item.saved_price_paisa, item.saved_cost_paisa)

export const setStatus = (id, status) => run('UPDATE orders SET status = ? WHERE id = ?', status, id)
/** The first time an order reaches a step counts. */
export const insertStep = (orderId, status, moment) => run('INSERT OR IGNORE INTO order_status_history (order_id, status, created_at) VALUES (?, ?, ?)', orderId, status, moment)
export const listSteps = (orderId) => all('SELECT status, created_at FROM order_status_history WHERE order_id = ? ORDER BY id', orderId)
export const setPayment = (id, payment) => run('UPDATE orders SET payment_status = ? WHERE id = ?', payment, id)
