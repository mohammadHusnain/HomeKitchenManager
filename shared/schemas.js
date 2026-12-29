// The rules for every form and API, used twice: the page checks them for quick help,
// and the backend checks them again because a browser can be bypassed.
import { z } from 'zod'
import { isRealDate } from './dates.js'
import { dishPhotos } from './photos.js'
import { deliveryStatuses } from './delivery.js'
import { cities, deliveryDistances, isArea, isPlace } from './places.js'

// Zod can build faster checks with eval, which our security headers forbid. These checks are small, so it is not needed.
z.config({ jitless: true })

export const units = ['kg', 'gram', 'litre', 'ml', 'piece', 'dozen', 'pack']
export const categoryNames = ['rice', 'curry', 'barbecue', 'bread', 'sweets', 'drinks']
const themeNames = ['aubergine', 'coriander', 'indigo', 'brick', 'teal', 'charcoal']
const HIGHEST_AMOUNT = 100_000_000

// Some characters cannot be seen, such as a pasted zero-width space. A name needs at least one that can.
const visible = /[\p{L}\p{N}\p{P}\p{S}]/u
const text = (longest, missing) => z.string({ error: missing }).trim().regex(visible, missing).max(longest, `Use ${longest} characters or fewer.`)
const optionalText = (longest) => z.string({ error: 'Enter text.' }).trim().max(longest, `Use ${longest} characters or fewer.`)
const name = (missing = 'Enter a name.') => text(80, missing)
const email = z.string({ error: 'Enter your email.' }).trim().toLowerCase().min(1, 'Enter your email.').max(254, 'This email is too long.')
  .pipe(z.email('Enter a valid email, such as name@example.com.'))
const wholeNumber = (lowest, highest, message) => z.int({ error: message }).min(lowest, message).max(highest, message)
const id = (message) => wholeNumber(1, Number.MAX_SAFE_INTEGER, message)
const oneOf = (values, message) => z.enum(values, { error: message })

const amount = 'Enter an amount, such as 250.'
const money = z.int({ error: amount }).min(0, 'Enter 0 or more.').max(HIGHEST_AMOUNT, 'Enter Rs 1,000,000 or less.')
const bytes = (value) => new TextEncoder().encode(value).length

const phoneMessage = 'Enter a mobile number, such as 03001234567.'
const phone = z.string({ error: phoneMessage }).transform((value) => value.replace(/[\s-]/g, ''))
  .pipe(z.string().regex(/^(03|\+923)\d{9}$/, phoneMessage))
  .transform((value) => value.replace(/^0/, '+92'))

const date = z.string({ error: 'Choose a date.' }).refine(isRealDate, 'Choose a real date.')

const area = z.string({ error: 'Choose your area.' }).refine(isArea, 'Choose your area.')
const place = z.string().refine((value) => value === '' || isPlace(value), 'Choose a place from the list.').default('')

const noRepeats = (rows, key, message, context) => {
  rows.forEach((row, index) => {
    if (rows.findIndex((other) => other[key] === row[key]) < index) context.addIssue({ code: 'custom', message, path: [index, key] })
  })
}

// Accounts
// bcrypt ignores everything after 72 bytes, so a longer password would give false safety.
const newPassword = z.string({ error: 'Choose a password.' }).refine((value) => bytes(value) >= 8, 'Use at least 8 characters.').refine((value) => bytes(value) <= 72, 'Use 72 characters or fewer.')
export const signupSchema = z.object({
  owner_name: name('Enter your name.'),
  kitchen_name: name('Enter a name for your kitchen.'),
  place: area,
  email,
  password: newPassword,
})
const twice = { password: newPassword, password_again: z.string({ error: 'Type the password again.' }) }
const isSame = [(values) => values.password === values.password_again, { path: ['password_again'], message: 'The two passwords are different.' }]
const linkToken = z.string({ error: 'This link is not complete.' }).min(1, 'This link is not complete.').max(200, 'This link is not complete.')
export const registerSchema = z.object({ name: name('Enter your name.'), email, ...twice }).refine(...isSame)
export const emailSchema = z.object({ email })
export const linkSchema = z.object({ token: linkToken })
export const resetSchema = z.object({ token: linkToken, ...twice }).refine(...isSame)
export const passwordSchema = z.object({ old_password: z.string({ error: 'Enter your password.' }).min(1, 'Enter your password.').max(200, 'This password is too long.'), ...twice }).refine(...isSame)
export const loginSchema = z.object({
  email: z.string({ error: 'Enter your email.' }).trim().toLowerCase().min(1, 'Enter your email.').max(254, 'This email is too long.'),
  password: z.string({ error: 'Enter your password.' }).min(1, 'Enter your password.').max(200, 'This password is too long.'),
})

