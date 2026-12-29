// Customer accounts: register, verify the email, Google, passwords and sessions.
import { generateKeyPairSync } from 'node:crypto'
import { createServer } from 'node:http'
import jwt from 'jsonwebtoken'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import { config } from '../../backend/src/config.js'
import { all, one, run } from '../../backend/src/db/connection.js'
import { google } from '../../backend/src/services/google.js'
import { expectError, mailsTo, newBrowser, newCustomer, newOwner, password, setTime, tokenIn } from './helpers.js'

// These tests are about the links, so the confirmation is on. The first group below is the normal case.
beforeEach(() => { setTime('2026-12-28T09:00'); config.confirmsEmail = true })

const register = (values = {}) => newBrowser().post('/api/auth/register').send({ name: 'Hina Tariq', email: 'hina@example.com', password, password_again: password, ...values })
const logIn = (email, secret = password) => newBrowser().post('/api/auth/login').send({ email, password: secret })
const verify = (token) => newBrowser().post('/api/auth/verify-email').send({ token })

describe('without the confirmation', () => {
  beforeEach(() => { config.confirmsEmail = false })

  test('a new customer logs in right after registering, and no email is sent', async () => {
    const answer = await register({ email: 'quick@example.com' })
    expect([answer.status, answer.body, answer.headers['set-cookie']]).toEqual([201, { result: 'ready' }, undefined])
    expect(mailsTo('quick@example.com')).toEqual([])
    expectError(await logIn('quick@example.com', 'a wrong password'), 401, 'WRONG_LOGIN')
    expect((await logIn('quick@example.com').expect(200)).body.user.role).toBe('customer')
    // Nobody has confirmed this email, and the database does not pretend it.
    expect(one('SELECT email_verified_at FROM users WHERE email = ?', 'quick@example.com')).toMatchObject({ email_verified_at: null })
  })

  test('turning it on later asks these customers for the link too', async () => {
    await register({ email: 'later@example.com' }).expect(201)
    config.confirmsEmail = true
    expectError(await logIn('later@example.com'), 403, 'EMAIL_NOT_VERIFIED')
    await newBrowser().post('/api/auth/resend-verification').send({ email: 'later@example.com' }).expect(200)
    await expect.poll(() => mailsTo('later@example.com').length).toBe(1)
    await verify(tokenIn(mailsTo('later@example.com')[0])).expect(200)
    await logIn('later@example.com').expect(200)
  })
})

