// The way of an order from the kitchen to the customer: who is asked, who may do what, and what the others hear about it.
// The steps are in shared/delivery.js and explained in docs/RIDERS.md. Every function here runs in one transaction,
// and SQLite lets only one of them write at a time. So two people can never take or change the same delivery at once.
import { beforePickup, busyStatuses, deliveryNames, isOver, needsReason, nextMoves, orderStatusOf, trackedStatuses } from '../../../shared/delivery.js'
import { cityOf, findArea, placeName } from '../../../shared/places.js'
import { transaction } from '../db/connection.js'
import { findDelivery, findDeliveryByReference, hadOtherRider, hasRefused, insertDelivery, listDeliveries, listDeliveriesOfRider, listUnanswered, listWaiting, setDelivery } from '../db/deliveries.js'
import { findOrderById, listOrderItems } from '../db/orders.js'
import { clearLocation, countDeliveries, findRider, findRiderOfCity } from '../db/riders.js'
import { listUserIds } from '../db/users.js'
import { clock } from '../lib/clock.js'
import { conflict, invalid, notFound } from '../lib/errors.js'
import { historyOf, moveOrder, record, tellAll } from './order-events.js'
import { notify } from './notifications.js'

const ANSWER_TIME = 10 * 60 * 1000
const now = () => clock.now().toISOString()
const cityName = (id) => cityOf(id)?.name ?? id

// ---- What each side sees

const point = (areaId) => { const area = findArea(areaId); return area ? { lat: area.lat, lng: area.lng } : null }
const isTracked = (delivery) => trackedStatuses.includes(delivery.status)
const locationOf = (delivery) => (isTracked(delivery) && delivery.located_at ? { lat: delivery.lat, lng: delivery.lng, accuracy_m: delivery.accuracy_m, located_at: delivery.located_at } : null)

/** Inside the order of a customer or a kitchen. Only call this for someone who may see the order. */
export function trackingOf(orderId) {
  const delivery = findDelivery(orderId)
  if (!delivery) return null
  const isRunning = isTracked(delivery)
  return {
    status: delivery.status, city: cityName(delivery.city), changed_at: delivery.changed_at,
    rider: delivery.rider_id ? { name: delivery.rider_name, phone: isRunning ? delivery.rider_phone : '' } : null,
    location: locationOf(delivery), pickup: point(delivery.kitchen_place), dropoff: point(delivery.customer_place),
  }
}

/** One line in the lists of the rider and the admin. The street and the phone numbers are not in it. */
const summary = (delivery) => ({
  reference: delivery.reference, status: delivery.status, city: cityName(delivery.city), changed_at: delivery.changed_at, delivery_date: delivery.delivery_date,
  kitchen: { name: delivery.kitchen_name, area: placeName(delivery.kitchen_place) }, customer_area: placeName(delivery.customer_place), portions: delivery.portions,
  total_paisa: delivery.total_paisa, payment_status: delivery.payment_status, rider_name: delivery.rider_name,
})

function details(delivery, { showsContacts }) {
  return {
    ...summary(delivery),
    kitchen: { name: delivery.kitchen_name, area: placeName(delivery.kitchen_place), address: showsContacts ? delivery.kitchen_address : '', phone: showsContacts ? delivery.kitchen_phone : '' },
    customer: showsContacts
      ? { name: delivery.customer_name, area: placeName(delivery.customer_place), address: delivery.customer_address, phone: delivery.customer_phone, instructions: delivery.instructions }
      : { name: '', area: placeName(delivery.customer_place), address: '', phone: '', instructions: '' },
    has_account: delivery.customer_id !== null,
    items: listOrderItems(delivery.order_id).map(({ dish_name, quantity }) => ({ dish_name, quantity })),
    location: locationOf(delivery), pickup: point(delivery.kitchen_place), dropoff: point(delivery.customer_place),
  }
}

// ---- Asking a rider

/** Why the system does not ask this rider, or null when it may. */
function problemOf(rider, delivery) {
  if (!rider) return `${cityName(delivery.city)} has no rider.`
  if (!rider.is_active) return `The rider of ${cityName(delivery.city)} is switched off.`
  if (rider.state === 'offline') return `The rider of ${cityName(delivery.city)} is offline.`
  if (rider.state === 'busy') return `The rider of ${cityName(delivery.city)} is busy.`
  if (countDeliveries(rider.user_id, busyStatuses) >= rider.capacity) return `The rider of ${cityName(delivery.city)} has a full bag.`
  return null
}