// Kitchen
export const kitchenSchema = z.object({
  name: name('Enter a name for your kitchen.'),
  phone: z.union([z.literal(''), phone], { error: phoneMessage }),
  place: area,
  address: optionalText(200).default(''),
  delivery_km: z.literal(deliveryDistances, { error: 'Choose a distance from the list.' }),
  delivery_fee_paisa: money,
  closing_time: z.string({ error: 'Choose a time.' }).regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Choose a time.'),
  menu_theme: oneOf(themeNames, 'Choose one of the six colors.'),
})
export const planSchema = z.object({ plan: oneOf(['free', 'pro'], 'Choose Free or Pro.') })

// Ingredients and dishes
export const ingredientSchema = z.object({
  name: name('Enter the ingredient.'),
  unit: oneOf(units, 'Choose a unit.'),
  unit_price_paisa: money,
})
const quantityMessage = 'Enter a quantity above 0, such as 1.5.'
const recipeRow = z.object({
  ingredient_id: id('Choose an ingredient.'),
  quantity: z.number({ error: quantityMessage }).min(0.001, quantityMessage).max(100_000, 'Enter 100,000 or less.')
    .refine((value) => Math.abs(value * 1000 - Math.round(value * 1000)) < 1e-6, 'Use at most 3 decimal places.'),
})
const libraryPhotos = new Set(['', ...dishPhotos.map((photo) => photo.name)])
// The name that the backend gave to an uploaded photo.
const uploadedPhoto = /^upload-\d{1,15}-[\w-]{20,64}\.(webp|jpg|png)$/
export const dishSchema = z.object({
  name: name('Enter the dish.'),
  category: oneOf(categoryNames, 'Choose a category.'),
  description: optionalText(300),
  // An empty name means no photo. The page then shows the drawing of the category.
  photo: z.string({ error: 'Choose a photo from the list.' }).refine((value) => libraryPhotos.has(value) || uploadedPhoto.test(value), 'Choose a photo from the list.').default(''),
  price_paisa: money.min(1, 'Enter a price above 0.'),
  portions_per_batch: wholeNumber(1, 1000, 'Enter a whole number from 1 to 1,000.'),
  packaging_cost_paisa: money,
  other_cost_paisa: money,
  recipe: z.array(recipeRow, { error: 'Add at least one ingredient.' }).min(1, 'Add at least one ingredient.').max(50, 'Use 50 ingredients or fewer.')
    .superRefine((rows, context) => noRepeats(rows, 'ingredient_id', 'This ingredient is already in the recipe.', context)),
})
const marginMessage = 'Enter a whole number from 1 to 90.'
export const marginSchema = z.object({ margin: wholeNumber(1, 90, marginMessage) })

// Weekly menu
export const weekSchema = z.object({ week: date.optional() })
const limitMessage = 'Enter a whole number from 1 to 1,000.'
export const menuItemSchema = z.object({ dish_id: id('Choose a dish.'), menu_date: date, portion_limit: wholeNumber(1, 1000, limitMessage) })
export const limitSchema = z.object({ portion_limit: wholeNumber(0, 1000, 'Enter a whole number from 0 to 1,000.') })

// Orders
const customerSchema = z.object({
  customer_name: name('Enter your name.'),
  phone,
  place: area,
  address: z.string({ error: 'Enter your address.' }).trim().min(5, 'Enter your full address.').max(300, 'Use 300 characters or fewer.'),
})
export const orderSchema = customerSchema.extend({
  delivery_date: date,
  items: z.array(z.object({ menu_item_id: id('Choose a dish.'), quantity: wholeNumber(1, 100, 'Enter 1 to 100 portions.') }), { error: 'Choose at least one dish.' })
    .min(1, 'Choose at least one dish.').max(30, 'Choose 30 dishes or fewer.')
    .superRefine((rows, context) => noRepeats(rows, 'menu_item_id', 'This dish is already in the order.', context)),
})
const statuses = ['new', 'accepted', 'cooking', 'ready', 'on_the_way', 'delivered', 'rejected', 'cancelled', 'failed', 'returned']
const reason = optionalText(300).default('')
export const orderFilterSchema = z.object({ date: date.optional(), status: oneOf(statuses, 'Choose a status.').optional() })
export const statusSchema = z.object({ status: oneOf(statuses.slice(1), 'Choose a status.'), reason })
export const paymentSchema = z.object({ payment_status: oneOf(['paid', 'unpaid'], 'Choose paid or unpaid.') })

// Contact and admin
export const contactSchema = z.object({
  name: name('Enter your name.'),
  email,
  message: z.string({ error: 'Write a message.' }).trim().min(10, 'Write at least 10 characters.').max(2000, 'Use 2,000 characters or fewer.'),
})
export const searchSchema = z.object({ search: optionalText(80).optional() })
export const activeSchema = z.object({ is_active: z.boolean({ error: 'Choose on or off.' }) })

