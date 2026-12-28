// Creates two fictional kitchens, twenty dishes and four weeks of orders: npm run demo-data
// It uses the same services as the website and moves the clock from day to day, so every rule applies.
import { addDays, mondayOf } from '../../shared/dates.js'
import { closeDatabase, transaction } from './db/connection.js'
import { findKitchenOfOwner, markAsDemo, setPlan, updateKitchen } from './db/kitchens.js'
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

// Prices are in rupees here and are examples, not market prices. Both kitchens are marked as demo kitchens.
const dish = (name, photo, category, description, price, portions, packaging, other, recipe) => ({ name, photo, category, description, price, portions, packaging, other, recipe })
const kitchens = [
  {
    owner: { owner_name: 'Ayesha Khan', kitchen_name: "Ayesha's Kitchen", email: 'ayesha@example.com' },
    settings: { name: "Ayesha's Kitchen", phone: '+923001234567', area: 'Gulberg, Lahore', delivery_fee_paisa: 10000, closing_time: '21:00', menu_theme: 'coriander' },
    plan: 'free',
    ingredients: {
      Chicken: ['kg', 650], Rice: ['kg', 350], 'Cooking oil': ['litre', 550], 'Vegetables and yogurt': ['kg', 200], 'Spice mix': ['pack', 110], Beef: ['kg', 1200], Lentils: ['kg', 380],
      Chickpeas: ['kg', 420], Milk: ['litre', 220], Paneer: ['kg', 1400], Spinach: ['kg', 120], Potatoes: ['kg', 100], Flour: ['kg', 140], Carrots: ['kg', 90], Tea: ['pack', 90],
    },
    // Masala chai costs more than it earns on purpose, so the website's warning can be seen.
    dishes: [
      dish('Chicken biryani', 'chicken-biryani', 'rice', 'Served with raita.', 400, 10, 20, 15, { Chicken: 2, Rice: 1.5, 'Cooking oil': 0.3, 'Vegetables and yogurt': 1, 'Spice mix': 1 }),
      dish('Masala chai', 'masala-chai', 'drinks', 'Strong milk tea with cardamom.', 50, 5, 12, 5, { Milk: 0.8, Tea: 0.5 }),
      dish('Beef pulao', 'beef-pulao', 'rice', 'Rice cooked in beef stock.', 450, 10, 20, 15, { Beef: 1.5, Rice: 1.5, 'Cooking oil': 0.25, 'Spice mix': 0.5 }),
      dish('Chicken karahi', 'chicken-karahi', 'curry', 'Tomatoes, ginger and green chillies.', 480, 8, 25, 20, { Chicken: 2, 'Cooking oil': 0.3, 'Vegetables and yogurt': 1.5, 'Spice mix': 0.5 }),
      dish('Beef nihari', 'beef-nihari', 'curry', 'Slow cooked overnight.', 550, 8, 25, 30, { Beef: 2, 'Cooking oil': 0.25, 'Spice mix': 1 }),
      dish('Daal tadka', 'dal-tadka', 'curry', 'Yellow lentils with a garlic tarka.', 250, 8, 20, 10, { Lentils: 1, 'Cooking oil': 0.15, 'Spice mix': 0.5 }),
      dish('Chana masala', 'chana-masala', 'curry', 'Chickpeas in a spiced tomato sauce.', 220, 8, 20, 10, { Chickpeas: 1, 'Cooking oil': 0.15, 'Vegetables and yogurt': 0.5, 'Spice mix': 0.5 }),
      dish('Palak paneer', 'palak-paneer', 'curry', 'Spinach with fried paneer.', 380, 6, 20, 12, { Paneer: 0.6, Spinach: 1.5, 'Cooking oil': 0.15, 'Spice mix': 0.5 }),
      dish('Aloo paratha', 'aloo-paratha', 'bread', 'Filled with spiced potato.', 120, 10, 8, 6, { Flour: 1, Potatoes: 1, 'Cooking oil': 0.3 }),
      dish('Gajar halwa', 'gajar-halwa', 'sweets', 'Carrots cooked in milk, with almonds.', 200, 8, 15, 12, { Carrots: 2, Milk: 1.5, 'Cooking oil': 0.2 }),
    ],
    // Every day has the first dishes, and some of the others in turn.
    dailyDishes: 2, otherDishes: 3,
    // Stays below the 50 orders a month of the Free plan.
    ordersOn: (day) => (day % 4 === 0 ? 2 : 1),
  },
  {
    owner: { owner_name: 'Bilal Ahmed', kitchen_name: "Bilal's Grill", email: 'bilal@example.com' },
    settings: { name: "Bilal's Grill", phone: '+923011234567', area: 'Johar Town, Lahore', delivery_fee_paisa: 15000, closing_time: '20:00', menu_theme: 'brick' },
    plan: 'pro',
    ingredients: {
      Chicken: ['kg', 650], Beef: ['kg', 1200], Flour: ['kg', 140], Yogurt: ['kg', 240], Butter: ['kg', 1600], 'Tikka spices': ['pack', 120], Lemons: ['dozen', 180], Mangoes: ['kg', 260],
      Sugar: ['kg', 160], Milk: ['litre', 220], 'Cooking oil': ['litre', 550], Charcoal: ['kg', 180],
    },
    dishes: [
      dish('Chicken tikka', 'chicken-tikka', 'barbecue', 'Grilled over charcoal.', 380, 8, 20, 15, { Chicken: 2, Yogurt: 0.5, 'Tikka spices': 1, Charcoal: 1 }),
      dish('Roghni naan', 'tandoori-naan', 'bread', 'Soft and straight from the tandoor.', 60, 12, 3, 5, { Flour: 1.5, Yogurt: 0.25 }),
      dish('Seekh kebab', 'seekh-kebab', 'barbecue', 'Four spiced kebabs with salad.', 420, 8, 20, 15, { Beef: 1.4, 'Tikka spices': 1, Charcoal: 1 }),
      dish('Mixed grill', 'mixed-grill', 'barbecue', 'Tikka, kebab and wings for two.', 1100, 5, 45, 30, { Chicken: 2, Beef: 1.2, Yogurt: 0.5, 'Tikka spices': 1, Charcoal: 1.5 }),
      dish('Mint lemonade', 'mint-lemonade', 'drinks', 'Fresh lemon and mint.', 120, 6, 18, 4, { Lemons: 1, Sugar: 0.3 }),
      dish('Butter chicken', 'butter-chicken', 'curry', 'Mild, with butter and cream.', 520, 8, 25, 18, { Chicken: 1.8, Butter: 0.4, Yogurt: 0.5, 'Tikka spices': 0.5 }),
      dish('Lachha paratha', 'lachha-paratha', 'bread', 'Many thin layers, fried in butter.', 90, 10, 4, 6, { Flour: 1.2, Butter: 0.15 }),
      dish('Mango lassi', 'mango-lassi', 'drinks', 'Thick yogurt with ripe mango.', 180, 6, 18, 4, { Mangoes: 1, Yogurt: 1, Sugar: 0.15 }),
      dish('Jalebi', 'jalebi', 'sweets', 'Crisp and still warm.', 160, 8, 12, 10, { Flour: 0.6, Sugar: 0.8, 'Cooking oil': 0.5 }),
      dish('Gulab jamun', 'gulab-jamun', 'sweets', 'Two pieces, filled with cream.', 150, 10, 12, 10, { Milk: 1.5, Flour: 0.3, Sugar: 0.6, 'Cooking oil': 0.4 }),
    ],
    dailyDishes: 3, otherDishes: 3,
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
  markAsDemo(id)
  const kitchen = findKitchenOfOwner(owner.id)
  const ids = Object.fromEntries(Object.entries(plan.ingredients).map(([name, [unit, price]]) => [name, ingredients.add(kitchen, { name, unit, unit_price_paisa: paisa(price) }).id]))
  const dishIds = plan.dishes.map((row) => dishes.add(kitchen, {
    name: row.name, category: row.category, description: row.description, photo: row.photo, price_paisa: paisa(row.price), portions_per_batch: row.portions,
    packaging_cost_paisa: paisa(row.packaging), other_cost_paisa: paisa(row.other),
    recipe: Object.entries(row.recipe).map(([name, quantity]) => ({ ingredient_id: ids[name], quantity })),
  }).id)
  return { kitchen, dishIds }
}

/** Fills one day and returns its menu dishes. */
function planDay({ kitchen, dishIds }, { dailyDishes, otherDishes }, date, day) {
  const others = dishIds.slice(dailyDishes)
  const inTurn = Array.from({ length: otherDishes }, (_, index) => others[(day * otherDishes + index) % others.length])
  return [...dishIds.slice(0, dailyDishes), ...inTurn].map((dish_id, index) => menu.add(kitchen, { dish_id, menu_date: date, portion_limit: [20, 30][index] ?? 15 }))
}

function order({ kitchen }, date, items, number) {
  const main = { menu_item_id: items[[0, 2, 0, 3, 4][number % 5]].id, quantity: 2 + (number % 4) }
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