describe('email and password', () => {
  test('an account works only after the link in the email was opened, and the link works once', async () => {
    const answer = await register()
    expect([answer.status, answer.body, answer.headers['set-cookie']]).toEqual([201, { result: 'check_email' }, undefined])
    expectError(await logIn('hina@example.com'), 403, 'EMAIL_NOT_VERIFIED')
    expectError(await logIn('hina@example.com', 'a wrong password'), 401, 'WRONG_LOGIN')

    const [mail] = mailsTo('hina@example.com')
    expect(mail).toContain(`${config.siteUrl}/verify-email#`)
    const token = tokenIn(mail)
    // The database holds only the hash of the token.
    expect(all('SELECT token_hash FROM email_tokens').map((row) => row.token_hash)).not.toContain(token)
    expect((await verify(token)).body).toEqual({ result: 'verified' })
    expectError(await verify(token), 400, 'LINK_NOT_VALID')
    const { body } = await logIn('HINA@example.com')
    expect(body).toMatchObject({ user: { name: 'Hina Tariq', role: 'customer' }, kitchen: null })
    expect(JSON.stringify(body)).not.toMatch(/hash|google_id/)
  })

  test('bad input gets a message beside each field', async () => {
    const { body } = await register({ name: '', email: 'not an email', password: 'short', password_again: 'other' })
    expect(Object.keys(body.error.fields).sort()).toEqual(['email', 'name', 'password', 'password_again'])
    expectError(await register({ password_again: 'something else' }), 400, 'VALIDATION_FAILED', { fields: { password_again: 'The two passwords are different.' } })
  })

  test('one email is one account, for owners and customers together', async () => {
    const owner = await newOwner()
    expectError(await register({ email: owner.user.email }), 409, 'EMAIL_TAKEN')
    const answers = await Promise.all([1, 2, 3].map(() => register({ email: 'same@example.com' })))
    expect(answers.map((answer) => answer.status).sort()).toEqual([201, 409, 409])
    expectError(await newBrowser().post('/api/auth/signup').send({ owner_name: 'A', kitchen_name: 'K', place: 'shahkot/shahkot-city', email: 'same@example.com', password }), 409, 'EMAIL_TAKEN')
  })

  test('nobody can choose a role or skip the email', async () => {
    await register({ email: 'sneaky@example.com', role: 'admin', email_verified_at: '2026-01-01', google_id: '1' }).expect(201)
    expect(one('SELECT role, email_verified_at, google_id FROM users WHERE email = ?', 'sneaky@example.com')).toMatchObject({ role: 'customer', email_verified_at: null, google_id: null })
  })

  test('a link ends after 24 hours. A new one can be asked for once a minute and replaces the old one', async () => {
    const email = 'late@example.com'
    await register({ email }).expect(201)
    const resend = () => newBrowser().post('/api/auth/resend-verification').send({ email }).expect(200, { result: 'check_email' })
    await resend()
    expect(mailsTo(email)).toHaveLength(1)
    setTime('2026-12-29T09:00')
    expectError(await verify(tokenIn(mailsTo(email)[0])), 400, 'LINK_NOT_VALID')
    await resend()
    await expect.poll(() => mailsTo(email).length).toBe(2)
    const tokens = mailsTo(email).map(tokenIn)
    expectError(await verify(tokens[0]), 400, 'LINK_NOT_VALID')
    await verify(tokens[1]).expect(200)
    setTime('2026-12-29T10:00')
    await resend()
    await new Promise((done) => { setTimeout(done, 50) })
    expect(mailsTo(email)).toHaveLength(2)
  })

  test('a new password needs the link, and logs out every browser', async () => {
    const customer = await newCustomer()
    const { email } = customer.user
    const forgot = (address) => newBrowser().post('/api/auth/forgot-password').send({ email: address })
    // The answer does not tell who has an account.
    const owner = await newOwner()
    const answers = await Promise.all([email, 'nobody@example.com', owner.user.email].map(forgot))
    expect(new Set(answers.map((answer) => `${answer.status} ${JSON.stringify(answer.body)}`)).size).toBe(1)
    await expect.poll(() => mailsTo(email).length).toBe(2)
    expect(mailsTo(owner.user.email)).toEqual([])

    const token = tokenIn(mailsTo(email)[1])
    // A link for one purpose is worthless for the other.
    expectError(await verify(token), 400, 'LINK_NOT_VALID')
    const reset = () => newBrowser().post('/api/auth/reset-password').send({ token, password: 'a new sentence', password_again: 'a new sentence' })
    await reset().expect(200, { result: 'changed' })
    expectError(await reset(), 400, 'LINK_NOT_VALID')
    expectError(await customer.get('/api/auth/me'), 401, 'NOT_LOGGED_IN')
    expectError(await logIn(email), 401, 'WRONG_LOGIN')
    await logIn(email, 'a new sentence').expect(200)
  })

  test('changing the password needs the old one and ends the other sessions', async () => {
    const customer = await newCustomer()
    const other = newBrowser()
    await other.post('/api/auth/login').send({ email: customer.user.email, password }).expect(200)
    const change = (old_password) => customer.put('/api/customer/password').send({ old_password, password: 'a new sentence', password_again: 'a new sentence' })
    expectError(await change('wrong'), 400, 'VALIDATION_FAILED', { fields: { old_password: 'This is not your password.' } })
    await change(password).expect(200)
    await customer.get('/api/auth/me').expect(200)
    expectError(await other.get('/api/auth/me'), 401, 'NOT_LOGGED_IN')
  })
})

describe('sessions', () => {
  const cookieOf = (answer) => answer.headers['set-cookie']?.[0].split(';')[0]
  const me = (cookie) => newBrowser().get('/api/auth/me').set('Cookie', cookie)

  test('logging out ends the session, so a copied cookie is worthless', async () => {
    const customer = await newCustomer()
    const cookie = cookieOf(await logIn(customer.user.email))
    await me(cookie).expect(200)
    await newBrowser().post('/api/auth/logout').set('Cookie', cookie).expect(200)
    expectError(await me(cookie), 401, 'NOT_LOGGED_IN')
    await customer.get('/api/auth/me').expect(200)
  })

  test('a session gets a new cookie every day, and ends after 7 days without a visit', async () => {
    const customer = await newCustomer()
    const first = cookieOf(await logIn(customer.user.email))
    expect(cookieOf(await me(first))).toBeUndefined()
    setTime('2026-12-29T09:01')
    const second = cookieOf(await me(first))
    expect(second).not.toBe(first)
    // For one minute both work, for requests that were already on their way. The old one is not renewed twice.
    expect(cookieOf(await me(first))).toBeUndefined()
    setTime('2026-12-29T09:03')
    expectError(await me(first), 401, 'NOT_LOGGED_IN')
    await me(second).expect(200)
    setTime('2027-01-05T09:03')
    expectError(await me(second), 401, 'NOT_LOGGED_IN')
  })
})

