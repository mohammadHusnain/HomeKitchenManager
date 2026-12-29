import { beforeAll, describe, expect, test } from 'vitest'
import { one } from '../../backend/src/db/connection.js'
import { address, expectError, newAdmin, newBrowser, newOwner, password, setTime } from './helpers.js'

beforeAll(() => setTime('2026-12-28T09:00'))

const signUp = (values = {}) => newBrowser().post('/api/auth/signup').send({ owner_name: 'Ayesha Khan', kitchen_name: "Ayesha's Kitchen", place: 'shahkot/shahkot-city', email: 'ayesha@example.com', password, ...values })

describe('sign up', () => {
  test('X1: a new owner logs in after signing up, and her kitchen is empty', async () => {
    const browser = newBrowser()
    const response = await browser.post('/api/auth/signup').send({ owner_name: ' Ayesha Khan ', kitchen_name: "Ayesha's Kitchen", place: 'shahkot/shahkot-city', email: 'Ayesha@Example.com', password })
    expect(response.status).toBe(201)
    expect(response.body.user).toMatchObject({ name: 'Ayesha Khan', email: 'ayesha@example.com', role: 'owner' })
    expect(response.body.kitchen).toMatchObject({ slug: 'ayeshas-kitchen', plan: 'free', closing_time: '21:00', is_active: true })
    // Signing up alone opens nothing.
    expect(response.headers['set-cookie']).toBeUndefined()
    expectError(await browser.get('/api/dishes'), 401, 'NOT_LOGGED_IN')
    await browser.post('/api/auth/login').send({ email: 'ayesha@example.com', password }).expect(200)
    expect((await browser.get('/api/dishes')).body.dishes).toEqual([])
    expect((await browser.get('/api/ingredients')).body.ingredients).toEqual([])
    expect((await browser.get('/api/orders')).body).toEqual({ days: [], orders: [] })
  })

  test('the login cookie is hidden from scripts, stays on this site and lasts 7 days', async () => {
    await signUp({ email: 'cookie@example.com' })
    const cookie = (await newBrowser().post('/api/auth/login').send({ email: 'cookie@example.com', password })).headers['set-cookie'][0]
    expect(cookie).toMatch(/^session=/)
    for (const part of ['HttpOnly', 'SameSite=Lax', 'Max-Age=604800', 'Path=/']) expect(cookie).toContain(part)
  })

  test('the password is saved only as a hash, and no answer contains it', async () => {
    const response = await signUp({ email: 'hash@example.com' })
    const { password_hash } = one('SELECT password_hash FROM users WHERE email = ?', 'hash@example.com')
    expect(password_hash).toMatch(/^\$2[ab]\$/)
    expect(JSON.stringify(response.body)).not.toContain('hash":')
  })

  test('nobody can choose the admin role', async () => {
    expect((await signUp({ email: 'sneaky@example.com', role: 'admin' })).body.user.role).toBe('owner')
  })

  test('two kitchens with one name get different addresses', async () => {
    const slugs = []
    for (const email of ['a1@example.com', 'a2@example.com']) slugs.push((await signUp({ email, kitchen_name: 'Zaiqa Café' })).body.kitchen.slug)
    expect(slugs).toEqual(['zaiqa-cafe', 'zaiqa-cafe-2'])
    expect((await signUp({ email: 'a3@example.com', kitchen_name: 'گھر کا کھانا' })).body.kitchen.slug).toBe('kitchen')
  })

  test('a used email is refused beside its field', async () => {
    await signUp({ email: 'twice@example.com' })
    const message = 'An account with this email already exists. Try logging in.'
    expectError(await signUp({ email: 'TWICE@example.com' }), 409, 'EMAIL_TAKEN', { message, fields: { email: message } })
  })

  test('two people cannot take one email at the same moment', async () => {
    const answers = await Promise.all([1, 2, 3].map(() => signUp({ email: 'same@example.com' })))
    expect(answers.map((answer) => answer.status).sort()).toEqual([201, 409, 409])
  })

  test('bad input gets a message for every field', async () => {
    const response = await signUp({ owner_name: ' ', kitchen_name: '', place: 'shahkot/shahkot-city', email: 'nobody', password: 'short' })
    expectError(response, 400, 'VALIDATION_FAILED')
    expect(Object.keys(response.body.error.fields).sort()).toEqual(['email', 'kitchen_name', 'owner_name', 'password'])
    expectError(await signUp({ password: 'é'.repeat(37) }), 400, 'VALIDATION_FAILED')
  })
})

