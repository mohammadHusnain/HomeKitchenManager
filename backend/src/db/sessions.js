// Logins, and the links that are sent by email.
import { one, run } from './connection.js'

export const insertSession = (userId, tokenHash, now, expiresAt) => run('INSERT INTO sessions (user_id, token_hash, created_at, expires_at) VALUES (?, ?, ?, ?)', userId, tokenHash, now, expiresAt)
export const findSession = (tokenHash, now) => one('SELECT * FROM sessions WHERE token_hash = ? AND expires_at > ?', tokenHash, now)
export const endSessionAt = (id, moment) => run('UPDATE sessions SET expires_at = ? WHERE id = ?', moment, id)
export const deleteSession = (id) => run('DELETE FROM sessions WHERE id = ?', id)
/** Logs a user out everywhere. */
export const deleteSessionsOf = (userId) => run('DELETE FROM sessions WHERE user_id = ?', userId)
export const deleteOldSessions = (now) => run('DELETE FROM sessions WHERE expires_at <= ?', now)

/** A new link replaces the one before. */
export const saveEmailToken = (userId, purpose, tokenHash, now, expiresAt) => run(`
  INSERT INTO email_tokens (user_id, purpose, token_hash, created_at, expires_at) VALUES (?, ?, ?, ?, ?)
  ON CONFLICT (user_id, purpose) DO UPDATE SET token_hash = excluded.token_hash, created_at = excluded.created_at, expires_at = excluded.expires_at`,
userId, purpose, tokenHash, now, expiresAt)
export const findEmailToken = (purpose, tokenHash) => one('SELECT * FROM email_tokens WHERE purpose = ? AND token_hash = ?', purpose, tokenHash)
export const findEmailTokenOf = (userId, purpose) => one('SELECT * FROM email_tokens WHERE user_id = ? AND purpose = ?', userId, purpose)
export const deleteEmailTokensOf = (userId, purpose) => run('DELETE FROM email_tokens WHERE user_id = ? AND purpose = ?', userId, purpose)
