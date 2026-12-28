import { statusNames } from '@shared/order-status.js'
import { api } from '../../lib/api.js'
import { useAction } from '../../lib/queries.js'

/** The text on the button that moves an order to this status. */
export const stepNames = {
  accepted: 'Accept',
  cooking: 'Start cooking',
  ready: 'Mark ready',
  on_the_way: 'Send out',
  delivered: 'Mark delivered',
  rejected: 'Reject',
  cancelled: 'Cancel order',
}

export const useStatusChange = () => useAction(({ id, status }) => api.patch(`/orders/${id}/status`, { status }), {
  changes: 'orders',
  success: ({ order }) => `${order.customer_name}: ${statusNames[order.status].toLowerCase()}.`,
})
