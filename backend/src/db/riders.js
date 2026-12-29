import { all, one, run } from './connection.js'

const list = (values) => values.map(() => '?').join(', ')
const rows = `
  SELECT r.*, u.name, u.email, u.phone FROM riders r JOIN users u ON u.id = r.user_id`

export const findRider = (id) => one(`${rows} WHERE r.user_id = ?`, id)
export const findRiderOfCity = (city) => one(`${rows} WHERE r.city = ?`, city)
export const listRiders = () => all(`${rows} ORDER BY r.city`)

export const insertRider = (userId, city) => run('INSERT INTO riders (user_id, city) VALUES (?, ?)', userId, city)
export const setState = (id, state) => run('UPDATE riders SET state = ? WHERE user_id = ?', state, id)
export const updateRider = (id, { state, capacity, is_active }) => run('UPDATE riders SET state = ?, capacity = ?, is_active = ? WHERE user_id = ?', state, capacity, is_active ? 1 : 0, id)
export const setCity = (id, city) => run('UPDATE riders SET city = ? WHERE user_id = ?', city, id)

export const setLocation = (id, { lat, lng, accuracy_m }, moment) => run('UPDATE riders SET lat = ?, lng = ?, accuracy_m = ?, located_at = ? WHERE user_id = ?', lat, lng, accuracy_m, moment, id)
export const clearLocation = (id) => run('UPDATE riders SET lat = NULL, lng = NULL, accuracy_m = NULL, located_at = NULL WHERE user_id = ?', id)

/** How many deliveries of this rider are in one of these steps. */
export const countDeliveries = (id, statuses) => one(`SELECT COUNT(*) AS count FROM deliveries WHERE rider_id = ? AND status IN (${list(statuses)})`, id, ...statuses).count
