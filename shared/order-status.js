// The order statuses, in one place for the pages and the backend.

export const statusNames = {
  new: 'New',
  accepted: 'Accepted',
  cooking: 'Cooking',
  ready: 'Ready',
  on_the_way: 'On the way',
  delivered: 'Delivered',
  failed: 'Delivery failed',
  returned: 'Returned',
  rejected: 'Rejected',
  cancelled: 'Cancelled',
}

/** The same steps in the customer's words. */
export const customerStatusNames = {
  new: 'Order placed',
  accepted: 'Confirmed',
  cooking: 'Preparing',
  ready: 'Ready',
  on_the_way: 'On the way',
  delivered: 'Delivered',
  failed: 'Delivery failed',
  returned: 'Returned',
  rejected: 'Rejected',
  cancelled: 'Cancelled',
}

/** The normal path of an order. "On the way" can be skipped, for example when the customer picks the food up. */
export const orderSteps = ['new', 'accepted', 'cooking', 'ready', 'on_the_way', 'delivered']

/** What the owner may do next. Anything not listed is refused. While a rider has the order, some of it is the rider's work: see ownerNext. */
export const nextStatuses = {
  new: ['accepted', 'rejected'],
  accepted: ['cooking', 'cancelled'],
  cooking: ['ready', 'cancelled'],
  ready: ['on_the_way', 'delivered', 'cancelled'],
  on_the_way: ['delivered'],
  // The rider brings it back, and the kitchen says that it arrived.
  failed: ['returned'],
  returned: [],
  delivered: [],
  rejected: [],
  cancelled: [],
}

/** These orders give their portions back to the menu. */
export const portionsReturned = ['rejected', 'cancelled']

/** What the owner may do now. `delivery` is the status of the rider's delivery, or null when no rider has anything to do with it. */
export function ownerNext(status, delivery) {
  const isWithRider = delivery !== null && !['pending', 'assigned', 'cancelled'].includes(delivery)
  if (!isWithRider) return status === 'failed' ? [] : nextStatuses[status]
  if (status === 'ready') return ['cancelled']
  if (status === 'failed') return delivery === 'returning' ? ['returned'] : []
  return []
}
