// The order statuses, in one place for the pages and the backend.

export const statusNames = {
  new: 'New',
  accepted: 'Accepted',
  cooking: 'Cooking',
  ready: 'Ready',
  on_the_way: 'On the way',
  delivered: 'Delivered',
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
  rejected: 'Rejected',
  cancelled: 'Cancelled',
}

/** The normal path of an order. "On the way" can be skipped, for example when the customer picks the food up. */
export const orderSteps = ['new', 'accepted', 'cooking', 'ready', 'on_the_way', 'delivered']

/** What the owner may do next. Anything not listed is refused. */
export const nextStatuses = {
  new: ['accepted', 'rejected'],
  accepted: ['cooking', 'cancelled'],
  cooking: ['ready'],
  ready: ['on_the_way', 'delivered'],
  on_the_way: ['delivered'],
  delivered: [],
  rejected: [],
  cancelled: [],
}

/** These orders give their portions back to the menu. */
export const portionsReturned = ['rejected', 'cancelled']

/** Nothing more happens with these orders. */
export const finished = ['delivered', 'rejected', 'cancelled']

/** These orders still have to be cooked. */
export const toCook = ['accepted', 'cooking']
