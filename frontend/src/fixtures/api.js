// SAMPLE API for Stage 4 only. It answers like docs/API_CONTRACT.md, inside the browser. Stage 5 deletes this folder.
import { dishCosting, lineCost, salesTotals, suggestedPrice } from '@shared/costing.js'
import { addDays, closesAt, isClosed, mondayOf, sevenDays, todayInPakistan } from '@shared/dates.js'
import { nextStatuses, portionsReturned, statusNames, toCook } from '@shared/order-status.js'
import { plans } from '@shared/plans.js'
import * as rules from '@shared/schemas.js'
import { ApiError } from '../lib/api.js'
import { sampleData, samplePasswords } from './data.js'

const KEY = 'sample-data'
let data
const load = () => { data = JSON.parse(sessionStorage.getItem(KEY) ?? 'null') ?? sampleData() }
const fail = (status, code, message, fields) => { throw new ApiError({ status, code, message, fields }) }
const check = (schema, value) => {
  const result = schema.safeParse(value)
  return result.success ? result.data : fail(400, 'VALIDATION_FAILED', 'Please check the marked fields.', rules.fieldErrors(result.error))
}
const newId = () => { data.nextId += 1; return data.nextId }
const pick = (row, ...names) => Object.fromEntries(names.map((name) => [name, row[name]]))

const user = () => data.users.find((row) => row.id === data.session) ?? fail(401, 'NOT_LOGGED_IN', 'Please log in to continue.')
const only = (role) => (user().role === role ? user() : fail(403, 'NOT_ALLOWED', 'Your account cannot open this page.'))
const mine = () => data.kitchens.find((row) => row.owner_id === only('owner').id)
const kitchenView = ({ owner_id: _owner, ...kitchen }) => kitchen
const session = () => {
  const kitchen = data.kitchens.find((row) => row.owner_id === user().id)
  return { user: pick(user(), 'id', 'name', 'email', 'role'), kitchen: kitchen ? kitchenView(kitchen) : null }
}
const own = (rows, id, thing) => rows.find((row) => row.id === Number(id) && row.kitchen_id === mine().id) ?? fail(404, 'NOT_FOUND', `We could not find this ${thing}.`)

const recipeOf = (dish) => dish.recipe.map((row) => ({ ...row, ...pick(data.ingredients.find((item) => item.id === row.ingredient_id), 'name', 'unit', 'unit_price_paisa', 'is_hidden') }))
const costOf = (dish) => dishCosting(dish, recipeOf(dish))
const dishFields = ['id', 'name', 'category', 'description', 'price_paisa', 'portions_per_batch', 'packaging_cost_paisa', 'other_cost_paisa']
const dishRow = (dish) => ({ ...pick(dish, ...dishFields), costing: costOf(dish) })
const dishView = (dish) => ({
  ...dishRow(dish),
  recipe: recipeOf(dish).map((row) => ({ ingredient_id: row.ingredient_id, ingredient_name: row.name, unit: row.unit, unit_price_paisa: row.unit_price_paisa, quantity: row.quantity, line_cost_paisa: lineCost(row.quantity, row.unit_price_paisa), is_hidden: row.is_hidden })),
})
const activeDishes = (kitchen) => data.dishes.filter((dish) => dish.kitchen_id === kitchen.id && !dish.is_hidden)
const ingredientView = (item) => ({ ...pick(item, 'id', 'name', 'unit', 'unit_price_paisa'), dish_count: data.dishes.filter((dish) => !dish.is_hidden && dish.recipe.some((row) => row.ingredient_id === item.id)).length })
const nameTaken = (rows, name, id, thing) => rows.some((row) => !row.is_hidden && row.id !== Number(id) && row.kitchen_id === mine().id && row.name.toLowerCase() === name.toLowerCase())
  && fail(409, 'NAME_TAKEN', `You already have ${thing} with this name.`, { name: `You already have ${thing} with this name.` })

