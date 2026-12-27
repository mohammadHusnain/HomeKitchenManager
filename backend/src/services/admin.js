import { transaction } from '../db/connection.js'
import { countKitchens, findKitchenForAdmin, searchKitchens, setActive } from '../db/kitchens.js'
import { insertMessage, listMessages } from '../db/messages.js'
import { countAllOrders } from '../db/orders.js'
import { clock, monthStart } from '../lib/clock.js'
import { notFound } from '../lib/errors.js'

const view = (row) => ({ ...row, is_active: Boolean(row.is_active) })

export function overview() {
  const { total, active, pro } = countKitchens()
  return { kitchens: { total, active, switched_off: total - active }, plans: { free: total - pro, pro }, orders: { ...countAllOrders(monthStart()) } }
}

export const messages = () => listMessages()
export const kitchens = (search = '') => searchKitchens(search).map(view)

export const switchKitchen = (id, isActive) => transaction(() => {
  if (!findKitchenForAdmin(id)) throw notFound('kitchen')
  setActive(id, isActive)
  return view(findKitchenForAdmin(id))
})

export const receiveMessage = (message) => insertMessage(message, clock.now().toISOString())
