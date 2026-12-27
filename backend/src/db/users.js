import { one, run } from './connection.js'

export const findUser = (id) => one('SELECT * FROM users WHERE id = ?', id)
export const findUserByEmail = (email) => one('SELECT * FROM users WHERE email = ?', email)
export const hasUsers = (role) => one('SELECT 1 FROM users WHERE role = ?', role) !== undefined

export const insertUser = ({ name, email, password_hash, role }) => Number(
  run('INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)', name, email, password_hash, role).lastInsertRowid,
)
