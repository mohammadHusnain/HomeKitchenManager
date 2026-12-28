// Creates two fictional kitchens, eight dishes and four weeks of orders: npm run demo-data
// It uses the same services as the website and moves the clock from day to day, so every rule applies.
import { addDays, mondayOf } from '../../shared/dates.js'
import { closeDatabase, transaction } from './db/connection.js'
import { findKitchenOfOwner, setPlan, updateKitchen } from './db/kitchens.js'
import { listNewOrders } from './db/orders.js'
import { hasUsers } from './db/users.js'
import { clock, today } from './lib/clock.js'
import { credentialsFile, newPassword, saveCredentials } from './lib/secrets.js'
import { createOwner, ensureAdmin, hashPassword } from './services/accounts.js'
import { receiveMessage } from './services/admin.js'
import * as dishes from './services/dishes.js'
import * as ingredients from './services/ingredients.js'
import * as menu from './services/menu.js'
import { placeOrder } from './services/ordering.js'
import * as orders from './services/orders.js'

// Prices are in rupees here and are examples, not market prices.
const kitchens = [
  {
    owner: { owner_name: 'Ayesha Khan', kitchen_name: "Ayesha's Kitchen", email: 'ayesha@example.com' },
    settings: { name: "Ayesha's Kitchen", phone: '+923001234567', area: 'Gulberg, Lahore', delivery_fee_paisa: 10000, closing_time: '21:00', menu_theme: 'coriander' },
    plan: 'free',
    ingredients: { Chicken: ['kg', 650], Rice: ['kg', 350], 'Cooking oil': ['litre', 550], 'Vegetables and yogurt': ['kg', 200], 'Spice mix': ['pack', 110], Beef: ['kg', 1200], Lentils: ['kg', 380], Milk: ['litre', 220] },
    dishes: [
      { name: 'Chicken biryani', category: 'rice', description: 'Served with raita.', price: 400, portions: 10, packaging: 20, other: 15, recipe: { Chicken: 2, Rice: 1.5, 'Cooking oil': 0.3, 'Vegetables and yogurt': 1, 'Spice mix': 1 } },
      { name: 'Raita', category: 'curry', description: 'Yogurt with cucumber and mint.', price: 50, portions: 5, packaging: 5, other: 0, recipe: { 'Vegetables and yogurt': 1.5 } },
      { name: 'Daal chawal', category: 'rice', description: 'Yellow lentils with a garlic tarka.', price: 250, portions: 8, packaging: 20, other: 10, recipe: { Lentils: 0.75, Rice: 1, 'Cooking oil': 0.15 } },
      { name: 'Beef nihari', category: 'curry', description: 'Slow cooked overnight.', price: 550, portions: 8, packaging: 25, other: 30, recipe: { Beef: 2, 'Cooking oil': 0.25, 'Spice mix': 1 } },
      { name: 'Kheer', category: 'sweets', description: 'Rice pudding with almonds.', price: 150, portions: 10, packaging: 15, other: 8, recipe: { Milk: 2, Rice: 0.2 } },
    ],
    // Every day has the first two dishes and one of the others.
    dailyDishes: 2,
    // Stays below the 50 orders a month of the Free plan.
    ordersOn: (day) => (day % 4 === 0 ? 2 : 1),
  },
  {
    owner: { owner_name: 'Bilal Ahmed', kitchen_name: "Bilal's Grill", email: 'bilal@example.com' },
    settings: { name: "Bilal's Grill", phone: '+923011234567', area: 'Johar Town, Lahore', delivery_fee_paisa: 15000, closing_time: '20:00', menu_theme: 'brick' },
    plan: 'pro',
    ingredients: { Chicken: ['kg', 650], Flour: ['kg', 140], Yogurt: ['kg', 240], 'Tikka spices': ['pack', 120], Lemons: ['dozen', 180], Sugar: ['kg', 160], Charcoal: ['kg', 180] },
    dishes: [
      { name: 'Chicken tikka', category: 'barbecue', description: 'Grilled over charcoal.', price: 380, portions: 8, packaging: 20, other: 15, recipe: { Chicken: 2, Yogurt: 0.5, 'Tikka spices': 1, Charcoal: 1 } },
      { name: 'Roghni naan', category: 'bread', description: 'Soft, with sesame seeds.', price: 60, portions: 12, packaging: 3, other: 5, recipe: { Flour: 1.5, Yogurt: 0.25 } },
      { name: 'Mint lemonade', category: 'drinks', description: '', price: 120, portions: 6, packaging: 18, other: 4, recipe: { Lemons: 1, Sugar: 0.3 } },
    ],
    dailyDishes: 3,
    ordersOn: (day) => 2 + (day % 2),
  },
]
const customers = ['Hina Tariq', 'Usman Ali', 'Sana Malik', 'Omar Farooq', 'Zainab Noor', 'Hamza Sheikh', 'Maryam Javed']
const paisa = (rupees) => Math.round(rupees * 100)
const at = (date, time) => () => new Date(`${date}T${time}:00+05:00`)