describe('login', () => {
  test('X1: a wrong password and an unknown email get the same answer', async () => {
    const owner = await newOwner()
    const wrong = await newBrowser().post('/api/auth/login').send({ email: owner.user.email, password: 'not the password' })
    const unknown = await newBrowser().post('/api/auth/login').send({ email: 'nobody@example.com', password })
    expectError(wrong, 401, 'WRONG_LOGIN', { message: 'The email or password is wrong.' })
    expect(unknown.body).toEqual(wrong.body)
    expect(unknown.status).toBe(401)
  })

  test('works for an owner and for the admin', async () => {
    const owner = await newOwner()
    const response = await newBrowser().post('/api/auth/login').send({ email: owner.user.email.toUpperCase(), password })
    expect(response.status).toBe(200)
    expect(response.body.kitchen.id).toBe(owner.kitchen.id)
    const admin = await newAdmin()
    expect((await admin.get('/api/auth/me')).body).toMatchObject({ user: { role: 'admin' }, kitchen: null })
  })

  test('needs both fields', async () => {
    expectError(await newBrowser().post('/api/auth/login').send({}), 400, 'VALIDATION_FAILED', { fields: { email: 'Enter your email.', password: 'Enter your password.' } })
  })

  test('logging out ends the session', async () => {
    const owner = await newOwner()
    expect((await owner.post('/api/auth/logout')).body).toEqual({ result: 'logged_out' })
    expectError(await owner.get('/api/auth/me'), 401, 'NOT_LOGGED_IN')
  })

  test('a changed or invented cookie is worthless', async () => {
    for (const cookie of ['session=abc', 'session=eyJhbGciOiJub25lIn0.eyJzdWIiOiIxIn0.', 'session=']) {
      expectError(await newBrowser().get('/api/auth/me').set('Cookie', cookie), 401, 'NOT_LOGGED_IN')
    }
  })
})

describe('every request', () => {
  test('a change from another website is refused', async () => {
    const owner = await newOwner()
    for (const origin of ['https://evil.example', 'null', address.replace('127.0.0.1', '127.0.0.1.evil.example')]) {
      expectError(await owner.post('/api/ingredients').set('Origin', origin).send({ name: 'X', unit: 'kg', unit_price_paisa: 1 }), 403, 'BAD_ORIGIN')
    }
    expect((await owner.get('/api/ingredients')).body.ingredients).toEqual([])
  })

  test('unreadable, huge and unknown requests get a plain answer without details', async () => {
    const broken = await newBrowser().post('/api/auth/login').set('Content-Type', 'application/json').send('{"email":')
    expectError(broken, 400, 'BAD_JSON', { message: 'The request could not be read.' })
    expectError(await newBrowser().post('/api/auth/login').send({ email: 'x'.repeat(200_000) }), 413, 'TOO_LARGE')
    expectError(await newBrowser().get('/api/nothing-here'), 404, 'NOT_FOUND')
    expectError(await newBrowser().get('/api/public/orders/%E0%A4%A'), 400, 'BAD_JSON')
    expect(JSON.stringify(broken.body)).not.toMatch(/SyntaxError|node_modules|\.js/)
  })

  test('answers carry the security headers and are never cached', async () => {
    const { headers } = await newBrowser().get('/api/auth/me')
    expect(headers['content-security-policy']).toContain("default-src 'self'")
    expect(headers['x-frame-options']).toBe('DENY')
    expect(headers['x-content-type-options']).toBe('nosniff')
    expect(headers['cache-control']).toBe('no-store')
    expect(headers['x-powered-by']).toBeUndefined()
  })
})
