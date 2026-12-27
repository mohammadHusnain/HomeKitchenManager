// What each plan allows. The website shows these numbers and the backend enforces them.
// null means no limit.

export const plans = {
  free: { name: 'Free', price_paisa: 0, dish_limit: 10, order_limit: 50, has_csv: false },
  pro: { name: 'Pro', price_paisa: 99900, dish_limit: null, order_limit: null, has_csv: true },
}