function createKitchen(plan, passwordHash) {
  const owner = createOwner(plan.owner, passwordHash)
  const { id } = findKitchenOfOwner(owner.id)
  updateKitchen(id, plan.settings)
  setPlan(id, plan.plan)
  const kitchen = findKitchenOfOwner(owner.id)
  const ids = Object.fromEntries(Object.entries(plan.ingredients).map(([name, [unit, price]]) => [name, ingredients.add(kitchen, { name, unit, unit_price_paisa: paisa(price) }).id]))
  const dishIds = plan.dishes.map((dish) => dishes.add(kitchen, {
    name: dish.name, category: dish.category, description: dish.description, price_paisa: paisa(dish.price), portions_per_batch: dish.portions,
    packaging_cost_paisa: paisa(dish.packaging), other_cost_paisa: paisa(dish.other),
    recipe: Object.entries(dish.recipe).map(([name, quantity]) => ({ ingredient_id: ids[name], quantity })),
  }).id)
  return { kitchen, dishIds }
}

/** Fills one day and returns its menu dishes. */
function planDay({ kitchen, dishIds }, { dailyDishes }, date, day) {
  const others = dishIds.slice(dailyDishes)
  const chosen = [...dishIds.slice(0, dailyDishes), ...(others.length ? [others[day % others.length]] : [])]
  return chosen.map((dish_id, index) => menu.add(kitchen, { dish_id, menu_date: date, portion_limit: [20, 30, 15][index] }))
}

function order({ kitchen }, date, items, number) {
  const main = { menu_item_id: items[number % 3 === 2 ? items.length - 1 : 0].id, quantity: 2 + (number % 4) }
  const side = { menu_item_id: items[1].id, quantity: 1 + (number % 2) }
  placeOrder(kitchen.slug, {
    delivery_date: date, customer_name: customers[number % customers.length], phone: `+9230155500${String(number % 100).padStart(2, '0')}`,
    address: `House ${10 + (number % 40)}, Street ${1 + (number % 9)}, Lahore`, items: number % 2 ? [main, side] : [main],
  })
  // The order that was just placed is the newest one that waits for an answer.
  return Math.max(...listNewOrders(kitchen.id).map((row) => row.id))
}

const steps = { new: [], rejected: ['rejected'], cancelled: ['accepted', 'cancelled'], accepted: ['accepted'], cooking: ['accepted', 'cooking'], ready: ['accepted', 'cooking', 'ready'], delivered: ['accepted', 'cooking', 'ready', 'delivered'] }
function moveTo({ kitchen }, id, status) {
  for (const step of steps[status]) orders.changeStatus(kitchen, id, step)
  if (status === 'delivered') orders.changePayment(kitchen, id, 'paid')
}

/** Four weeks of finished orders, then today's and the coming ones. */
function fillKitchen(made, plan, now) {
  const last = addDays(mondayOf(now), 13)
  let number = 0
  for (let day = 0, date = addDays(now, -27); date <= last; day += 1, date = addDays(now, day - 27)) {
    // A day's menu and orders are entered the evening before. The coming days are entered last night.
    clock.now = at(date < now ? addDays(date, -1) : addDays(now, -1), '18:00')
    const items = planDay(made, plan, date, day)
    if (date < now) {
      for (let index = 0; index < plan.ordersOn(day); index += 1, number += 1) moveTo(made, order(made, date, items, number), number % 11 === 5 ? 'cancelled' : number % 17 === 8 ? 'rejected' : 'delivered')
    } else if (date <= addDays(now, 2)) {
      const statuses = date === now ? ['delivered', 'ready', 'cooking', 'accepted'] : date === addDays(now, 1) ? ['new', 'new', 'accepted'] : ['new']
      for (const status of statuses) { moveTo(made, order(made, date, items, number), status); number += 1 }
    }
    // Tomorrow's last dish is sold out, so that this state can be seen too.
    if (date === addDays(now, 1)) {
      const item = items.at(-1)
      placeOrder(made.kitchen.slug, { delivery_date: date, customer_name: customers[0], phone: '+923015550099', address: 'House 7, Street 3, Lahore', items: [{ menu_item_id: item.id, quantity: 2 }] })
      menu.changeLimit(made.kitchen, item.id, menu.getWeek(made.kitchen, date).days.find((row) => row.date === date).items.find((row) => row.id === item.id).portions_ordered)
    }
  }
}

export async function createDemoData() {
  if (hasUsers('owner')) return false
  const now = today()
  const realNow = clock.now
  const passwords = kitchens.map(newPassword)
  const hashes = await Promise.all(passwords.map(hashPassword))
  try {
    // One transaction: if anything fails, nothing is saved.
    transaction(() => {
      kitchens.forEach((plan, index) => fillKitchen(createKitchen(plan, hashes[index]), plan, now))
      clock.now = at(addDays(now, -1), '19:02')
      receiveMessage({ name: 'Sana Malik', email: 'sana@example.com', message: 'Can I use this for my home bakery? I sell cakes by order.' })
    })
  } finally {
    clock.now = realNow
  }
  kitchens.forEach(({ owner }, index) => saveCredentials(`${owner.owner_name}, ${owner.kitchen_name} (demo)`, owner.email, passwords[index]))
  ensureAdmin()
  return true
}

if (import.meta.main) {
  if (await createDemoData()) console.log(`Demo data is ready. The passwords are in ${credentialsFile}`)
  else {
    console.error('This database already has kitchen owners, so nothing was changed. Demo data is only for an empty database.')
    process.exitCode = 1
  }
  closeDatabase()
}
