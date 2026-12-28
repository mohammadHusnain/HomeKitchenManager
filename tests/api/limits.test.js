// Limits against guessing and flooding (D65). This file starts the app with its limits switched on.
import { expect, test } from 'vitest'
import { mailsTo, expectError, password, startApp, tokenIn } from './helpers.js'

const { newBrowser } = startApp({ hasLimits: true })
const answers = async (count, send) => {
  const statuses = []
  for (let index = 0; index < count; index += 1) statuses.push((await send(index)).status)
  return statuses
}

// First, because the next test blocks every login from this address.
test('the old password of a customer cannot be guessed through an open login', async () => {
  const email = 'open@example.com'
  const customer = newBrowser()
  await customer.post('/api/auth/register').send({ name: 'Hina', email, password, password_again: password }).expect(201)
  await customer.post('/api/auth/verify-email').send({ token: tokenIn(mailsTo(email)[0]) }).expect(200)
  await customer.post('/api/auth/login').send({ email, password }).expect(200)
  const change = (old_password) => customer.put('/api/customer/password').send({ old_password, password: 'a new sentence', password_again: 'a new sentence' })
  expect(await answers(10, (index) => change(`guess ${index}`))).toEqual(Array(10).fill(400))
  expectError(await change(password), 429, 'TOO_MANY_ATTEMPTS')
})

test('password guessing stops after 10 wrong tries, and right ones are not counted', async () => {
  await newBrowser().post('/api/auth/signup').send({ owner_name: 'A', kitchen_name: 'K', place: 'shahkot/shahkot-city', email: 'limit@example.com', password }).expect(201)
  const logIn = (secret) => newBrowser().post('/api/auth/login').send({ email: 'limit@example.com', password: secret })
  expect(await answers(12, () => logIn(password))).toEqual(Array(12).fill(200))
  expect(await answers(10, () => logIn('wrong password'))).toEqual(Array(10).fill(401))
  expectError(await logIn(password), 429, 'TOO_MANY_ATTEMPTS', { message: 'Too many attempts. Please wait and try again.' })
})

test('guessing tracking codes stops after 20 wrong ones', async () => {
  expect(await answers(20, (index) => newBrowser().get(`/api/public/orders/${index}`))).toEqual(Array(20).fill(404))
  expectError(await newBrowser().get('/api/public/orders/next'), 429, 'TOO_MANY_ATTEMPTS')
})

test('the contact form accepts 5 messages an hour, and mistakes are not counted', async () => {
  const send = (message) => newBrowser().post('/api/public/contact').send({ name: 'Sana', email: 'sana@example.com', message })
  expect(await answers(6, () => send('short'))).toEqual(Array(6).fill(400))
  expect(await answers(6, () => send('A real question about plans.'))).toEqual([201, 201, 201, 201, 201, 429])
})

test('new customer accounts, emails with links and guessed links are limited too', async () => {
  const post = (path, body) => newBrowser().post(`/api/auth/${path}`).send(body)
  const account = (index) => ({ name: 'Sana', email: `flood${index}@example.com`, password, password_again: password })
  expect(await answers(11, (index) => post('register', account(index)))).toEqual([...Array(9).fill(201), 429, 429])
  // One account was already made in the first test. Both ways to ask for an email count together.
  expect(await answers(5, (index) => post('resend-verification', { email: `flood${index}@example.com` }))).toEqual(Array(5).fill(200))
  expect(await answers(6, () => post('forgot-password', { email: 'nobody@example.com' }))).toEqual([...Array(5).fill(200), 429])
  expect(await answers(21, () => post('verify-email', { token: 'x'.repeat(43) }))).toEqual([...Array(20).fill(400), 429])
})
