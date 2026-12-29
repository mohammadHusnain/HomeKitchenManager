// The riders: one for each city. Their accounts, whether they can work, and where they are.
import bcrypt from 'bcryptjs'
import { busyStatuses, trackedStatuses } from '../../../shared/delivery.js'
import { cities, cityOf } from '../../../shared/places.js'
import { config } from '../config.js'
import { afterSaving, transaction } from '../db/connection.js'
import { countByCity, listDeliveriesOfRider } from '../db/deliveries.js'
import { countDeliveries, findRider, findRiderOfCity, insertRider, listRiders, setCity, setLocation, setState, updateRider } from '../db/riders.js'
import { findUserByEmail, insertUser, listUserIds, setContact } from '../db/users.js'
import { clock } from '../lib/clock.js'
import { conflict, notFound } from '../lib/errors.js'
import { newPassword, saveCredentials } from '../lib/secrets.js'
import { socketsOf, tell } from '../live/connections.js'
import { giveWaiting, releaseAll } from './deliveries.js'
import { notify } from './notifications.js'

/** At the start of the server: every city gets its one rider. A rider that is there stays as it is. Returns how many were made. */
export const ensureRiders = () => transaction(() => {
  const missing = cities.filter((city) => !findRiderOfCity(city.id) && !findUserByEmail(`rider.${city.id}@homekitchen.test`))
  for (const city of missing) {
    const [name, email, password] = [`${city.name} rider`, `rider.${city.id}@homekitchen.test`, newPassword()]
    insertRider(insertUser({ name, email, password_hash: bcrypt.hashSync(password, config.passwordCost), role: 'rider', created_at: clock.now().toISOString() }), city.id)
    saveCredentials(name, email, password)
  }
  return missing.length
})

/** "busy" is what the rider chose, or a full bag. */
function statusOf(rider, active) {
  if (!rider.is_active) return 'inactive'
  if (rider.state === 'offline') return 'offline'
  return rider.state === 'busy' || active >= rider.capacity ? 'busy' : 'available'
}

function view(rider) {
  const active = countDeliveries(rider.user_id, busyStatuses)
  return {
    id: rider.user_id, name: rider.name, email: rider.email, phone: rider.phone, city: rider.city, city_name: cityOf(rider.city)?.name ?? rider.city,
    status: statusOf(rider, active), state: rider.state, is_active: Boolean(rider.is_active), capacity: rider.capacity, active_deliveries: active,
    // Only while this is true, the phone sends its place.
    shares_location: countDeliveries(rider.user_id, trackedStatuses) > 0, located_at: rider.located_at,
  }
}

export const profile = (user) => view(findRider(user.id))

const changed = (id) => afterSaving(() => tell([id, ...listUserIds('admin')], 'rider:changed', { rider_id: id }))

/** The rider's phone connected or disappeared. */
export const tellPresence = (id) => tell(listUserIds('admin'), 'rider:changed', { rider_id: id })

/** What has to happen when a rider can work less, or more. */
function applyState(rider, before, actor) {
  const isSame = rider.state === before.state && rider.is_active === before.is_active
  if (rider.is_active && rider.state === 'available') giveWaiting(rider.city)
  else if (isSame) { /* Nothing new for anybody. */ } else if (!rider.is_active) releaseAll(rider.user_id, ['assigned', 'accepted', 'at_pickup'], 'The rider was switched off.', actor)
  else if (rider.state === 'offline') {
    releaseAll(rider.user_id, ['assigned'], 'The rider went offline.', actor)
    // With food in the bag the delivery goes on. Somebody should know that the rider cannot be reached here.
    for (const delivery of listDeliveriesOfRider(rider.user_id, trackedStatuses)) {
      for (const id of [delivery.owner_id, ...listUserIds('admin')]) if (id !== actor.id) notify(id, `${rider.name} went offline and still has the order ${delivery.reference}.`, { order_id: delivery.order_id })
    }
  }
  changed(rider.user_id)
}

export const changeState = (user, state) => transaction(() => {
  const rider = findRider(user.id)
  if (!rider.is_active) throw conflict('RIDER_OFF', 'Your account is switched off. Please ask the admin.')
  if (rider.state !== state) {
    setState(user.id, state)
    applyState(findRider(user.id), rider, user)
  }
  return profile(user)
})

/**
 * Saves the place, and tells it to the people who wait for this rider: the customer and the kitchen of each running order, and the admin.
 * Without a delivery on the road it is refused, so nobody can be followed in their free time.
 */
export const shareLocation = (user, place) => transaction(() => {
  const running = listDeliveriesOfRider(user.id, trackedStatuses)
  if (running.length === 0) throw conflict('NOT_TRACKED', 'You have no delivery on the road, so your place is not needed.')
  const located_at = clock.now().toISOString()
  setLocation(user.id, place, located_at)
  afterSaving(() => {
    for (const { reference, order_id, customer_id, owner_id } of running) tell([customer_id, owner_id, ...listUserIds('admin')].filter(Boolean), 'rider:location', { reference, order_id, location: { ...place, located_at } })
  })
  return { located_at }
})

// ---- The admin

export const listForAdmin = () => {
  const counts = new Map(countByCity().map((row) => [row.city, row]))
  return listRiders().map((rider) => ({
    ...view(rider), is_connected: socketsOf(rider.user_id).length > 0,
    waiting: counts.get(rider.city)?.waiting ?? 0, delivered: counts.get(rider.city)?.delivered ?? 0,
  }))
}

/** Every city has a rider, so a rider can only change places with the one who is there. */
function changeCity(rider, city, swaps) {
  const other = findRiderOfCity(city)
  const name = cityOf(city).name
  if (other && !swaps) throw conflict('CITY_TAKEN', `${other.name} is the rider of ${name}. Every city has one rider.`, { city: `${other.name} is the rider of ${name}. Choose to change places with them.` })
  for (const each of [rider, other]) if (each && countDeliveries(each.user_id, busyStatuses) > 0) throw conflict('RIDER_HAS_FOOD', `${each.name} still has a delivery. Finish it before the city changes.`)
  // The database allows each city once, also for a moment in between.
  if (other) setCity(other.user_id, `moving-${other.user_id}`)
  setCity(rider.user_id, city)
  if (other) { setCity(other.user_id, rider.city); changed(other.user_id); giveWaiting(rider.city) }
}

export const change = (admin, id, { name, phone, city, swaps, state, capacity, is_active }) => transaction(() => {
  const rider = findRider(id)
  if (!rider) throw notFound('rider')
  if (!is_active && countDeliveries(id, trackedStatuses.filter((status) => !['accepted', 'at_pickup'].includes(status))) > 0) {
    throw conflict('RIDER_HAS_FOOD', `${rider.name} still has food in the bag. Finish that delivery before you switch the rider off.`)
  }
  if (city !== rider.city) changeCity(rider, city, swaps)
  setContact(id, { name, phone })
  updateRider(id, { state, capacity, is_active })
  applyState(findRider(id), rider, admin)
  return listForAdmin().find((row) => row.id === id)
})
