import { statusNames } from '@shared/order-status.js'
import { api } from '../../lib/api.js'
import { useAction } from '../../lib/queries.js'

/** The text on the button that moves an order to this status. */
const stepNames = {
  accepted: 'Accept',
  cooking: 'Start cooking',
  ready: 'Mark ready',
  on_the_way: 'Send out',
  delivered: 'Mark delivered',
  rejected: 'Reject',
  cancelled: 'Cancel order',
  returned: 'Mark returned',
}
/** While a rider could still come, sending the food out means that the kitchen brings it itself. */
export const stepName = (order, status) => (order.status === 'ready' && status === 'on_the_way' && ['pending', 'assigned'].includes(order.delivery?.status ?? order.delivery_status) ? 'Deliver it myself' : stepNames[status])

export const useStatusChange = () => useAction(({ id, status, reason }) => api.patch(`/orders/${id}/status`, { status, reason }), {
  changes: 'orders',
  success: ({ order }) => `${order.customer_name}: ${statusNames[order.status].toLowerCase()}.`,
})
