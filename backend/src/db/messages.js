import { all, run } from './connection.js'

export const listMessages = () => all('SELECT * FROM contact_messages ORDER BY id DESC')
export const insertMessage = ({ name, email, message }, createdAt) => run('INSERT INTO contact_messages (name, email, message, created_at) VALUES (?, ?, ?, ?)', name, email, message, createdAt)
