// What customers can see and change about themselves.
import { deleteAddress, findAddress, insertAddress, listAddresses, setDefaultAddress, updateAddress } from '../db/addresses.js'
import { transaction } from '../db/connection.js'
import { findUser, setContact } from '../db/users.js'
import { conflict, notFound } from '../lib/errors.js'

const MOST_ADDRESSES = 10

/** The password hash and the Google number stay in the backend. */
export function getProfile(user) {
  const { name, email, phone, picture_url, created_at, password_hash, google_id } = findUser(user.id)
  return {
    profile: { name, email, phone, picture_url, created_at, has_password: password_hash !== null, has_google: google_id !== null },
    addresses: listAddresses(user.id).map((row) => ({ ...row, is_default: Boolean(row.is_default) })),
  }
}

export function changeProfile(user, values) {
  setContact(user.id, values)
  return getProfile(user)
}

function find(user, id) {
  const address = findAddress(user.id, id)
  if (!address) throw notFound('address')
  return address
}

export const addAddress = (user, values) => transaction(() => {
  const count = listAddresses(user.id).length
  if (count >= MOST_ADDRESSES) throw conflict('TOO_MANY_ADDRESSES', `You can save ${MOST_ADDRESSES} addresses. Please remove one first.`)
  const id = insertAddress(user.id, values)
  if (values.is_default || count === 0) setDefaultAddress(user.id, id)
  return getProfile(user)
})

export const changeAddress = (user, id, values) => transaction(() => {
  updateAddress(find(user, id).id, values)
  if (values.is_default) setDefaultAddress(user.id, id)
  return getProfile(user)
})

export const removeAddress = (user, id) => transaction(() => {
  const { is_default } = find(user, id)
  deleteAddress(id)
  const next = listAddresses(user.id)[0]
  if (is_default && next) setDefaultAddress(user.id, next.id)
  return getProfile(user)
})

/** After an order: keeps the address and the phone number when they are new. */
export function rememberContact(user, { place, address, phone }) {
  const { profile, addresses } = getProfile(user)
  if (!profile.phone) setContact(user.id, { name: profile.name, phone })
  const isKnown = addresses.some((row) => row.place === place && row.address.toLowerCase() === address.toLowerCase())
  if (!isKnown && addresses.length < MOST_ADDRESSES) addAddress(user, { label: addresses.length === 0 ? 'Home' : `Address ${addresses.length + 1}`, place, address })
}
