import { all, one, run } from './connection.js'

const list = (values) => values.map(() => '?').join(', ')
// A delivery with everything that its three sides may need. The services decide what each of them sees.
const rows = `
  SELECT d.*, o.reference, o.status AS order_status, o.payment_status, o.customer_id, o.customer_name, o.phone AS customer_phone, o.address AS customer_address, o.place AS customer_place, o.instructions, o.delivery_date, o.total_paisa,
    o.kitchen_id, k.name AS kitchen_name, k.phone AS kitchen_phone, k.address AS kitchen_address, k.place AS kitchen_place, k.owner_id,
    u.name AS rider_name, u.phone AS rider_phone, r.lat, r.lng, r.accuracy_m, r.located_at, (SELECT SUM(quantity) FROM order_items WHERE order_id = o.id) AS portions
  FROM deliveries d JOIN orders o ON o.id = d.order_id JOIN kitchens k ON k.id = o.kitchen_id
    LEFT JOIN riders r ON r.user_id = d.rider_id LEFT JOIN users u ON u.id = d.rider_id`

export const findDelivery = (orderId) => one(`${rows} WHERE d.order_id = ?`, orderId)
export const findDeliveryByReference = (reference) => one(`${rows} WHERE o.reference = ?`, reference)

export const insertDelivery = (orderId, city, moment) => run("INSERT INTO deliveries (order_id, city, status, created_at, changed_at) VALUES (?, ?, 'pending', ?, ?)", orderId, city, moment, moment)
export const setDelivery = (id, status, riderId, moment) => run('UPDATE deliveries SET status = ?, rider_id = ?, changed_at = ? WHERE id = ?', status, riderId, moment, id)

export const listDeliveriesOfRider = (riderId, statuses) => all(`${rows} WHERE d.rider_id = ? AND d.status IN (${list(statuses)}) ORDER BY d.changed_at DESC, d.id DESC LIMIT 100`, riderId, ...statuses)
/** Orders of a city that nobody carries yet. The oldest comes first. */
export const listWaiting = (city) => all(`${rows} WHERE d.city = ? AND d.status = 'pending' ORDER BY d.id`, city)
export const listUnanswered = (before) => all(`${rows} WHERE d.status = 'assigned' AND d.changed_at < ? ORDER BY d.id`, before)

/** For the admin. An empty `city` means all of them. The newest change comes first. Without the orders that their kitchen brought itself: no rider had a part in them. */
export const listDeliveries = (statuses, city) => all(`${rows} WHERE d.status IN (${list(statuses)}) AND (? = '' OR d.city = ?) AND (d.status <> 'cancelled' OR o.status = 'cancelled') ORDER BY d.changed_at DESC, d.id DESC LIMIT 100`, ...statuses, city, city)
export const countByCity = () => all(`
  SELECT city, SUM(status = 'pending') AS waiting, SUM(status NOT IN ('pending', 'delivered', 'returned', 'cancelled')) AS running, SUM(status = 'delivered') AS delivered FROM deliveries GROUP BY city`)

// The history
export const insertEvent = ({ order_id, event, order_status, delivery_status, actor_id, actor_role, rider_id, reason, created_at }) => run(`
  INSERT INTO order_events (order_id, event, order_status, delivery_status, actor_id, actor_role, rider_id, reason, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
order_id, event, order_status, delivery_status, actor_id, actor_role, rider_id, reason, created_at)
export const listEvents = (orderId) => all(`
  SELECT e.*, a.name AS actor_name, r.name AS rider_name FROM order_events e LEFT JOIN users a ON a.id = e.actor_id LEFT JOIN users r ON r.id = e.rider_id
  WHERE e.order_id = ? ORDER BY e.id`, orderId)
/** The system asks a rider only once for the same order. */
export const hasRefused = (orderId, riderId) => one("SELECT 1 FROM order_events WHERE order_id = ? AND rider_id = ? AND event IN ('rider_rejected', 'rider_released', 'rider_unavailable')", orderId, riderId) !== undefined
export const hadOtherRider = (orderId, riderId) => one("SELECT 1 FROM order_events WHERE order_id = ? AND rider_id <> ? AND event IN ('rider_assigned', 'rider_accepted')", orderId, riderId) !== undefined
