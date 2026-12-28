import { all, one, run } from './connection.js'

export const findUser = (id) => one('SELECT * FROM users WHERE id = ?', id)
export const findUserByEmail = (email) => one('SELECT * FROM users WHERE email = ?', email)
export const findUserByGoogleId = (googleId) => one('SELECT * FROM users WHERE google_id = ?', googleId)
export const listUserIds = (role) => all('SELECT id FROM users WHERE role = ?', role).map((row) => row.id)
export const hasUsers = (role) => one('SELECT 1 FROM users WHERE role = ?', role) !== undefined

export const insertUser = ({ name, email, password_hash = null, role, email_verified_at = null, google_id = null, picture_url = '', created_at }) => Number(run(`
  INSERT INTO users (name, email, password_hash, role, email_verified_at, google_id, picture_url, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
name, email, password_hash, role, email_verified_at, google_id, picture_url, created_at).lastInsertRowid)

export const setVerified = (id, moment) => run('UPDATE users SET email_verified_at = COALESCE(email_verified_at, ?) WHERE id = ?', moment, id)
export const setPassword = (id, hash) => run('UPDATE users SET password_hash = ? WHERE id = ?', hash, id)
export const setGoogle = (id, googleId, picture) => run('UPDATE users SET google_id = ?, picture_url = ? WHERE id = ?', googleId, picture, id)
export const setContact = (id, { name, phone }) => run('UPDATE users SET name = ?, phone = ? WHERE id = ?', name, phone, id)
