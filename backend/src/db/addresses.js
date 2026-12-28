import { all, one, run } from './connection.js'

export const listAddresses = (userId) => all('SELECT id, label, place, address, is_default FROM customer_addresses WHERE user_id = ? ORDER BY is_default DESC, id', userId)
export const findAddress = (userId, id) => one('SELECT * FROM customer_addresses WHERE user_id = ? AND id = ?', userId, id)
export const insertAddress = (userId, { label, place, address }) => Number(run('INSERT INTO customer_addresses (user_id, label, place, address) VALUES (?, ?, ?, ?)', userId, label, place, address).lastInsertRowid)
export const updateAddress = (id, { label, place, address }) => run('UPDATE customer_addresses SET label = ?, place = ?, address = ? WHERE id = ?', label, place, address, id)
export const deleteAddress = (id) => run('DELETE FROM customer_addresses WHERE id = ?', id)
/** Exactly one address is the default one. */
export const setDefaultAddress = (userId, id) => run('UPDATE customer_addresses SET is_default = (id = ?) WHERE user_id = ?', id, userId)
