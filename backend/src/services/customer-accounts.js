// How customers get an account: with an email and a password, or with Google.
import bcrypt from 'bcryptjs'
import { config } from '../config.js'
import { transaction } from '../db/connection.js'
import { deleteEmailTokensOf, deleteSessionsOf, findEmailToken, findEmailTokenOf, saveEmailToken } from '../db/sessions.js'
import { findUser, findUserByEmail, findUserByGoogleId, insertUser, setGoogle, setPassword, setVerified } from '../db/users.js'
import { clock } from '../lib/clock.js'
import { AppError, conflict, invalid } from '../lib/errors.js'
import { sendMail } from '../lib/mail.js'
import { mustBeRealEmail } from '../lib/real-email.js'
import { hashToken, newToken } from '../lib/tokens.js'
import { disconnect } from '../live/connections.js'
import { emailTaken, hashPassword } from './accounts.js'

const MINUTE = 60 * 1000
const HOUR = 60 * MINUTE
const later = (milliseconds) => new Date(clock.now().getTime() + milliseconds).toISOString()

const letters = {
  verify: {
    lasts: 24 * HOUR, page: '/verify-email', subject: 'Confirm your email',
    text: (name, link) => `Hello ${name},\n\nopen this link to confirm your email and start ordering:\n\n${link}\n\nThe link works once, for 24 hours. If you did not make this account, you can ignore this email.\n\nHome Kitchen Manager`,
  },
  reset: {
    lasts: HOUR, page: '/reset-password', subject: 'Choose a new password',
    text: (name, link) => `Hello ${name},\n\nopen this link to choose a new password:\n\n${link}\n\nThe link works once, for one hour. If you did not ask for it, you can ignore this email. Your password stays as it is.\n\nHome Kitchen Manager`,
  },
}

/** The token is behind the "#", so browsers never send it to a server by themselves. */
async function sendLink(user, purpose) {
  const { lasts, page, subject, text } = letters[purpose]
  const token = newToken()
  saveEmailToken(user.id, purpose, hashToken(token), later(0), later(lasts))
  await sendMail({ to: user.email, subject, text: text(user.name, `${config.siteUrl}${page}#${token}`) })
}

const failedToSend = (error) => console.error('An email could not be sent:', error.code ?? error.message)

/** The account exists at once. With `confirmsEmail`, nobody can log in to it before the link in the email was opened. */
export async function register({ name, email, password }) {
  if (config.confirmsEmail && config.isHttps && !config.mail.host) throw new AppError(503, 'EMAIL_OFF', 'New accounts cannot be made right now. This website cannot send emails yet.')
  await mustBeRealEmail(email)
  const password_hash = await hashPassword(password)
  const user = transaction(() => {
    if (findUserByEmail(email)) throw emailTaken()
    return findUser(insertUser({ name, email, password_hash, role: 'customer', created_at: later(0) }))
  })
  if (!config.confirmsEmail) return 'ready'
  try {
    await sendLink(user, 'verify')
    return 'check_email'
  } catch (error) {
    failedToSend(error)
    return 'email_failed'
  }
}

/**
 * Sends a link when there is a customer who needs one. The answer is always the same and does not wait for the mail server,
 * so nobody can find out here who has an account. One person gets at most one email a minute.
 */
export function requestLink(email, purpose) {
  const user = findUserByEmail(email)
  if (user?.role !== 'customer') return
  if (purpose === 'verify' && user.email_verified_at) return
  if (findEmailTokenOf(user.id, purpose)?.created_at > later(-MINUTE)) return
  sendLink(user, purpose).catch(failedToSend)
}

function useLink(purpose, token) {
  const row = findEmailToken(purpose, hashToken(token))
  if (!row || row.expires_at <= later(0)) throw new AppError(400, 'LINK_NOT_VALID', 'This link is too old or was already used. Please ask for a new one.')
  deleteEmailTokensOf(row.user_id, purpose)
  // Whoever opened a link from the mailbox has shown that the mailbox is theirs.
  setVerified(row.user_id, later(0))
  return row.user_id
}

export const verifyEmail = (token) => transaction(() => { useLink('verify', token) })

/** Also logs out every browser, because someone else may know the old password. */
export async function resetPassword({ token, password }) {
  const hash = await hashPassword(password)
  const userId = transaction(() => {
    const id = useLink('reset', token)
    setPassword(id, hash)
    deleteSessionsOf(id)
    return id
  })
  disconnect(userId)
}

/** Everybody else who is logged in to this account is logged out. The route then starts a new session here. */
export async function changePassword(user, { old_password, password }) {
  if (!user.password_hash) throw conflict('NO_PASSWORD', 'This account has no password yet. Ask for a link by email to choose one.')
  if (!await bcrypt.compare(old_password, user.password_hash)) throw invalid({ old_password: 'This is not your password.' })
  setPassword(user.id, await hashPassword(password))
  deleteSessionsOf(user.id)
  disconnect(user.id)
}

/** `person` comes from Google's signed answer, which services/google.js has checked. */
export const logInWithGoogle = (person) => transaction(() => {
  const known = findUserByGoogleId(person.google_id)
  if (known) {
    setGoogle(known.id, person.google_id, person.picture_url)
    return findUser(known.id)
  }
  const sameEmail = findUserByEmail(person.email)
  if (!sameEmail) return findUser(insertUser({ ...person, role: 'customer', email_verified_at: later(0), created_at: later(0) }))
  // Owners and the admin have more rights, and their email was never checked. Google must not open those accounts.
  if (sameEmail.role !== 'customer' || sameEmail.google_id) throw conflict('EMAIL_TAKEN', 'This email already belongs to another account. Log in with its password.')
  // An unverified account may have been made by someone else. Neither its password nor its open logins may stay.
  if (!sameEmail.email_verified_at) {
    setPassword(sameEmail.id, null)
    deleteEmailTokensOf(sameEmail.id, 'verify')
    deleteSessionsOf(sameEmail.id)
    disconnect(sameEmail.id)
  }
  setVerified(sameEmail.id, later(0))
  setGoogle(sameEmail.id, person.google_id, person.picture_url)
  return findUser(sameEmail.id)
})
