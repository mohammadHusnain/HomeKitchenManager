/** Who the other person is. Only shown when a rider takes part: without one it is always the customer and the kitchen. */
export const sideNames = { customer: 'Customer', staff: 'Kitchen', rider: 'Rider' }
export const hasRider = ({ kind }) => kind === 'customer_rider' || kind === 'kitchen_rider'

/** The page of the order, for each side. */
export const orderLinks = {
  customer: (order) => `/portal/orders/${order.reference}`,
  staff: (order) => `/app/orders?order=${order.id}`,
  rider: (order) => `/rider/deliveries/${order.reference}`,
}
