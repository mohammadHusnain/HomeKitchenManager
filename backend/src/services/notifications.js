import { afterSaving, transaction } from '../db/connection.js'
import { countUnreadNotifications, deleteUnreadOfConversation, findNotification, insertNotification, listNotifications, markAllRead } from '../db/notifications.js'
import { clock } from '../lib/clock.js'
import { tell } from '../live/connections.js'

const PAGE = 20

const view = (row) => ({ id: row.id, text: row.text, order_reference: row.order_reference, conversation_id: row.conversation_id, created_at: row.created_at, is_read: Boolean(row.is_read) })

/** Saves a line for the bell and tells the open pages. */
export const notify = (userId, text, { order_id, conversation_id } = {}) => transaction(() => {
  if (conversation_id) deleteUnreadOfConversation(userId, conversation_id)
  const id = insertNotification({ user_id: userId, text, order_id, conversation_id, created_at: clock.now().toISOString() })
  afterSaving(() => tell(userId, 'notification:new', { notification: view(findNotification(id)), unread_count: countUnreadNotifications(userId) }))
})

export function list(user, before = Number.MAX_SAFE_INTEGER) {
  const rows = listNotifications(user.id, before, PAGE + 1)
  const page = rows.slice(0, PAGE)
  return { notifications: page.map(view), unread_count: countUnreadNotifications(user.id), next_before: rows.length > PAGE ? page.at(-1).id : null }
}

export const readAll = (user) => { markAllRead(user.id) }
