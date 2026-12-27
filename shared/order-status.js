// The order statuses, in one place for the pages and the backend.

export const statusNames = {
  new: 'New',
  accepted: 'Accepted',
  cooking: 'Cooking',
  ready: 'Ready',
  delivered: 'Delivered',
  rejected: 'Rejected',
  cancelled: 'Cancelled',
}

/** The normal path of an order. */
export const orderSteps = ['new', 'accepted', 'cooking', 'ready', 'delivered']

/** What the owner may do next. Anything not listed is refused. */
export const nextStatuses = {
  new: ['accepted', 'rejected'],
  accepted: ['cooking', 'cancelled'],
  cooking: ['ready'],
  ready: ['delivered'],
  delivered: [],
  rejected: [],
  cancelled: [],
}

/** These orders give their portions back to the menu. */
export const portionsReturned = ['rejected', 'cancelled']

/** These orders still have to be cooked. */
export const toCook = ['accepted', 'cooking']
