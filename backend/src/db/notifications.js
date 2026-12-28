import { all, one, run } from './connection.js'

export const listNotifications = (userId, before, limit) => all(`
  SELECT n.*, o.reference AS order_reference FROM notifications n LEFT JOIN orders o ON o.id = n.order_id
  WHERE n.user_id = ? AND n.id < ? ORDER BY n.id DESC LIMIT ?`, userId, before, limit)
export const findNotification = (id) => one('SELECT n.*, o.reference AS order_reference FROM notifications n LEFT JOIN orders o ON o.id = n.order_id WHERE n.id = ?', id)
export const countUnreadNotifications = (userId) => one('SELECT COUNT(*) AS count FROM notifications WHERE user_id = ? AND is_read = 0', userId).count

export const insertNotification = ({ user_id, text, order_id = null, conversation_id = null, created_at }) => Number(
  run('INSERT INTO notifications (user_id, text, order_id, conversation_id, created_at) VALUES (?, ?, ?, ?, ?)', user_id, text, order_id, conversation_id, created_at).lastInsertRowid,
)
export const markAllRead = (userId) => run('UPDATE notifications SET is_read = 1 WHERE user_id = ? AND is_read = 0', userId)
export const markConversationRead = (userId, conversationId) => run('UPDATE notifications SET is_read = 1 WHERE user_id = ? AND conversation_id = ? AND is_read = 0', userId, conversationId)
/** Ten messages in one conversation are one line in the list, not ten. */
export const deleteUnreadOfConversation = (userId, conversationId) => run('DELETE FROM notifications WHERE user_id = ? AND conversation_id = ? AND is_read = 0', userId, conversationId)
