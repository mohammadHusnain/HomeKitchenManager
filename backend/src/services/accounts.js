import bcrypt from 'bcryptjs'
import { config } from '../config.js'
import { transaction } from '../db/connection.js'
import { findKitchenBySlug, findKitchenOfOwner, insertKitchen } from '../db/kitchens.js'
import { findUser, findUserByEmail, hasUsers, insertUser } from '../db/users.js'
import { clock } from '../lib/clock.js'
import { AppError, conflict } from '../lib/errors.js'
import { mustBeRealEmail } from '../lib/real-email.js'
import { newPassword, saveCredentials } from '../lib/secrets.js'
import { kitchenView } from './kitchens.js'

export const hashPassword = (password) => bcrypt.hash(password, config.passwordCost)

/** "Ayesha's Kitchen" becomes "ayeshas-kitchen". A name without English letters becomes "kitchen". */
function newSlug(name) {
  const base = name.normalize('NFKD').toLowerCase().replace(/['’]|\p{M}/gu, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60).replace(/-+$/, '') || 'kitchen'
  let slug = base
  for (let number = 2; findKitchenBySlug(slug); number += 1) slug = `${base}-${number}`
  return slug
}

/** Who is logged in, as the pages see it. The password hash never leaves the backend. */
export function accountView(user) {
  const kitchen = findKitchenOfOwner(user.id)
  return { user: { id: user.id, name: user.name, email: user.email, role: user.role, picture_url: user.picture_url }, kitchen: kitchen ? kitchenView(kitchen) : null }
}

const now = () => clock.now().toISOString()
export function emailTaken() {
  const message = 'An account with this email already exists. Try logging in.'
  return conflict('EMAIL_TAKEN', message, { email: message })
}

export const createOwner = ({ owner_name, kitchen_name, email, place }, password_hash) => transaction(() => {
  if (findUserByEmail(email)) throw emailTaken()
  const id = insertUser({ name: owner_name, email, password_hash, role: 'owner', created_at: now() })
  insertKitchen(id, { name: kitchen_name, slug: newSlug(kitchen_name), place })
  return findUser(id)
})

export async function signUp(values) {
  await mustBeRealEmail(values.email)
  return createOwner(values, await hashPassword(values.password))
}

// Compared when the email is unknown, so that answer takes just as long as a wrong password.
const nobody = bcrypt.hashSync(newPassword(), config.passwordCost)

export async function logIn({ email, password }) {
  const user = findUserByEmail(email)
  const isRight = await bcrypt.compare(password, user?.password_hash ?? nobody)
  // bcrypt reads only 72 bytes. No account can have a longer password, so a longer one is wrong.
  if (!user || !isRight || bcrypt.truncates(password)) throw new AppError(401, 'WRONG_LOGIN', 'The email or password is wrong.')
  if (config.confirmsEmail && user.role === 'customer' && !user.email_verified_at) throw new AppError(403, 'EMAIL_NOT_VERIFIED', 'Please confirm your email first. Open the link that we sent you.')
  return user
}

/** On the first start, creates the admin with a generated password. */
export const ensureAdmin = () => transaction(() => {
  if (hasUsers('admin')) return false
  const password = newPassword()
  insertUser({ name: 'Admin', email: 'admin@homekitchen.test', password_hash: bcrypt.hashSync(password, config.passwordCost), role: 'admin', created_at: now() })
  saveCredentials('Admin', 'admin@homekitchen.test', password)
  return true
})
