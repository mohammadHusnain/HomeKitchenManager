import { describe, expect, test } from 'vitest'
import { dishSchema, fieldErrors, kitchenSchema, orderSchema, signupSchema } from '../../shared/schemas.js'

const errorsOf = (schema, value) => {
  const result = schema.safeParse(value)
  return result.success ? {} : fieldErrors(result.error)
}
const customer = { customer_name: 'Bilal', phone: '0300 123-4567', place: 'shahkot/shahkot-city', address: 'House 12, Lahore', delivery_date: '2026-12-29', items: [{ menu_item_id: 1, quantity: 2 }] }

describe('Form rules', () => {
  test('phones are saved in one format', () => {
    expect(orderSchema.parse(customer).phone).toBe('+923001234567')
    expect(orderSchema.parse({ ...customer, phone: '+923001234567' }).phone).toBe('+923001234567')
    for (const phone of ['', '0300123456', '04001234567', '+9230012345678', 'abc']) expect(errorsOf(orderSchema, { ...customer, phone })).toHaveProperty('phone')
  })

  test('a password is 8 to 72 bytes', () => {
    const account = { owner_name: 'Ayesha', kitchen_name: 'K', place: 'shahkot/shahkot-city', email: ' AYESHA@Example.com ', password: '12345678' }
    expect(signupSchema.parse(account).email).toBe('ayesha@example.com')
    expect(errorsOf(signupSchema, { ...account, password: '1234567' })).toHaveProperty('password')
    expect(errorsOf(signupSchema, { ...account, password: 'a'.repeat(73) })).toHaveProperty('password')
    expect(errorsOf(signupSchema, { ...account, password: 'پ'.repeat(37) })).toHaveProperty('password')
  })

  test('impossible dates, empty orders and repeated dishes are refused', () => {
    expect(errorsOf(orderSchema, { ...customer, delivery_date: '2026-02-30' })).toHaveProperty('delivery_date')
    expect(errorsOf(orderSchema, { ...customer, items: [] })).toHaveProperty('items')
    expect(errorsOf(orderSchema, { ...customer, items: [customer.items[0], customer.items[0]] })).toEqual({ 'items.1.menu_item_id': 'This dish is already in the order.' })
    for (const quantity of [0, -1, 1.5, 101, '2']) expect(errorsOf(orderSchema, { ...customer, items: [{ menu_item_id: 1, quantity }] })).toHaveProperty(['items.0.quantity'])
  })

  test('a dish names every wrong field', () => {
    const errors = errorsOf(dishSchema, { name: ' ', category: 'soup', description: '', price_paisa: 0, portions_per_batch: 0, packaging_cost_paisa: NaN, other_cost_paisa: -1, recipe: [{ ingredient_id: 1, quantity: 0.0001 }] })
    expect(Object.keys(errors).sort()).toEqual(['category', 'name', 'other_cost_paisa', 'packaging_cost_paisa', 'portions_per_batch', 'price_paisa', 'recipe.0.quantity'])
  })

  test('kitchen settings allow an empty phone, only real times and only the six colors', () => {
    const kitchen = { name: 'K', phone: '', place: 'shahkot/shahkot-city', delivery_km: 10, delivery_fee_paisa: 0, closing_time: '21:00', menu_theme: 'teal' }
    expect(errorsOf(kitchenSchema, kitchen)).toEqual({})
    expect(Object.keys(errorsOf(kitchenSchema, { ...kitchen, phone: '123', closing_time: '24:00', menu_theme: '#fff' })).sort()).toEqual(['closing_time', 'menu_theme', 'phone'])
  })
})
