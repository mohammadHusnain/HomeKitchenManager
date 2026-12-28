import { all, one, run } from './connection.js'

export const listAddresses = (userId) => all('SELECT id, label, address, is_default FROM customer_addresses WHERE user_id = ? ORDER BY is_default DESC, id', userId)
export const findAddress = (userId, id) => one('SELECT * FROM customer_addresses WHERE user_id = ? AND id = ?', userId, id)
export const insertAddress = (userId, { label, address }) => Number(run('INSERT INTO customer_addresses (user_id, label, address) VALUES (?, ?, ?)', userId, label, address).lastInsertRowid)
export const updateAddress = (id, { label, address }) => run('UPDATE customer_addresses SET label = ?, address = ? WHERE id = ?', label, address, id)
export const deleteAddress = (id) => run('DELETE FROM customer_addresses WHERE id = ?', id)
/** Exactly one address is the default one. */
export const setDefaultAddress = (userId, id) => run('UPDATE customer_addresses SET is_default = (id = ?) WHERE user_id = ?', id, userId)
