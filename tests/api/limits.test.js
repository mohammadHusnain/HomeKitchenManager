// Limits against guessing and flooding (D65). This file starts the app with its limits switched on.
import { expect, test } from 'vitest'
import { expectError, password, startApp } from './helpers.js'

const { newBrowser } = startApp({ hasLimits: true })
const answers = async (count, send) => {
  const statuses = []
  for (let index = 0; index < count; index += 1) statuses.push((await send(index)).status)
  return statuses
}

test('password guessing stops after 10 wrong tries, and right ones are not counted', async () => {
  await newBrowser().post('/api/auth/signup').send({ owner_name: 'A', kitchen_name: 'K', email: 'limit@example.com', password }).expect(201)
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