describe('Google', () => {
  // A small server that plays Google: it changes a code for a signed token.
  const { publicKey, privateKey } = generateKeyPairSync('rsa', { modulusLength: 2048 })
  const stranger = generateKeyPairSync('rsa', { modulusLength: 2048 }).privateKey
  let fake, claims, key, asked
  beforeAll(async () => {
    fake = createServer((request, response) => {
      let body = ''
      request.on('data', (part) => { body += part })
      request.on('end', () => {
        response.setHeader('Content-Type', 'application/json')
        if (request.url === '/certs') return response.end(JSON.stringify({ keys: [{ ...publicKey.export({ format: 'jwk' }), kid: 'k1', alg: 'RS256', use: 'sig' }] }))
        asked = new URLSearchParams(body)
        return response.end(JSON.stringify({ id_token: jwt.sign(claims, key, { algorithm: 'RS256', keyid: 'k1' }) }))
      })
    })
    await new Promise((done) => { fake.listen(0, '127.0.0.1', done) })
    const url = `http://127.0.0.1:${fake.address().port}`
    Object.assign(google, { tokenUrl: `${url}/token`, keysUrl: `${url}/certs` })
  })
  afterAll(() => fake.close())
  beforeEach(() => { config.google = { clientId: 'our-client', clientSecret: 'our-secret' }; key = privateKey })

  /** Plays the browser: opens our address, "logs in" at Google and comes back. */
  async function comeBack(changes = {}, { state, to } = {}) {
    const browser = newBrowser()
    const start = await browser.get('/api/auth/google').query({ to })
    const sent = new URL(start.headers.location).searchParams
    const now = Math.floor(Date.now() / 1000)
    claims = { iss: 'https://accounts.google.com', aud: 'our-client', sub: 'g-1', email: 'sara@example.com', email_verified: true, name: 'Sara Ahmed', picture: 'https://lh3.googleusercontent.com/a/x=s96-c', nonce: sent.get('nonce'), iat: now, exp: now + 3600, ...changes }
    for (const name of Object.keys(claims)) if (claims[name] === undefined) delete claims[name]
    const answer = await browser.get('/api/auth/google/callback').query({ code: 'one-time-code', state: state ?? sent.get('state') })
    return { browser, sent, to: answer.headers.location }
  }

  test('the first login makes a verified account, and the next one finds it again', async () => {
    const first = await comeBack({}, { to: '/portal/orders/cart' })
    expect(first.to).toBe('/portal/orders/cart')
    expect(first.sent.get('code_challenge_method')).toBe('S256')
    expect(asked.get('code_verifier')).toBeTruthy()
    expect(asked.get('redirect_uri')).toBe(first.sent.get('redirect_uri'))
    const { body } = await first.browser.get('/api/auth/me')
    expect(body.user).toMatchObject({ name: 'Sara Ahmed', email: 'sara@example.com', role: 'customer', picture_url: 'https://lh3.googleusercontent.com/a/x=s96-c' })
    // The email at Google may change. The account stays the same.
    const again = await comeBack({ email: 'new-address@example.com' })
    expect((await again.browser.get('/api/auth/me')).body.user.id).toBe(body.user.id)
    const { profile } = (await again.browser.get('/api/customer/profile')).body
    expect(profile).toMatchObject({ has_password: false, has_google: true })
    expectError(await again.browser.put('/api/customer/password').send({ old_password: 'x', password, password_again: password }), 409, 'NO_PASSWORD')
  })

  test.each([
    ['another issuer', { iss: 'https://evil.example' }], ['another website', { aud: 'someone-else' }], ['an old answer', { exp: 1000 }], ['no end', { exp: undefined }],
    ['another attempt', { nonce: 'other' }], ['an unverified email', { email_verified: false }], ['no person', { sub: undefined }],
  ])('%s is refused', async (_name, changes) => {
    const { browser, to } = await comeBack({ sub: 'g-bad', email: 'bad@example.com', ...changes })
    expect(to).toBe('/login?google=failed')
    expectError(await browser.get('/api/auth/me'), 401, 'NOT_LOGGED_IN')
    expect(one('SELECT 1 FROM users WHERE google_id = ?', 'g-bad')).toBeUndefined()
  })

  test('a wrong signature, a wrong state and a missing cookie are refused', async () => {
    key = stranger
    expect((await comeBack({ sub: 'g-bad' })).to).toBe('/login?google=failed')
    key = privateKey
    expect((await comeBack({ sub: 'g-bad' }, { state: 'invented' })).to).toBe('/login?google=failed')
    expect((await newBrowser().get('/api/auth/google/callback').query({ code: 'x', state: 'y' })).headers.location).toBe('/login?google=failed')
  })

  test('a customer with a password keeps one account. An unverified password is dropped', async () => {
    const customer = await newCustomer()
    const linked = await comeBack({ sub: 'g-2', email: customer.user.email })
    expect((await linked.browser.get('/api/auth/me')).body.user.id).toBe(customer.user.id)
    await logIn(customer.user.email).expect(200)

    // Someone registered with an email that is not theirs, and waits for its real owner.
    await register({ email: 'victim@example.com', password: 'attacker password', password_again: 'attacker password' }).expect(201)
    const link = tokenIn(mailsTo('victim@example.com')[0])
    await comeBack({ sub: 'g-3', email: 'victim@example.com' })
    expectError(await logIn('victim@example.com', 'attacker password'), 401, 'WRONG_LOGIN')
    expectError(await verify(link), 400, 'LINK_NOT_VALID')

    // Without the confirmation the stranger can even be logged in already. That login ends too.
    config.confirmsEmail = false
    await register({ email: 'victim2@example.com' }).expect(201)
    const stranger2 = newBrowser()
    await stranger2.post('/api/auth/login').send({ email: 'victim2@example.com', password }).expect(200)
    await comeBack({ sub: 'g-6', email: 'victim2@example.com' })
    expectError(await stranger2.get('/api/auth/me'), 401, 'NOT_LOGGED_IN')
    expectError(await logIn('victim2@example.com'), 401, 'WRONG_LOGIN')
  })

  test('Google never opens an owner or admin account, nor one of another Google user', async () => {
    const owner = await newOwner()
    expect((await comeBack({ sub: 'g-4', email: owner.user.email })).to).toBe('/login?google=taken')
    expect((await comeBack({ sub: 'g-5', email: 'sara@example.com' })).to).toBe('/login?google=taken')
  })

  test('strange pages and pictures are not used', async () => {
    for (const to of ['https://evil.example', '//evil.example', '/\\evil.example', '/portal/../..//evil.example', 'javascript:alert(1)']) expect((await comeBack({}, { to })).to).toBe('/portal')
    const { browser } = await comeBack({ picture: 'https://lh3.googleusercontent.com.evil.example/x.png' })
    expect((await browser.get('/api/auth/me')).body.user.picture_url).toBe('')
  })

  test('without a client ID there is no Google login', async () => {
    expect((await newBrowser().get('/api/auth/options')).body).toEqual({ google: true, emails: 'saved_as_files' })
    config.google = { clientId: null, clientSecret: null }
    expect((await newBrowser().get('/api/auth/options')).body.google).toBe(false)
    expectError(await newBrowser().get('/api/auth/google'), 404, 'GOOGLE_OFF')
  })
})