function ask(delivery, rider, { actor, reason } = {}) {
  setDelivery(delivery.id, 'assigned', rider.user_id, now())
  record(delivery.order_id, hadOtherRider(delivery.order_id, rider.user_id) ? 'rider_reassigned' : 'rider_assigned', { actor, reason, rider_id: rider.user_id })
  notify(rider.user_id, `New delivery ${delivery.reference}: from ${delivery.kitchen_name} to ${placeName(delivery.customer_place)}. Can you take it?`, { order_id: delivery.order_id })
  tellAll(delivery.order_id, [delivery.rider_id])
}

const tellStaff = (delivery, text) => [delivery.owner_id, ...listUserIds('admin')].forEach((id) => notify(id, text, { order_id: delivery.order_id }))

/** The order waits. The kitchen and the admin hear why, because one of them has to decide. */
const wait = (delivery, reason) => tellStaff(delivery, `Order ${delivery.reference} waits for a rider. ${reason}`)

/** Called when the kitchen marks an order as ready. An order without a place has no city, so its kitchen delivers it, as before there were riders. */
export function startDelivery(orderId) {
  const city = cityOf(findOrderById(orderId).place)
  if (!city) return
  insertDelivery(orderId, city.id, now())
  const delivery = findDelivery(orderId)
  const rider = findRiderOfCity(city.id)
  const problem = problemOf(rider, delivery)
  record(orderId, 'rider_pending', { reason: problem ?? '' })
  if (problem) { wait(delivery, problem); tellAll(orderId) } else ask(delivery, rider)
}

/** The rider has room again: the orders that wait in the city are given out, the oldest first. */
export function giveWaiting(city) {
  for (const delivery of listWaiting(city)) {
    const rider = findRiderOfCity(city)
    if (rider && hasRefused(delivery.order_id, rider.user_id)) continue
    if (problemOf(rider, delivery)) return
    ask(delivery, rider)
  }
}

/** Without a delivery on the road, nobody needs to know where the rider is. */
function forgetPlace(riderId) {
  if (riderId && countDeliveries(riderId, trackedStatuses) === 0) clearLocation(riderId)
}

/** Takes the order from its rider. It waits again. */
function takeBack(delivery, event, { actor, reason }) {
  setDelivery(delivery.id, 'pending', null, now())
  record(delivery.order_id, event, { actor, reason, rider_id: delivery.rider_id })
  forgetPlace(delivery.rider_id)
  if (actor?.role !== 'rider') notify(delivery.rider_id, `The delivery ${delivery.reference} is not yours any more. ${reason}`, { order_id: delivery.order_id })
  wait(delivery, `${delivery.rider_name}: ${reason}`)
  tellAll(delivery.order_id, [delivery.rider_id])
}

/** Takes back what a rider has not picked up. `statuses` says how far the deliveries may be. */
export function releaseAll(riderId, statuses, reason, actor) {
  for (const delivery of listDeliveriesOfRider(riderId, statuses)) takeBack(delivery, 'rider_offline', { actor, reason })
}

/** Runs every minute. A rider who does not answer must not stop an order. */
export const releaseUnanswered = () => transaction(() => {
  const before = new Date(clock.now().getTime() - ANSWER_TIME).toISOString()
  for (const delivery of listUnanswered(before)) {
    takeBack(delivery, 'rider_unavailable', { reason: 'No answer for 10 minutes.' })
    giveWaiting(delivery.city)
  }
})

// ---- Moving a delivery

const lines = { assigned: 'rider_assigned', accepted: 'rider_accepted', at_pickup: 'rider_at_pickup', at_customer: 'rider_at_customer' }
/** What the others hear. The customer's messages about picked up, delivered, failed and returned come with the status of the order. */
const news = {
  accepted: { customer: (d) => `${d.rider_name} will bring your order ${d.reference}.`, owner: (d) => `${d.rider_name} takes the order ${d.reference}.` },
  at_pickup: { owner: (d) => `${d.rider_name} is at your kitchen for the order ${d.reference}.` },
  picked_up: { owner: (d) => `${d.rider_name} picked up the order ${d.reference}.` },
  at_customer: { customer: (d) => `${d.rider_name} has arrived with your order ${d.reference}.` },
  delivered: { owner: (d) => `The order ${d.reference} was delivered.` },
  failed: { owner: (d, reason) => `The order ${d.reference} could not be delivered. ${reason}`, admin: (d, reason) => `The order ${d.reference} could not be delivered. ${reason}` },
  returning: { owner: (d) => `${d.rider_name} brings the order ${d.reference} back to you.` },
  returned: { admin: (d) => `The order ${d.reference} is back in the kitchen.` },
}

