import { all, one, run } from './connection.js'

const rows = `
  SELECT c.*, u.name AS customer_name, u.picture_url AS customer_picture, k.name AS kitchen_name, k.slug AS kitchen_slug, k.owner_id,
    o.reference AS order_reference, o.status AS order_status, o.delivery_date,
    m.body AS last_body, m.side AS last_side, m.created_at AS last_at
  FROM conversations c JOIN users u ON u.id = c.customer_id
    LEFT JOIN kitchens k ON k.id = c.kitchen_id LEFT JOIN orders o ON o.id = c.order_id LEFT JOIN chat_messages m ON m.id = c.last_message_id`

export const findConversation = (id) => one(`${rows} WHERE c.id = ?`, id)
export const findSupportConversation = (customerId) => one(`${rows} WHERE c.customer_id = ? AND c.kind = 'support'`, customerId)
export const findKitchenConversation = (customerId, kitchenId) => one(`${rows} WHERE c.customer_id = ? AND c.kitchen_id = ? AND c.kind = 'kitchen'`, customerId, kitchenId)
export const findOrderConversation = (orderId) => one(`${rows} WHERE c.order_id = ?`, orderId)

export const insertConversation = ({ kind, customer_id, kitchen_id = null, order_id = null }) => Number(
  run('INSERT INTO conversations (kind, customer_id, kitchen_id, order_id) VALUES (?, ?, ?, ?)', kind, customer_id, kitchen_id, order_id).lastInsertRowid,
)

// Which conversations a person sees in the list. One without messages is not shown.
const seenBy = {
  customer: 'c.last_message_id > 0 AND c.customer_id = ?',
  owner: 'c.last_message_id > 0 AND c.kitchen_id = (SELECT id FROM kitchens WHERE owner_id = ?)',
  // The admin's own id is only here so that all three have one value.
  admin: "c.kind = 'support' AND c.last_message_id > 0 AND ? > 0",
}
// The column that says how far this side has read.
const readColumn = { customer: 'customer_read_id', staff: 'staff_read_id' }
const sideOf = (role) => (role === 'customer' ? 'customer' : 'staff')
const unread = (role) => `(SELECT COUNT(*) FROM chat_messages n WHERE n.conversation_id = c.id AND n.id > c.${readColumn[sideOf(role)]} AND n.side <> '${sideOf(role)}')`

/** The newest first. `before` is the last_message_id where the page before ended. */
export const listConversations = ({ id, role }, before, limit) => all(`
  SELECT *, ${unread(role)} AS unread FROM (${rows} WHERE ${seenBy[role]} AND c.last_message_id < ? ORDER BY c.last_message_id DESC LIMIT ?) c`, id, before, limit)

export const countUnread = ({ id, role }) => one(`SELECT COALESCE(SUM(${unread(role)}), 0) AS count FROM conversations c WHERE ${seenBy[role]}`, id).count

export const listChatMessages = (conversationId, before, limit) => all('SELECT * FROM chat_messages WHERE conversation_id = ? AND id < ? ORDER BY id DESC LIMIT ?', conversationId, before, limit)
export const findChatMessage = (senderId, clientId) => one('SELECT * FROM chat_messages WHERE sender_id = ? AND client_id = ?', senderId, clientId)

export function insertChatMessage({ conversation_id, sender_id, side, client_id, body, created_at }) {
  const id = Number(run('INSERT INTO chat_messages (conversation_id, sender_id, side, client_id, body, created_at) VALUES (?, ?, ?, ?, ?, ?)', conversation_id, sender_id, side, client_id, body, created_at).lastInsertRowid)
  run(`UPDATE conversations SET last_message_id = ?, ${readColumn[side]} = ? WHERE id = ?`, id, id, conversation_id)
  return one('SELECT * FROM chat_messages WHERE id = ?', id)
}

/** Reading only moves forward, and never past the last message. */
export const setRead = (id, side, messageId) => run(`UPDATE conversations SET ${readColumn[side]} = MAX(${readColumn[side]}, MIN(?, last_message_id)) WHERE id = ?`, messageId, id)
