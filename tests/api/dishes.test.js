import { beforeAll, beforeEach, describe, expect, test } from 'vitest'
import { addBiryani, addDish, addIngredient, addToMenu, dishOf, expectError, newOrder, newOwner, setTime } from './helpers.js'

let owner
beforeAll(() => setTime('2026-12-28T09:00'))
beforeEach(async () => { owner = await newOwner() })

describe('ingredients', () => {
  test('are added, listed by name and changed', async () => {
    await addIngredient(owner, 'rice', 35000)
    const chicken = await addIngredient(owner, 'Chicken')
    expect((await owner.get('/api/ingredients')).body.ingredients.map((row) => row.name)).toEqual(['Chicken', 'rice'])
    const response = await owner.put(`/api/ingredients/${chicken.id}`).send({ name: 'Chicken', unit: 'gram', unit_price_paisa: 65 })
    expect(response.body.ingredient).toEqual({ id: chicken.id, name: 'Chicken', unit: 'gram', unit_price_paisa: 65, dish_count: 0 })
  })

  test('X2: a new price changes the cost of every dish that uses it', async () => {
    const chicken = await addIngredient(owner)
    const ids = [(await addDish(owner, chicken, { name: 'A' })).id, (await addDish(owner, chicken, { name: 'B', portions_per_batch: 5 })).id]
    await owner.put(`/api/ingredients/${chicken.id}`).send({ name: 'Chicken', unit: 'kg', unit_price_paisa: 70000 }).expect(200)
    const { dishes } = (await owner.get('/api/dishes')).body
    expect(ids.map((id) => dishes.find((dish) => dish.id === id).costing.cost_paisa)).toEqual([7000, 14000])
  })

  test('a used name, a used unit and bad input are refused', async () => {
    const chicken = await addIngredient(owner)
    const name = 'You already have an ingredient with this name.'
    expectError(await owner.post('/api/ingredients').send({ name: 'CHICKEN', unit: 'kg', unit_price_paisa: 1 }), 409, 'NAME_TAKEN', { fields: { name } })
    await addDish(owner, chicken)
    const unit = 'A recipe uses this unit. Add a new ingredient instead.'
    expectError(await owner.put(`/api/ingredients/${chicken.id}`).send({ name: 'Chicken', unit: 'gram', unit_price_paisa: 65 }), 409, 'UNIT_IN_USE', { fields: { unit } })
    const bad = await owner.post('/api/ingredients').send({ name: '', unit: 'cup', unit_price_paisa: 10.5 })
    expectError(bad, 400, 'VALIDATION_FAILED')
    expect(Object.keys(bad.body.error.fields)).toEqual(['name', 'unit', 'unit_price_paisa'])
  })

  test('X3: a used one is hidden and its recipe keeps working; an unused one is deleted', async () => {
    const chicken = await addIngredient(owner)
    const rice = await addIngredient(owner, 'Rice')
    const dish = await addDish(owner, chicken)
    expect((await owner.delete(`/api/ingredients/${chicken.id}`)).body).toEqual({ result: 'hidden' })
    expect((await owner.delete(`/api/ingredients/${rice.id}`)).body).toEqual({ result: 'deleted' })
    expect((await owner.get('/api/ingredients')).body.ingredients).toEqual([])
    const kept = (await owner.get(`/api/dishes/${dish.id}`)).body.dish
    expect(kept.recipe[0]).toMatchObject({ ingredient_name: 'Chicken', is_hidden: true })
    // The old recipe may keep it. A new dish may not use it. Its name is free again.
    await owner.put(`/api/dishes/${dish.id}`).send(dishOf(chicken, { price_paisa: 50000 })).expect(200)
    expectError(await owner.post('/api/dishes').send(dishOf(chicken, { name: 'New' })), 400, 'VALIDATION_FAILED')
    await addIngredient(owner, 'Chicken')
  })
})