function refuse(delivery, role) {
  const next = nextMoves(delivery.status, role).map((step) => deliveryNames[step].toLowerCase())
  return conflict('STEP_NOT_ALLOWED', `This delivery is now: ${deliveryNames[delivery.status].toLowerCase()}. ${next.length ? `The next step can be: ${next.join(', ')}.` : 'It cannot change any more.'}`)
}

/** The one door for every step. `delivery` was checked before: this person may see it. */
function move(delivery, status, { actor, reason = '' }) {
  // The same click twice, or a repeated request after a lost answer. Nothing happens again.
  if (delivery.status === status) return
  if (!nextMoves(delivery.status, actor.role).includes(status)) throw refuse(delivery, actor.role)
  if (needsReason(status, actor.role) && !reason) throw invalid({ reason: 'Say why, so that everybody understands it.' })

  if (status === 'pending') {
    const event = actor.role === 'admin' ? 'rider_unavailable' : delivery.status === 'assigned' ? 'rider_rejected' : 'rider_released'
    takeBack(delivery, event, { actor, reason })
    giveWaiting(delivery.city)
    return
  }
  const order = findOrderById(delivery.order_id)
  if (status === 'cancelled') {
    setDelivery(delivery.id, 'cancelled', delivery.rider_id, now())
    moveOrder(order, 'cancelled', { actor, reason })
    for (const id of [delivery.owner_id, delivery.rider_id]) if (id) notify(id, `The support team cancelled the order ${delivery.reference}. ${reason}`, { order_id: order.id })
    freed(delivery)
    return
  }
  setDelivery(delivery.id, status, delivery.rider_id, now())
  const orderStatus = orderStatusOf[status]
  const event = lines[status] ?? status
  if (orderStatus && orderStatus !== order.status) moveOrder(order, orderStatus, { actor, reason, event, rider_id: delivery.rider_id })
  else { record(order.id, event, { actor, reason, rider_id: delivery.rider_id }); tellAll(order.id) }

  const text = news[status] ?? {}
  if (text.customer && delivery.customer_id) notify(delivery.customer_id, text.customer(delivery), { order_id: order.id })
  if (text.owner && actor.role !== 'owner') notify(delivery.owner_id, text.owner(delivery, reason), { order_id: order.id })
  if (text.admin && actor.role !== 'admin') listUserIds('admin').forEach((id) => notify(id, text.admin(delivery, reason), { order_id: order.id }))
  if (actor.role !== 'rider') notify(delivery.rider_id, `The delivery ${delivery.reference} is now: ${deliveryNames[status].toLowerCase()}. ${reason}`.trim(), { order_id: order.id })
  if (isOver(status)) { forgetPlace(delivery.rider_id); giveWaiting(cityOfRider(delivery)) }
}

/** The bag has room again. It is the rider's own city that matters, which can differ when the admin helped out. */
const cityOfRider = (delivery) => findRider(delivery.rider_id)?.city ?? delivery.city
function freed(delivery) {
  if (!delivery.rider_id) return
  forgetPlace(delivery.rider_id)
  giveWaiting(cityOfRider(delivery))
}

// ---- The rider

const groups = { active: busyStatuses, completed: ['delivered'], cancelled: ['returned', 'cancelled'] }

/** `requests` are the orders of the city that nobody carries. The rider can take one without being asked. */
export const listForRider = (rider, state) => (state === 'requests' ? listWaiting(rider.city) : listDeliveriesOfRider(rider.user_id, groups[state])).map(summary)

/** Someone else's delivery gives the same answer as one that does not exist. */
function findForRider(rider, reference) {
  const delivery = findDeliveryByReference(reference)
  const mayTake = delivery?.status === 'pending' && delivery.city === rider.city
  if (!delivery || (delivery.rider_id !== rider.user_id && !mayTake)) throw notFound('delivery')
  return delivery
}

export function getForRider(rider, reference) {
  const delivery = findForRider(rider, reference)
  const isMine = delivery.rider_id === rider.user_id
  // Before the yes, and after the end, the rider has no use for the street and the phone numbers.
  return { ...details(delivery, { showsContacts: isMine && isTracked(delivery) }), can_chat: isMine && busyStatuses.includes(delivery.status), next: nextMoves(delivery.status, 'rider'), events: isMine ? historyOf(delivery.order_id, { forCustomer: true }) : [] }
}

