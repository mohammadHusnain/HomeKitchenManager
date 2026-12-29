// Everything an owner can do. app.js checks the login first, so request.kitchen is always the owner's own kitchen.
import { raw, Router } from 'express'
import * as rules from '../../../shared/schemas.js'
import { check } from '../lib/check.js'
import * as dishes from '../services/dishes.js'
import * as ingredients from '../services/ingredients.js'
import * as kitchens from '../services/kitchens.js'
import * as menu from '../services/menu.js'
import * as orders from '../services/orders.js'
import { savePhoto } from '../services/photos.js'
import * as reports from '../services/reports.js'

const idOf = (request) => Number(request.params.id)

export const ingredientRoutes = Router()
  .get('/', (request, response) => response.json({ ingredients: ingredients.list(request.kitchen) }))
  .post('/', (request, response) => response.status(201).json({ ingredient: ingredients.add(request.kitchen, check(rules.ingredientSchema, request.body)) }))
  .put('/:id', (request, response) => response.json({ ingredient: ingredients.change(request.kitchen, idOf(request), check(rules.ingredientSchema, request.body)) }))
  .delete('/:id', (request, response) => response.json({ result: ingredients.remove(request.kitchen, idOf(request)) }))

export const dishRoutes = Router()
  .get('/', (request, response) => response.json(dishes.list(request.kitchen)))
  .post('/', (request, response) => response.status(201).json({ dish: dishes.add(request.kitchen, check(rules.dishSchema, request.body)) }))
  // The photo itself is the body. The browser makes it small first.
  .post('/photo', raw({ type: 'image/*', limit: '3mb' }), (request, response) => response.status(201).json({ photo: savePhoto(request.kitchen, request.body) }))
  .get('/:id', (request, response) => response.json({ dish: dishes.get(request.kitchen, idOf(request)) }))
  .put('/:id', (request, response) => response.json({ dish: dishes.change(request.kitchen, idOf(request), check(rules.dishSchema, request.body)) }))
  .delete('/:id', (request, response) => response.json({ result: dishes.remove(request.kitchen, idOf(request)) }))
  .get('/:id/suggested-price', (request, response) => {
    // Everything in an address is text. An empty margin must not become 0.
    const { margin } = check(rules.marginSchema, { margin: Number(request.query.margin || NaN) })
    response.json(dishes.suggest(request.kitchen, idOf(request), margin))
  })

export const menuRoutes = Router()
  .get('/', (request, response) => response.json(menu.getWeek(request.kitchen, check(rules.weekSchema, request.query).week)))
  .post('/', (request, response) => response.status(201).json({ menu_item: menu.add(request.kitchen, check(rules.menuItemSchema, request.body)) }))
  .post('/copy-last-week', (request, response) => response.json(menu.copyLastWeek(request.kitchen, check(rules.weekSchema, request.body).week)))
  .put('/:id', (request, response) => response.json({ menu_item: menu.changeLimit(request.kitchen, idOf(request), check(rules.limitSchema, request.body).portion_limit) }))
  .delete('/:id', (request, response) => {
    menu.remove(request.kitchen, idOf(request))
    response.json({ result: 'deleted' })
  })

export const orderRoutes = Router()
  .get('/', (request, response) => response.json(orders.list(request.kitchen, check(rules.orderFilterSchema, request.query))))
  .get('/:id', (request, response) => response.json({ order: orders.get(request.kitchen, idOf(request)) }))
  .patch('/:id/status', (request, response) => {
    const { status, reason } = check(rules.statusSchema, request.body)
    response.json({ order: orders.changeStatus(request.kitchen, idOf(request), status, reason) })
  })
  .patch('/:id/payment', (request, response) => response.json({ order: orders.changePayment(request.kitchen, idOf(request), check(rules.paymentSchema, request.body).payment_status) }))

export const reportRoutes = Router()
  .get('/dashboard', (request, response) => response.json(reports.dashboard(request.kitchen)))
  .get('/weekly', (request, response) => response.json(reports.weekly(request.kitchen, check(rules.weekSchema, request.query).week)))
  .get('/weekly.csv', (request, response) => {
    const { fileName, text } = reports.weeklyCsv(request.kitchen, check(rules.weekSchema, request.query).week)
    response.attachment(fileName).type('text/csv').send(text)
  })

export const kitchenRoutes = Router()
  .get('/', (request, response) => response.json(kitchens.getSettings(request.kitchen)))
  .put('/', (request, response) => response.json({ kitchen: kitchens.changeSettings(request.kitchen, check(rules.kitchenSchema, request.body)) }))
  .post('/demo-upgrade', (request, response) => response.json({ kitchen: kitchens.changePlan(request.kitchen, check(rules.planSchema, request.body).plan) }))
