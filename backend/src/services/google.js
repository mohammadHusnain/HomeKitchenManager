// "Continue with Google": the official OpenID Connect flow with a code, PKCE, state and nonce.
// https://developers.google.com/identity/openid-connect/openid-connect
import { createHash, createPublicKey } from 'node:crypto'
import jwt from 'jsonwebtoken'
import { config } from '../config.js'
import { AppError } from '../lib/errors.js'
import { loginSecret } from '../lib/secrets.js'
import { newToken } from '../lib/tokens.js'

/** Google's addresses. The tests put their own small server here. */
export const google = {
  loginUrl: 'https://accounts.google.com/o/oauth2/v2/auth',
  tokenUrl: 'https://oauth2.googleapis.com/token',
  keysUrl: 'https://www.googleapis.com/oauth2/v3/certs',
  issuer: ['https://accounts.google.com', 'accounts.google.com'],
}
export const hasGoogle = () => Boolean(config.google.clientId && config.google.clientSecret)

const redirectUri = () => `${config.siteUrl}/api/auth/google/callback`
const failed = (reason) => new AppError(400, 'GOOGLE_FAILED', 'The login with Google did not work. Please try again.', { reason })

/** Where to send the browser, and a signed note about this attempt that stays in a cookie. */
export function startGoogleLogin(to) {
  const attempt = { state: newToken(), nonce: newToken(), verifier: newToken(), to }
  const url = new URL(google.loginUrl)
  url.search = new URLSearchParams({
    client_id: config.google.clientId, redirect_uri: redirectUri(), response_type: 'code', scope: 'openid email profile', prompt: 'select_account',
    state: attempt.state, nonce: attempt.nonce, code_challenge: createHash('sha256').update(attempt.verifier).digest('base64url'), code_challenge_method: 'S256',
  })
  return { url: url.href, note: jwt.sign(attempt, loginSecret, { algorithm: 'HS256', expiresIn: 600, audience: 'google-login' }) }
}

async function ask(url, options) {
  const response = await fetch(url, { ...options, signal: AbortSignal.timeout(10_000) }).catch(() => { throw failed('no answer') })
  if (!response.ok) throw failed('refused')
  return response.json()
}

let keys = new Map()
/** Google signs with keys that change every few days. An unknown key is looked up once more. */
async function keyOf(kid) {
  if (!keys.has(kid)) keys = new Map((await ask(google.keysUrl)).keys.map((key) => [key.kid, createPublicKey({ key, format: 'jwk' })]))
  if (!keys.has(kid)) throw failed('unknown key')
  return keys.get(kid)
}

/** Checks the signature, the issuer, the audience, the time and the nonce of Google's answer. */
async function readIdToken(token, nonce) {
  const key = await keyOf(jwt.decode(token, { complete: true })?.header.kid)
  try {
    const claims = jwt.verify(token, key, { algorithms: ['RS256'], audience: config.google.clientId, issuer: google.issuer, nonce, clockTolerance: 30 })
    if (!claims.exp || !claims.sub) throw new Error('incomplete')
    return claims
  } catch {
    throw failed('bad token')
  }
}

const isGooglePicture = (url) => URL.canParse(url) && /^https:\/\/lh\d\.googleusercontent\.com$/.test(new URL(url).origin)

/** Finishes the login. Returns the person, and the page that they wanted. */
export async function finishGoogleLogin(note, { state, code }) {
  let attempt
  try {
    attempt = jwt.verify(note, loginSecret, { algorithms: ['HS256'], audience: 'google-login' })
  } catch {
    throw failed('too late')
  }
  if (typeof code !== 'string' || state !== attempt.state) throw failed('wrong state')
  const { id_token } = await ask(google.tokenUrl, {
    method: 'POST',
    body: new URLSearchParams({ client_id: config.google.clientId, client_secret: config.google.clientSecret, code, code_verifier: attempt.verifier, grant_type: 'authorization_code', redirect_uri: redirectUri() }),
  })
  const claims = await readIdToken(id_token, attempt.nonce)
  if (claims.email_verified !== true || !claims.email) throw failed('email not verified')
  const email = claims.email.toLowerCase()
  const name = (claims.name ?? '').trim().slice(0, 80) || email.split('@')[0].slice(0, 80)
  return { to: attempt.to, person: { google_id: claims.sub, email, name, picture_url: isGooglePicture(claims.picture) ? claims.picture : '' } }
}