describe('profile', () => {
  test('a customer changes their name, phone and addresses, but not the email', async () => {
    const customer = await newCustomer()
    const { body } = await customer.put('/api/customer/profile').send({ name: 'Hina T.', phone: '0301 1234567', email: 'other@example.com', role: 'admin' })
    expect(body.profile).toMatchObject({ name: 'Hina T.', phone: '+923011234567', email: customer.user.email, has_password: true, has_google: false })
    expectError(await customer.put('/api/customer/profile').send({ name: '', phone: '123' }), 400, 'VALIDATION_FAILED')

    const add = (label, is_default) => customer.post('/api/customer/addresses').send({ label, place: 'shahkot/shahkot-city', address: `${label} street 1`, is_default })
    await add('Home').expect(201)
    const { addresses } = (await add('Work', true)).body
    expect(addresses.map((row) => [row.label, row.is_default])).toEqual([['Work', true], ['Home', false]])
    const left = (await customer.delete(`/api/customer/addresses/${addresses[0].id}`)).body.addresses
    expect(left).toMatchObject([{ label: 'Home', is_default: true }])

    const other = await newCustomer()
    expectError(await other.put(`/api/customer/addresses/${left[0].id}`).send({ label: 'X', place: 'shahkot/shahkot-city', address: 'Stolen street' }), 404, 'NOT_FOUND')
    expectError(await other.delete(`/api/customer/addresses/${left[0].id}`), 404, 'NOT_FOUND')
    expect((await other.get('/api/customer/profile')).body.addresses).toEqual([])
  })
})

test('a deleted account has no session left', async () => {
  const customer = await newCustomer()
  run('DELETE FROM users WHERE id = ?', customer.user.id)
  expectError(await customer.get('/api/auth/me'), 401, 'NOT_LOGGED_IN')
})