describe('dishes', () => {
  test('T1: the biryani costs Rs 265, earns Rs 135 and has a 33.75% margin', async () => {
    expect((await addBiryani(owner)).costing).toEqual({ batch_cost_paisa: 230000, ingredient_cost_paisa: 23000, cost_paisa: 26500, profit_paisa: 13500, margin_percent: 33.75, is_loss: false })
  })

  test('T2: the suggested price for a 40% margin is Rs 450', async () => {
    const { id } = await addBiryani(owner)
    expect((await owner.get(`/api/dishes/${id}/suggested-price?margin=40`)).body).toEqual({ margin_percent: 40, cost_paisa: 26500, suggested_price_paisa: 45000 })
    for (const margin of ['', '0', '91', '40.5', 'abc']) expectError(await owner.get(`/api/dishes/${id}/suggested-price?margin=${margin}`), 400, 'VALIDATION_FAILED')
  })

  test('X4: a dish below its cost is saved with a loss warning', async () => {
    const dish = await addDish(owner, await addIngredient(owner), { price_paisa: 5000 })
    expect(dish.costing).toMatchObject({ cost_paisa: 6500, profit_paisa: -1500, margin_percent: -30, is_loss: true })
  })

  test('T11: the Free plan refuses the 11th dish, and Pro allows it', async () => {
    const chicken = await addIngredient(owner)
    for (let number = 1; number <= 10; number += 1) await addDish(owner, chicken, { name: `Dish ${number}` })
    const eleventh = () => owner.post('/api/dishes').send(dishOf(chicken, { name: 'Dish 11' }))
    expectError(await eleventh(), 403, 'DISH_LIMIT_REACHED', { message: 'The Free plan allows 10 active dishes. Upgrade to Pro or delete a dish.' })
    await owner.post('/api/kitchen/demo-upgrade').send({ plan: 'pro' }).expect(200)
    expect((await eleventh()).status).toBe(201)
    expect((await owner.get('/api/dishes')).body).toMatchObject({ active_count: 11, dish_limit: null })
  })

  test('X3: a dish that was on a menu is hidden and old orders keep its name; another is deleted', async () => {
    const chicken = await addIngredient(owner)
    const [used, unused] = [await addDish(owner, chicken, { name: 'Karahi' }), await addDish(owner, chicken, { name: 'Test' })]
    const order = await newOrder(owner, [[await addToMenu(owner, used, '2026-12-30'), 1]], '2026-12-30')
    expect((await owner.delete(`/api/dishes/${used.id}`)).body).toEqual({ result: 'hidden' })
    expect((await owner.delete(`/api/dishes/${unused.id}`)).body).toEqual({ result: 'deleted' })
    expectError(await owner.get(`/api/dishes/${unused.id}`), 404, 'NOT_FOUND')
    expect((await owner.get('/api/dishes')).body.dishes).toEqual([])
    expect((await owner.get(`/api/orders/${order.id}`)).body.order.items[0].dish_name).toBe('Karahi')
  })

  test('a changed recipe replaces the old one completely', async () => {
    const [chicken, rice] = [await addIngredient(owner), await addIngredient(owner, 'Rice', 35000)]
    const { id } = await addDish(owner, chicken)
    const { dish } = (await owner.put(`/api/dishes/${id}`).send(dishOf(rice, { name: 'Plain rice', recipe: [{ ingredient_id: rice.id, quantity: 0.125 }] }))).body
    expect(dish.name).toBe('Plain rice')
    expect(dish.recipe).toHaveLength(1)
    expect(dish.recipe[0]).toMatchObject({ ingredient_name: 'Rice', quantity: 0.125, line_cost_paisa: 4375 })
  })

  test('bad input names every wrong row, and nothing is saved', async () => {
    const chicken = await addIngredient(owner)
    const row = { ingredient_id: chicken.id, quantity: 1 }
    const response = await owner.post('/api/dishes').send(dishOf(chicken, { category: 'pizza', price_paisa: 0, portions_per_batch: 0, recipe: [row, { ...row, quantity: 0 }] }))
    expectError(response, 400, 'VALIDATION_FAILED')
    expect(Object.keys(response.body.error.fields)).toEqual(expect.arrayContaining(['category', 'price_paisa', 'portions_per_batch', 'recipe.1.quantity']))
    expectError(await owner.post('/api/dishes').send(dishOf(chicken, { recipe: [] })), 400, 'VALIDATION_FAILED')
    await addDish(owner, chicken)
    expectError(await owner.post('/api/dishes').send(dishOf(chicken, { name: 'raita' })), 409, 'NAME_TAKEN')
    expect((await owner.get('/api/dishes')).body.active_count).toBe(1)
  })
})