const rowsOf = (item) => data.orders.flatMap((order) => order.items.filter((row) => row.menu_item_id === item.id).map((row) => ({ ...row, status: order.status })))
const ordered = (item) => rowsOf(item).filter((row) => !portionsReturned.includes(row.status)).reduce((sum, row) => sum + row.quantity, 0)
const menuView = (item) => {
  const dish = data.dishes.find((row) => row.id === item.dish_id)
  return { id: item.id, dish_id: dish.id, dish_name: dish.name, category: dish.category, price_paisa: dish.price_paisa, is_hidden: dish.is_hidden, portion_limit: item.portion_limit, portions_ordered: ordered(item), portions_left: item.portion_limit - ordered(item) }
}
const notPast = (date) => date < todayInPakistan() && fail(409, 'DAY_PASSED', 'This day has passed, so its menu cannot change.')

const monthCount = (kitchen) => data.orders.filter((order) => order.kitchen_id === kitchen.id && todayInPakistan(new Date(order.created_at)).slice(0, 7) === todayInPakistan().slice(0, 7)).length
const isFull = (kitchen) => plans[kitchen.plan].order_limit !== null && monthCount(kitchen) >= plans[kitchen.plan].order_limit
const openKitchen = (slug) => data.kitchens.find((row) => row.slug === slug && row.is_active) ?? fail(404, 'KITCHEN_NOT_FOUND', 'This menu is not available. Please check the link with the kitchen.')
const money = (order) => {
  const subtotal_paisa = order.items.reduce((sum, row) => sum + row.quantity * row.saved_price_paisa, 0)
  return { subtotal_paisa, delivery_fee_paisa: order.delivery_fee_paisa, total_paisa: subtotal_paisa + order.delivery_fee_paisa }
}
const portions = (order) => order.items.reduce((sum, row) => sum + row.quantity, 0)
const trackingView = (order) => ({
  ...pick(order, 'tracking_code', 'status', 'payment_status', 'delivery_date', 'created_at'), ...money(order), can_cancel: order.status === 'new',
  items: order.items.map((row) => ({ dish_name: row.dish_name, quantity: row.quantity, price_paisa: row.saved_price_paisa, line_total_paisa: row.quantity * row.saved_price_paisa })),
  kitchen: pick(data.kitchens.find((row) => row.id === order.kitchen_id), 'name', 'slug', 'phone', 'menu_theme'),
})
const tracked = (code) => data.orders.find((order) => order.tracking_code === code) ?? fail(404, 'ORDER_NOT_FOUND', 'We could not find an order with this code. Please check the link.')
const orderRow = (order) => ({ ...pick(order, 'id', 'customer_name', 'phone', 'delivery_date', 'status', 'payment_status', 'created_at'), portions: portions(order), total_paisa: money(order).total_paisa, next_statuses: nextStatuses[order.status] })
const orderView = (order) => ({
  ...pick(order, 'id', 'tracking_code', 'customer_name', 'phone', 'address', 'delivery_date', 'status', 'payment_status', 'created_at'), ...money(order), next_statuses: nextStatuses[order.status],
  items: order.items.map((row) => ({ ...pick(row, 'id', 'dish_name', 'quantity', 'saved_price_paisa', 'saved_cost_paisa'), line_total_paisa: row.quantity * row.saved_price_paisa, profit_paisa: row.quantity * (row.saved_price_paisa - row.saved_cost_paisa) })),
})
const cookList = (orders) => {
  const dishes = new Map()
  for (const row of orders.filter((order) => toCook.includes(order.status)).flatMap((order) => order.items)) dishes.set(row.dish_name, (dishes.get(row.dish_name) ?? 0) + row.quantity)
  return [...dishes].map(([dish_name, count]) => ({ dish_name, portions: count })).toSorted((a, b) => b.portions - a.portions)
}
const count = (list) => list.reduce((sum, row) => sum + row.portions, 0)
const report = (week) => {
  const week_start = mondayOf(week ?? todayInPakistan())
  const week_end = addDays(week_start, 6)
  const orders = data.orders.filter((order) => order.kitchen_id === mine().id && order.status === 'delivered' && order.delivery_date >= week_start && order.delivery_date <= week_end)
  const rows = orders.flatMap((order) => order.items)
  const dishes = [...new Set(rows.map((row) => row.dish_id))].map((dish_id) => {
    const sold = rows.filter((row) => row.dish_id === dish_id)
    return { dish_id, dish_name: sold.at(-1).dish_name, ...salesTotals(sold) }
  }).toSorted((a, b) => b.profit_paisa - a.profit_paisa)
  return { week_start, week_end, totals: { orders_count: orders.length, ...salesTotals(rows) }, dishes: dishes.map((dish) => ({ ...dish, is_loss: dish.profit_paisa < 0 })) }
}
const adminKitchen = (kitchen) => {
  const owner = data.users.find((row) => row.id === kitchen.owner_id)
  return { ...pick(kitchen, 'id', 'name', 'slug', 'area', 'plan', 'is_active'), owner_name: owner.name, owner_email: owner.email, orders_count: data.orders.filter((order) => order.kitchen_id === kitchen.id).length }
}
const saveDish = (id, body) => {
  const values = check(rules.dishSchema, body)
  const old = id && own(data.dishes, id, 'dish')
  nameTaken(data.dishes, values.name, id, 'a dish')
  const limit = plans[mine().plan].dish_limit
  if (!old && limit !== null && activeDishes(mine()).length >= limit) fail(403, 'DISH_LIMIT_REACHED', 'The Free plan allows 10 active dishes. Upgrade to Pro or hide a dish.')
  const dish = Object.assign(old ?? { id: newId(), kitchen_id: mine().id, is_hidden: false }, values)
  if (!old) data.dishes.push(dish)
  return { dish: dishView(dish) }
}

