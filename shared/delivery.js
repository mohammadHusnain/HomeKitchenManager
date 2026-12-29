// The steps of a delivery, in one place for the pages and the backend. See docs/RIDERS.md.

export const deliveryNames = {
  pending: 'Waiting for a rider',
  assigned: 'Rider asked',
  accepted: 'Rider accepted',
  at_pickup: 'Rider at the kitchen',
  picked_up: 'Picked up',
  in_transit: 'In transit',
  at_customer: 'Rider at the customer',
  delivered: 'Delivered',
  failed: 'Delivery failed',
  returning: 'Coming back',
  returned: 'Returned',
  cancelled: 'Cancelled',
}
export const deliveryStatuses = Object.keys(deliveryNames)

/** From one step to the next, and who may do it. Anything not listed is refused. */
const moves = {
  pending: { assigned: ['system', 'admin'], accepted: ['rider'], cancelled: ['owner', 'admin'] },
  assigned: { accepted: ['rider'], pending: ['rider', 'admin', 'system'], cancelled: ['owner', 'admin'] },
  accepted: { at_pickup: ['rider'], pending: ['rider', 'admin', 'system'], cancelled: ['owner', 'admin'] },
  at_pickup: { picked_up: ['rider'], pending: ['rider', 'admin', 'system'], cancelled: ['owner', 'admin'] },
  picked_up: { in_transit: ['rider'], delivered: ['admin'], failed: ['rider', 'admin'] },
  in_transit: { at_customer: ['rider'], delivered: ['admin'], failed: ['rider', 'admin'] },
  at_customer: { delivered: ['rider', 'admin'], failed: ['rider', 'admin'] },
  failed: { in_transit: ['rider'], returning: ['rider', 'admin'] },
  returning: { returned: ['rider', 'owner', 'admin'] },
  delivered: {},
  returned: {},
  cancelled: {},
}
export const nextMoves = (status, role) => Object.keys(moves[status]).filter((to) => moves[status][to].includes(role))

/** Steps that somebody must explain. The admin explains every step, because it is the rider's work. */
export const needsReason = (to, role) => role === 'admin' || ['pending', 'failed', 'cancelled'].includes(to)

/** The delivery belongs to a rider and is not over. These count toward what a rider can carry. */
export const busyStatuses = ['assigned', 'accepted', 'at_pickup', 'picked_up', 'in_transit', 'at_customer', 'failed', 'returning']
/** The rider said yes. From now on the place is shared, and both sides may see each other's number. */
export const trackedStatuses = busyStatuses.slice(1)
/** The food is still in the kitchen, so another rider can take over. */
export const beforePickup = ['pending', 'assigned', 'accepted', 'at_pickup']
export const isOver = (status) => ['delivered', 'returned', 'cancelled'].includes(status)

/** The status of the order that belongs to a step of the delivery. The other steps leave it as it is. */
export const orderStatusOf = { picked_up: 'on_the_way', in_transit: 'on_the_way', delivered: 'delivered', failed: 'failed', returned: 'returned' }

export const riderStates = { available: 'Available', busy: 'Busy', offline: 'Offline', inactive: 'Inactive' }

/** Every line that can stand in the history of an order. */
export const eventNames = {
  new: 'Order placed',
  accepted: 'Order confirmed',
  rejected: 'Order rejected',
  cooking: 'Preparation started',
  ready: 'Ready for pickup',
  on_the_way: 'Sent out by the kitchen',
  cancelled: 'Order cancelled',
  delivered: 'Delivery completed',
  failed: 'Delivery failed',
  returned: 'Returned to the kitchen',
  rider_pending: 'Waiting for a rider',
  rider_assigned: 'Rider asked',
  rider_reassigned: 'Given to another rider',
  rider_accepted: 'Rider accepted',
  rider_rejected: 'Rider said no',
  rider_released: 'Rider gave it back',
  rider_unavailable: 'Taken from the rider',
  rider_offline: 'Rider cannot work now',
  rider_at_pickup: 'Rider arrived at the kitchen',
  picked_up: 'Order picked up',
  in_transit: 'In transit',
  rider_at_customer: 'Rider arrived at the customer',
  returning: 'Marked for return',
  self_delivery: 'The kitchen delivers it itself',
}
