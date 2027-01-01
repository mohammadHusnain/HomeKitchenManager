// The way from the website on Vercel to the backend's computer, with real connections. Only Vercel itself is replaced.
import { createServer } from 'node:http'
import { afterAll, beforeAll, beforeEach, expect, test, vi } from 'vitest'
import { WebSocket } from 'ws'
import { createApp } from '../../backend/src/app.js'
import { passGate } from '../../backend/src/lib/gate.js'
import { attachLive } from '../../backend/src/live/server.js'
import { createForwarder } from '../../hosting/forward.js'
import { address as direct, newCustomer, password } from './helpers.js'

const key = 'key-of-the-test'
const listen = (server) => new Promise((done) => { server.listen(0, '127.0.0.1', () => done(`http://127.0.0.1:${server.address().port}`)) })
let backend, sleeper, site, closeLive, customer, seen, servers
let isAwake = true
const wake = vi.fn(async () => { isAwake = true; return sleeper })

beforeAll(async () => {
  customer = await newCustomer()
  const inside = createServer(createApp({ hasLimits: false, gateKey: key }))
  closeLive = attachLive(inside, key)
  backend = await listen(inside)
  // Like the computer on Vercel: asleep it refuses everything, awake it brings all to the backend.
  const around = createServer((request, response) => {
    seen.push(`${request.method} ${request.url}`)
    if (!isAwake) return response.writeHead(410, { 'x-vercel-error': 'SANDBOX_STOPPED' }).end('This sandbox was stopped')
    return inside.emit('request', request, response)
  })
  around.on('upgrade', (request, socket, head) => {
    if (!isAwake) return socket.end('HTTP/1.1 410 Gone\r\nx-vercel-error: SANDBOX_STOPPED\r\nContent-Length: 0\r\nConnection: close\r\n\r\n')
    return inside.emit('upgrade', request, socket, head)
  })
  sleeper = await listen(around)
  const { handle, handleUpgrade } = createForwarder({ wake, key })
  const outside = createServer(handle)
  outside.on('upgrade', handleUpgrade)
  site = await listen(outside)
  servers = [inside, around, outside]
})
beforeEach(() => { seen = []; isAwake = true; wake.mockClear() })
afterAll(() => { closeLive(); for (const server of servers) { server.close(); server.closeAllConnections() } })

const login = (base = site, extra = {}) => fetch(`${base}/api/auth/login`, { method: 'POST', headers: { Origin: site, 'content-type': 'application/json', ...extra }, body: JSON.stringify({ email: customer.user.email, password }) })

test('the backend on Vercel refuses everybody who does not know the key', async () => {
  expect((await fetch(`${backend}/api/health`)).status).toBe(403)
  expect((await fetch(`${backend}/api/health`, { headers: { 'x-gate-key': 'wrong' } })).status).toBe(403)
  expect((await login(backend)).status).toBe(403)
  const socket = new WebSocket(`${backend.replace('http', 'ws')}/api/live`, { headers: { Origin: backend } })
  expect(await new Promise((done) => { socket.on('error', (error) => done(error.message)) })).toContain('403')
  // On a computer there is no key, and everything works as always.
  expect((await fetch(`${direct}/api/health`)).status).toBe(200)
})

test('behind the gate a request looks as if the visitor had come directly', () => {
  const headers = { 'x-gate-key': key, host: 'sb-1.vercel.run', 'x-forwarded-host': 'sb-1.vercel.run', 'x-forwarded-for': '9.9.9.9, 10.0.0.1', 'x-visitor-host': 'our.example', 'x-visitor-address': '203.0.113.7' }
  expect(passGate({ headers }, key)).toBe(true)
  expect(headers).toMatchObject({ host: 'our.example', 'x-forwarded-host': 'our.example', 'x-forwarded-for': '203.0.113.7' })
})

test('through the website a login, its cookie and a private page work', async () => {
  const answer = await login()
  expect(answer.status).toBe(200)
  const cookie = answer.headers.getSetCookie()[0]
  expect(cookie).toContain('HttpOnly')
  const me = await fetch(`${site}/api/auth/me`, { headers: { Cookie: cookie.split(';')[0] } })
  expect((await me.json()).user.email).toBe(customer.user.email)
  expect((await fetch(`${site}/api/customer/orders`)).status).toBe(401)
})

test('another website is still refused, and a visitor cannot send the key or the address of the gate', async () => {
  expect((await login(site, { Origin: 'https://evil.example' })).status).toBe(403)
  expect((await login(site, { Origin: 'https://evil.example', 'x-visitor-host': 'evil.example' })).status).toBe(403)
  expect((await fetch(`${site}/api/health`, { headers: { 'x-gate-key': 'wrong' } })).status).toBe(200)
})

test('a sleeping computer is woken once, and the request arrives exactly one time', async () => {
  isAwake = false
  const answer = await login()
  expect(answer.status).toBe(200)
  expect(wake).toHaveBeenCalledTimes(1)
  expect(seen).toEqual(['POST /api/auth/login', 'POST /api/auth/login'])
})

test('when it cannot be woken, the visitor reads a friendly message', async () => {
  isAwake = false
  vi.spyOn(console, 'error').mockImplementationOnce(() => {})
  wake.mockRejectedValueOnce(new Error('no'))
  const answer = await fetch(`${site}/api/health`)
  expect(answer.status).toBe(503)
  expect((await answer.json()).error.code).toBe('STARTING')
  expect((await fetch(`${site}/api/health`)).status).toBe(200)
})

test('the live connection passes too, also when it has to wake the computer', async () => {
  const cookie = (await login()).headers.getSetCookie()[0].split(';')[0]
  isAwake = false
  const socket = new WebSocket(`${site.replace('http', 'ws')}/api/live`, { headers: { Origin: site, Cookie: cookie } })
  const next = () => new Promise((done, fail) => { socket.once('message', (data) => done(JSON.parse(data))); socket.once('error', fail) })
  expect((await next()).type).toBe('ready')
  const answer = next()
  socket.send('nonsense')
  expect((await answer).code).toBe('UNKNOWN_EVENT')
  const closed = new Promise((done) => { socket.on('close', done) })
  socket.close()
  await closed
  const stranger = new WebSocket(`${site.replace('http', 'ws')}/api/live`, { headers: { Origin: site } })
  expect(await new Promise((done) => { stranger.on('error', (error) => done(error.message)) })).toContain('401')
})