// The customer portal
const yesOrNo = z.boolean({ error: 'Choose yes or no.' })
export const profileSchema = z.object({ name: name('Enter your name.'), phone: z.union([z.literal(''), phone], { error: phoneMessage }) })
export const addressSchema = z.object({ label: text(40, 'Give this address a name, such as Home.'), place: area, address: customerSchema.shape.address, is_default: yesOrNo.default(false) })
export const cartItemSchema = z.object({ menu_item_id: id('Choose a dish.'), quantity: wholeNumber(1, 100, 'Enter 1 to 100 portions.') })
export const cartSchema = z.object({ quantity: wholeNumber(1, 100, 'Enter 1 to 100 portions.') })
export const checkoutSchema = customerSchema.extend({ instructions: optionalText(300).default(''), seen_total_paisa: wholeNumber(0, Number.MAX_SAFE_INTEGER, 'The total is missing.'), save_address: yesOrNo.default(false) })
const dishOrders = ['soonest', 'popular', 'newest', 'cheapest', 'dearest']
// Everything in an address is text, so numbers are read from it.
const pageNumber = (message) => z.string().regex(/^\d{1,9}$/, message).transform(Number).pipe(z.int().min(1, message))
export const browseSchema = z.object({
  search: optionalText(80).default(''), category: oneOf(categoryNames, 'Choose a category.').optional(), date: date.optional(),
  kitchen: z.string().max(100).optional(), place, sort: oneOf(dishOrders, 'Choose an order.').default('soonest'), page: pageNumber('Choose a page.').default(1),
})
export const placeSchema = z.object({ place })
export const beforeSchema = z.object({ before: pageNumber('Choose a place in the list.').optional() })
export const customerOrdersSchema = beforeSchema.extend({ state: oneOf(['open', 'finished'], 'Choose open or finished.').optional() })

// Messages
export const kitchensSchema = z.object({ search: optionalText(80).default(''), place, page: pageNumber('Choose a page.').default(1) })
export const conversationSchema = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('support') }),
  z.object({ kind: z.literal('kitchen'), kitchen_slug: z.string({ error: 'Choose a kitchen.' }).max(100, 'Choose a kitchen.') }),
  // About one order: the customer and the kitchen, or one of them and the rider.
  ...['order', 'customer_rider', 'kitchen_rider'].map((kind) => z.object({ kind: z.literal(kind), order_reference: z.string({ error: 'Choose an order.' }).max(20, 'Choose an order.') })),
], { error: 'Choose support, a kitchen or an order.' })
export const messageSchema = z.object({
  body: text(2000, 'Write a message.'),
  client_id: z.string({ error: 'The message has no id.' }).regex(/^[\w-]{8,64}$/, 'The message has no id.'),
})
export const conversationIdSchema = z.object({ conversation_id: id('Choose a conversation.') })
export const readSchema = z.object({ message_id: id('Choose a message.') })

// Riders and deliveries
const states = ['available', 'busy', 'offline']
export const stateSchema = z.object({ state: oneOf(states, 'Choose available, busy or offline.') })
export const moveSchema = z.object({ status: oneOf(deliveryStatuses, 'Choose a step.'), reason })
export const riderListSchema = z.object({ state: oneOf(['requests', 'active', 'completed', 'cancelled'], 'Choose a list.').default('active') })
const position = (furthest) => z.number({ error: 'The place is not complete.' }).min(-furthest, 'This place does not exist.').max(furthest, 'This place does not exist.')
export const locationSchema = z.object({ lat: position(90), lng: position(180), accuracy_m: z.number({ error: 'The place is not complete.' }).min(0).max(100_000).transform(Math.round) })
const city = oneOf(cities.map((row) => row.id), 'Choose a city.')
export const riderSchema = z.object({
  name: name('Enter the name of the rider.'), phone: z.union([z.literal(''), phone], { error: phoneMessage }), city, swaps: yesOrNo.default(false),
  state: stateSchema.shape.state, capacity: wholeNumber(1, 10, 'Enter a whole number from 1 to 10.'), is_active: yesOrNo,
})
export const deliveryFilterSchema = z.object({ state: oneOf(['waiting', 'running', 'problems', 'finished'], 'Choose a list.').default('running'), city: z.union([z.literal(''), city]).default('') })
export const assignSchema = z.object({ rider_id: id('Choose a rider.'), reason })

/** Turns Zod's result into { field: 'message' }, with one message for each field. */
export function fieldErrors(error) {
  const fields = {}
  for (const issue of error.issues) fields[issue.path.join('.')] ??= issue.message
  return fields
}
