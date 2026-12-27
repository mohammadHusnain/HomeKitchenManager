// SAMPLE DATA for Stage 4 only. All names and prices are fictional. Stage 5 deletes this folder.
import { addDays, mondayOf, todayInPakistan } from '@shared/dates.js'

export const samplePasswords = { 'ayesha@example.com': 'sample-kitchen', 'bilal@example.com': 'sample-kitchen', 'admin@homekitchen.test': 'sample-admin' }

const recipe = (...rows) => rows.map(([ingredient_id, quantity]) => ({ ingredient_id, quantity }))

export function sampleData() {
  const today = todayInPakistan()
  const monday = mondayOf(today)
  const data = {
    session: null,
    nextId: 1000,
    users: [
      { id: 1, name: 'Admin', email: 'admin@homekitchen.test', role: 'admin' },
      { id: 2, name: 'Ayesha Khan', email: 'ayesha@example.com', role: 'owner' },
      { id: 3, name: 'Bilal Ahmed', email: 'bilal@example.com', role: 'owner' },
    ],
    kitchens: [
      { id: 1, owner_id: 2, name: "Ayesha's Kitchen", slug: 'ayeshas-kitchen', phone: '+923001234567', area: 'Gulberg, Lahore', delivery_fee_paisa: 10000, closing_time: '21:00', menu_theme: 'coriander', plan: 'free', is_active: true },
      { id: 2, owner_id: 3, name: "Bilal's Grill", slug: 'bilals-grill', phone: '+923011234567', area: 'Johar Town, Lahore', delivery_fee_paisa: 15000, closing_time: '20:00', menu_theme: 'brick', plan: 'pro', is_active: true },
    ],
    ingredients: [
      [1, 'Chicken', 'kg', 65000], [2, 'Rice', 'kg', 35000], [3, 'Cooking oil', 'litre', 55000], [4, 'Vegetables and yogurt', 'kg', 20000],
      [5, 'Spice mix', 'pack', 11000], [6, 'Beef', 'kg', 120000], [7, 'Lentils', 'kg', 38000], [8, 'Flour', 'kg', 14000], [9, 'Milk', 'litre', 22000], [10, 'Mint leaves', 'pack', 0],
    ].map(([id, name, unit, unit_price_paisa]) => ({ id, kitchen_id: 1, name, unit, unit_price_paisa, is_hidden: false })),
    dishes: [
      [4, 'Chicken biryani', 'rice', 'Served with raita.', 40000, 10, 2000, 1500, recipe([1, 2], [2, 1.5], [3, 0.3], [4, 1], [5, 1])],
      [5, 'Daal chawal', 'rice', 'Yellow lentils with a garlic tarka.', 25000, 8, 2000, 1000, recipe([7, 0.75], [2, 1], [3, 0.15])],
      [6, 'Beef nihari', 'curry', 'Slow cooked overnight.', 55000, 8, 2500, 3000, recipe([6, 2], [8, 0.25], [3, 0.25], [5, 1])],
      [7, 'Raita', 'curry', '', 5000, 5, 500, 0, recipe([4, 1.5], [10, 1])],
      [8, 'Family-size slow-cooked chicken karahi with fresh tomatoes and green chilli', 'curry', '', 160000, 4, 4000, 2500, recipe([1, 4], [3, 0.5], [4, 2], [5, 2])],
      [9, 'Kheer', 'sweets', 'Rice pudding with almonds.', 15000, 10, 1500, 800, recipe([9, 2], [2, 0.2])],
    ].map(([id, name, category, description, price_paisa, portions_per_batch, packaging_cost_paisa, other_cost_paisa, rows]) => ({ id, kitchen_id: 1, name, category, description, price_paisa, portions_per_batch, packaging_cost_paisa, other_cost_paisa, is_hidden: false, recipe: rows })),
    menu: [],
    orders: [],
    messages: [{ id: 3, name: 'Sana Malik', email: 'sana@example.com', message: 'Can I use this for my bakery?', created_at: `${addDays(today, -1)}T14:02:00.000Z` }],
  }

  const id = () => { data.nextId += 1; return data.nextId }
  const plan = [[4, 20], [7, 30]]
  const others = [[5, 15], [6, 12], [9, 20], [8, 4], [5, 15], [6, 10], [9, 25]]
  for (let index = 0; index < 14; index += 1) {
    const menu_date = addDays(monday, index - 7)
    // Two days of the coming week stay empty, as in a real kitchen.
    if (index === 11 || index === 13) continue
    for (const [dish_id, portion_limit] of [...plan, others[index % 7]]) data.menu.push({ id: id(), kitchen_id: 1, dish_id, menu_date, portion_limit })
  }

  const customers = ['Hina Tariq', 'Usman Ali', 'Sana Malik', 'Omar Farooq', 'Zainab Noor']
  const costs = { 4: 26500, 5: 14094, 6: 39875, 7: 6500, 8: 89125, 9: 7400 }
  const order = (menu_date, status, index, quantity = 2) => {
    const items = data.menu.filter((item) => item.menu_date === menu_date).slice(index % 2, 2 + (index % 2))
    if (items.length === 0) return
    const rows = items.map((item, position) => {
      const dish = data.dishes.find((entry) => entry.id === item.dish_id)
      return { id: id(), menu_item_id: item.id, dish_id: dish.id, dish_name: dish.name, quantity: position === 0 ? quantity : 1, saved_price_paisa: dish.price_paisa, saved_cost_paisa: costs[dish.id] }
    })
    data.orders.push({
      id: id(), kitchen_id: 1, tracking_code: `sample${String(data.orders.length).padStart(18, '0')}`, customer_name: customers[index % 5], phone: '+923011234567', address: 'House 12, Street 4, Gulberg, Lahore',
      delivery_date: menu_date, status, payment_status: status === 'delivered' ? 'paid' : 'unpaid', delivery_fee_paisa: 10000, created_at: `${addDays(menu_date, -1)}T09:${10 + index}:00.000Z`, items: rows,
    })
  }
  for (let day = -7; day < 0; day += 1) [0, 1, 2].forEach((index) => order(addDays(today, day), index === 2 && day % 3 === 0 ? 'cancelled' : 'delivered', index, 3 + index))
  ;['delivered', 'delivered', 'ready', 'cooking', 'accepted'].forEach((status, index) => order(today, status, index, 2 + index))
  ;['new', 'new', 'accepted'].forEach((status, index) => order(addDays(today, 1), status, index, 3))

  // Tomorrow's third dish is sold out.
  const sold = data.menu.filter((item) => item.menu_date === addDays(today, 1))[2]
  if (sold) sold.portion_limit = data.orders.filter((entry) => !['rejected', 'cancelled'].includes(entry.status)).flatMap((entry) => entry.items).filter((row) => row.menu_item_id === sold.id).reduce((sum, row) => sum + row.quantity, 0)
  return data
}