export const moveAsRider = (user, reference, { status, reason }) => transaction(() => {
  const rider = findRider(user.id)
  const delivery = findForRider(rider, reference)
  if (status === 'accepted' && delivery.status !== 'accepted') {
    if (!rider.is_active) throw conflict('RIDER_OFF', 'Your account is switched off. Please ask the admin.')
    // An order that the system or the admin gave to this rider already counts.
    if (delivery.status === 'pending') {
      const problem = rider.state === 'offline' ? 'You are offline. Go online first.' : countDeliveries(rider.user_id, busyStatuses) >= rider.capacity ? `You can carry ${rider.capacity} at the same time. Finish one first.` : null
      if (problem) throw conflict('RIDER_NOT_FREE', problem)
      setDelivery(delivery.id, 'assigned', rider.user_id, now())
    }
  }
  move(findDelivery(delivery.order_id), status, { actor: user, reason })
  // After "no" it is not the rider's delivery any more.
  const after = findDelivery(delivery.order_id)
  return after.rider_id === rider.user_id ? getForRider(rider, reference) : null
})

// ---- The kitchen

/** The kitchen cancels the order, or brings it itself. The step of the order was checked before. */
export function stopForKitchen(orderId, event, { actor, reason = '' }) {
  const delivery = findDelivery(orderId)
  if (!delivery || !beforePickup.includes(delivery.status)) return
  setDelivery(delivery.id, 'cancelled', delivery.rider_id, now())
  if (event === 'self_delivery') record(orderId, event, { actor })
  if (delivery.rider_id) notify(delivery.rider_id, `${delivery.kitchen_name} ${event === 'self_delivery' ? 'brings' : 'cancelled'} the order ${delivery.reference}${event === 'self_delivery' ? ' itself' : ''}. You do not need to pick it up. ${reason}`.trim(), { order_id: orderId })
  freed(delivery)
}

export function returnToKitchen(orderId, actor) {
  move(findDelivery(orderId), 'returned', { actor })
}

// ---- The admin

const adminGroups = { waiting: ['pending'], running: busyStatuses, problems: ['failed', 'returning'], finished: ['delivered', 'returned', 'cancelled'] }
export const listForAdmin = ({ state, city }) => listDeliveries(adminGroups[state], city).map(summary)

function findForAdmin(reference) {
  const delivery = findDeliveryByReference(reference)
  if (!delivery) throw notFound('delivery')
  return delivery
}

export function getForAdmin(reference) {
  const delivery = findForAdmin(reference)
  return { ...details(delivery, { showsContacts: true }), rider: delivery.rider_id ? { id: delivery.rider_id, name: delivery.rider_name, phone: delivery.rider_phone } : null, can_assign: beforePickup.includes(delivery.status), next: nextMoves(delivery.status, 'admin').filter((step) => step !== 'assigned'), events: historyOf(delivery.order_id) }
}

/** Another city's rider is possible only here, by a person and with a reason. */
export const assign = (admin, reference, { rider_id, reason }) => transaction(() => {
  const delivery = findForAdmin(reference)
  const rider = findRider(rider_id)
  if (!rider) throw invalid({ rider_id: 'Choose a rider.' })
  if (delivery.rider_id === rider.user_id && beforePickup.includes(delivery.status)) return getForAdmin(reference)
  if (!beforePickup.includes(delivery.status)) throw conflict('STEP_NOT_ALLOWED', 'The food has left the kitchen, so nobody else can take over this delivery.')
  if (rider.city !== delivery.city && !reason) throw invalid({ reason: `${rider.name} is the rider of ${cityName(rider.city)}. Say why this order goes to another city's rider.` })
  if (!rider.is_active) throw conflict('RIDER_NOT_FREE', `${rider.name} is switched off.`)
  if (rider.state === 'offline') throw conflict('RIDER_NOT_FREE', `${rider.name} is offline.`)
  if (countDeliveries(rider.user_id, busyStatuses) >= rider.capacity) throw conflict('RIDER_NOT_FREE', `${rider.name} has a full bag.`)
  if (delivery.rider_id) notify(delivery.rider_id, `The delivery ${reference} was given to somebody else.`, { order_id: delivery.order_id })
  ask(delivery, rider, { actor: admin, reason })
  freed(delivery)
  return getForAdmin(reference)
})

export const moveAsAdmin = (admin, reference, { status, reason }) => transaction(() => {
  move(findForAdmin(reference), status, { actor: admin, reason })
  return getForAdmin(reference)
})