// "METHOD /path/:id" and what it answers.
const routes = {
  'POST /auth/signup': ({ body }) => {
    const values = check(rules.signupSchema, body)
    if (data.users.some((row) => row.email === values.email)) fail(409, 'EMAIL_TAKEN', 'An account with this email already exists. Try logging in.', { email: 'An account with this email already exists. Try logging in.' })
    const owner = { id: newId(), name: values.owner_name, email: values.email, role: 'owner' }
    data.users.push(owner)
    data.kitchens.push({ id: newId(), owner_id: owner.id, name: values.kitchen_name, slug: values.kitchen_name.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'kitchen', phone: '', area: '', delivery_fee_paisa: 0, closing_time: '21:00', menu_theme: 'aubergine', plan: 'free', is_active: true })
    data.session = owner.id
    return session()
  },
  'POST /auth/login': ({ body }) => {
    const values = check(rules.loginSchema, body)
    if (samplePasswords[values.email] !== values.password) fail(401, 'WRONG_LOGIN', 'The email or password is wrong.')
    data.session = data.users.find((row) => row.email === values.email).id
    return session()
  },
  'POST /auth/logout': () => { data.session = null; return { result: 'logged_out' } },
  'GET /auth/me': session,

  'GET /public/kitchens/:id/menu': ({ id }) => {
    const kitchen = openKitchen(id)
    return {
      kitchen: pick(kitchen, 'name', 'slug', 'area', 'phone', 'delivery_fee_paisa', 'menu_theme'),
      ordering: isFull(kitchen) ? { is_open: false, reason: 'MONTH_LIMIT_REACHED' } : { is_open: true, reason: null },
      days: sevenDays(todayInPakistan()).map((date) => ({
        date, closes_at: closesAt(date, kitchen.closing_time), is_closed: isClosed(date, kitchen.closing_time),
        items: data.menu.filter((item) => item.kitchen_id === kitchen.id && item.menu_date === date).map(menuView).filter((item) => !item.is_hidden)
          .map((item) => ({ menu_item_id: item.id, dish_name: item.dish_name, category: item.category, description: data.dishes.find((dish) => dish.id === item.dish_id).description, price_paisa: item.price_paisa, portions_left: item.portions_left })),
      })),
    }
  },
  'POST /public/kitchens/:id/orders': ({ id, body }) => {
    const values = check(rules.orderSchema, body)
    const kitchen = openKitchen(id)
    if (isFull(kitchen)) fail(409, 'MONTH_LIMIT_REACHED', 'This kitchen is not taking more orders this month.')
    if (isClosed(values.delivery_date, kitchen.closing_time)) fail(409, 'DAY_CLOSED', 'Orders for this day are closed. Please pick another day.')
    const items = values.items.map((row, index) => {
      const item = data.menu.find((entry) => entry.id === row.menu_item_id && entry.menu_date === values.delivery_date) ?? fail(409, 'ITEM_NOT_AVAILABLE', "A dish in your order is no longer on this day's menu.")
      const left = menuView(item).portions_left
      const message = left === 0 ? 'This dish is sold out.' : `Only ${left} portions left.`
      if (row.quantity > left) fail(409, 'SOLD_OUT', message, { [`items.${index}.quantity`]: message })
      const dish = data.dishes.find((entry) => entry.id === item.dish_id)
      return { id: newId(), menu_item_id: item.id, dish_id: dish.id, dish_name: dish.name, quantity: row.quantity, saved_price_paisa: dish.price_paisa, saved_cost_paisa: costOf(dish).cost_paisa }
    })
    const order = { id: newId(), kitchen_id: kitchen.id, tracking_code: crypto.randomUUID().replaceAll('-', '').slice(0, 24), ...pick(values, 'customer_name', 'phone', 'address', 'delivery_date'), status: 'new', payment_status: 'unpaid', delivery_fee_paisa: kitchen.delivery_fee_paisa, created_at: new Date().toISOString(), items }
    data.orders.push(order)
    return { order: trackingView(order) }
  },
  'GET /public/orders/:id': ({ id }) => ({ order: trackingView(tracked(id)) }),
  'POST /public/orders/:id/cancel': ({ id }) => {
    const order = tracked(id)
    if (order.status !== 'new') fail(409, 'CANNOT_CANCEL', 'The kitchen has already answered this order. Please call them to change it.')
    order.status = 'cancelled'
    return { order: trackingView(order) }
  },
  'POST /public/contact': ({ body }) => { data.messages.unshift({ id: newId(), ...check(rules.contactSchema, body), created_at: new Date().toISOString() }); return { result: 'sent' } },

  'GET /ingredients': () => ({ ingredients: data.ingredients.filter((item) => item.kitchen_id === mine().id && !item.is_hidden).map(ingredientView).toSorted((a, b) => a.name.localeCompare(b.name)) }),
  'POST /ingredients': ({ body }) => {
    const values = check(rules.ingredientSchema, body)
    nameTaken(data.ingredients, values.name, null, 'an ingredient')
    const item = { id: newId(), kitchen_id: mine().id, is_hidden: false, ...values }
    data.ingredients.push(item)
    return { ingredient: ingredientView(item) }
  },
  'PUT /ingredients/:id': ({ id, body }) => {
    const item = own(data.ingredients, id, 'ingredient')
    const values = check(rules.ingredientSchema, body)
    nameTaken(data.ingredients, values.name, id, 'an ingredient')
    if (values.unit !== item.unit && ingredientView(item).dish_count > 0) fail(409, 'UNIT_IN_USE', 'A recipe uses this unit. Add a new ingredient instead.', { unit: 'A recipe uses this unit. Add a new ingredient instead.' })
    return { ingredient: ingredientView(Object.assign(item, values)) }
  },
  'DELETE /ingredients/:id': ({ id }) => {
    const item = own(data.ingredients, id, 'ingredient')
    item.is_hidden = true
    return { result: ingredientView(item).dish_count > 0 ? 'hidden' : 'deleted' }
  },

  'GET /dishes': () => ({ dishes: activeDishes(mine()).map(dishRow), active_count: activeDishes(mine()).length, dish_limit: plans[mine().plan].dish_limit }),
  'POST /dishes': ({ body }) => saveDish(null, body),
  'GET /dishes/:id': ({ id }) => ({ dish: dishView(own(data.dishes, id, 'dish')) }),
  'PUT /dishes/:id': ({ id, body }) => saveDish(id, body),
  'DELETE /dishes/:id': ({ id }) => { own(data.dishes, id, 'dish').is_hidden = true; return { result: 'hidden' } },
  'GET /dishes/:id/suggested-price': ({ id, query }) => {
    const { margin } = check(rules.marginSchema, { margin: Number(query.margin) })
    const { cost_paisa } = costOf(own(data.dishes, id, 'dish'))
    return { margin_percent: margin, cost_paisa, suggested_price_paisa: suggestedPrice(cost_paisa, margin) }
  },

  'GET /menu': ({ query }) => {
    const { week = todayInPakistan() } = check(rules.weekSchema, query)
    const kitchen = mine()
    return {
      week_start: mondayOf(week), week_end: addDays(mondayOf(week), 6), share_path: `/k/${kitchen.slug}`,
      days: sevenDays(mondayOf(week)).map((date) => ({ date, is_past: date < todayInPakistan(), closes_at: closesAt(date, kitchen.closing_time), is_closed: isClosed(date, kitchen.closing_time), items: data.menu.filter((item) => item.kitchen_id === kitchen.id && item.menu_date === date).map(menuView) })),
    }
  },
  'POST /menu': ({ body }) => {
    const values = check(rules.menuItemSchema, body)
    own(data.dishes, values.dish_id, 'dish')
    notPast(values.menu_date)
    if (data.menu.some((item) => item.dish_id === values.dish_id && item.menu_date === values.menu_date)) fail(409, 'ALREADY_ON_MENU', 'This dish is already on this day. Change its limit instead.')
    const item = { id: newId(), kitchen_id: mine().id, ...values }
    data.menu.push(item)
    return { menu_item: menuView(item) }
  },
  'PUT /menu/:id': ({ id, body }) => {
    const item = own(data.menu, id, 'menu dish')
    const { portion_limit } = check(rules.limitSchema, body)
    notPast(item.menu_date)
    const message = `Customers already ordered ${ordered(item)} portions. The limit cannot be lower.`
    if (portion_limit < ordered(item)) fail(409, 'LIMIT_TOO_LOW', message, { portion_limit: message })
    item.portion_limit = portion_limit
    return { menu_item: menuView(item) }
  },
  'DELETE /menu/:id': ({ id }) => {
    const item = own(data.menu, id, 'menu dish')
    notPast(item.menu_date)
    if (rowsOf(item).length > 0) fail(409, 'HAS_ORDERS', 'This dish has orders. Lower its limit to stop new ones.')
    data.menu = data.menu.filter((other) => other !== item)
    return { result: 'deleted' }
  },
  'POST /menu/copy-last-week': ({ body }) => {
    const week_start = mondayOf(check(rules.weekSchema, body).week ?? todayInPakistan())
    const old = data.menu.filter((item) => item.kitchen_id === mine().id && item.menu_date >= addDays(week_start, -7) && item.menu_date < week_start)
    if (old.length === 0) fail(409, 'NOTHING_TO_COPY', "Last week's menu is empty.")
    const skipped = []
    for (const item of old) {
      const date = addDays(item.menu_date, 7)
      const dish = data.dishes.find((row) => row.id === item.dish_id)
      const reason = date < todayInPakistan() ? 'day_passed' : dish.is_hidden ? 'hidden' : data.menu.some((other) => other.dish_id === dish.id && other.menu_date === date) ? 'already_there' : null
      if (reason) skipped.push({ dish_name: dish.name, date, reason })
      else data.menu.push({ ...item, id: newId(), menu_date: date })
    }
    return { week_start, copied_count: old.length - skipped.length, skipped }
  },

  'GET /orders': ({ query }) => {
    const { date, status } = check(rules.orderFilterSchema, query)
    const inDays = data.orders.filter((order) => order.kitchen_id === mine().id && (date ? order.delivery_date === date : order.delivery_date >= todayInPakistan()))
    const days = [...new Set(inDays.map((order) => order.delivery_date))].toSorted().map((day) => { const dishes = cookList(inDays.filter((order) => order.delivery_date === day)); return { date: day, portions_to_cook: count(dishes), dishes } })
    return { days: days.filter((day) => day.portions_to_cook > 0), orders: inDays.filter((order) => !status || order.status === status).map(orderRow).toSorted((a, b) => (b.status === 'new') - (a.status === 'new') || a.delivery_date.localeCompare(b.delivery_date) || a.id - b.id) }
  },
  'GET /orders/:id': ({ id }) => ({ order: orderView(own(data.orders, id, 'order')) }),
  'PATCH /orders/:id/status': ({ id, body }) => {
    const order = own(data.orders, id, 'order')
    const { status } = check(rules.statusSchema, body)
    if (!nextStatuses[order.status].includes(status)) fail(409, 'STATUS_NOT_ALLOWED', `This order is ${statusNames[order.status]}.`)
    order.status = status
    return { order: orderView(order) }
  },
  'PATCH /orders/:id/payment': ({ id, body }) => ({ order: orderView(Object.assign(own(data.orders, id, 'order'), check(rules.paymentSchema, body))) }),

  'GET /reports/dashboard': () => {
    const orders = data.orders.filter((order) => order.kitchen_id === mine().id)
    const now = orders.filter((order) => order.delivery_date === todayInPakistan())
    const { week_start, week_end, totals, dishes } = report()
    return {
      today: todayInPakistan(), today_orders_count: now.filter((order) => !portionsReturned.includes(order.status)).length, portions_to_cook: count(cookList(now)), dishes_to_cook: cookList(now),
      new_orders: orders.filter((order) => order.status === 'new').map((order) => pick(orderRow(order), 'id', 'customer_name', 'delivery_date', 'portions', 'total_paisa')),
      week: { week_start, week_end, ...totals }, best_dish: dishes[0] ? pick(dishes[0], 'dish_id', 'dish_name', 'profit_paisa') : null,
    }
  },
  'GET /reports/weekly': ({ query }) => report(check(rules.weekSchema, query).week),
  'GET /reports/weekly.csv': ({ query }) => (plans[mine().plan].has_csv ? `Dish,Profit\n${report(query.week).dishes.map((dish) => `${dish.dish_name},${dish.profit_paisa / 100}`).join('\n')}` : fail(403, 'PRO_ONLY', 'CSV download is part of the Pro plan.')),

  'GET /kitchen': () => ({ kitchen: kitchenView(mine()), usage: { active_dishes: activeDishes(mine()).length, dish_limit: plans[mine().plan].dish_limit, orders_this_month: monthCount(mine()), order_limit: plans[mine().plan].order_limit } }),
  'PUT /kitchen': ({ body }) => ({ kitchen: kitchenView(Object.assign(mine(), check(rules.kitchenSchema, body))) }),
  'POST /kitchen/demo-upgrade': ({ body }) => ({ kitchen: kitchenView(Object.assign(mine(), check(rules.planSchema, body))) }),

  'GET /admin/overview': () => {
    only('admin')
    const active = data.kitchens.filter((row) => row.is_active).length
    const pro = data.kitchens.filter((row) => row.plan === 'pro').length
    return { kitchens: { total: data.kitchens.length, active, switched_off: data.kitchens.length - active }, plans: { free: data.kitchens.length - pro, pro }, orders: { total: data.orders.length, this_month: data.kitchens.reduce((sum, row) => sum + monthCount(row), 0) } }
  },
  'GET /admin/messages': () => { only('admin'); return { messages: data.messages } },
  'GET /admin/kitchens': ({ query }) => {
    only('admin')
    const word = (check(rules.searchSchema, query).search ?? '').toLowerCase()
    return { kitchens: data.kitchens.map(adminKitchen).filter((row) => [row.name, row.area, row.owner_name, row.owner_email].some((text) => text.toLowerCase().includes(word))) }
  },
  'PATCH /admin/kitchens/:id/active': ({ id, body }) => {
    only('admin')
    const kitchen = data.kitchens.find((row) => row.id === Number(id)) ?? fail(404, 'NOT_FOUND', 'We could not find this kitchen.')
    return { kitchen: adminKitchen(Object.assign(kitchen, check(rules.activeSchema, body))) }
  },
}

const table = Object.entries(routes).map(([key, answer]) => {
  const [method, path] = key.split(' ')
  return { method, answer, pattern: new RegExp(`^${path.replaceAll('.', '\\.').replace(':id', '([^/]+)')}$`), fixed: !path.includes(':id') }
}).toSorted((a, b) => b.fixed - a.fixed)

export async function sampleApi(method, address, body) {
  // Tests and screenshots set this to see the loading and error states.
  const mode = sessionStorage.getItem('sample-mode')
  if (mode === 'loading') return new Promise(() => {})
  if (mode === 'error' && !address.startsWith('/auth')) fail(500, 'SERVER_ERROR', 'Something went wrong on our side. Please try again.')
  await new Promise((done) => { setTimeout(done, 80) })
  const [path, search] = address.split('?')
  const route = table.find((row) => row.method === method && row.pattern.test(path)) ?? fail(404, 'NOT_FOUND', 'This address does not exist.')
  load()
  const result = route.answer({ id: decodeURIComponent(path.match(route.pattern)[1] ?? ''), query: Object.fromEntries(new URLSearchParams(search)), body: structuredClone(body) })
  sessionStorage.setItem(KEY, JSON.stringify(data))
  return structuredClone(result)
}
