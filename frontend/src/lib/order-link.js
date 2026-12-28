/** Opens the kitchen's menu on the right day, with one portion of the dish already chosen. */
export const orderLink = (dish) => `/k/${dish.kitchen.slug}?add=${dish.menu_item_id}`
