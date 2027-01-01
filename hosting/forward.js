// Brings every request of the website to the backend's computer. When that computer sleeps, it is woken first.
import http from 'node:http'
import https from 'node:https'

// They belong to one connection, or only to Vercel. The next connection makes its own.
const ownToConnection = new Set(['connection', 'keep-alive', 'transfer-encoding', 'upgrade', 'server'])
const isPassedOn = (name) => !ownToConnection.has(name) && !name.startsWith('x-vercel-')

/** The computer sleeps, or it is awake but the backend does not run. In both cases the backend never saw the request. */
const isAsleep = (answer) => String(answer.headers['x-vercel-error'] ?? '').startsWith('SANDBOX_')

const readAll = async (stream) => {
  const parts = []
  for await (const part of stream) parts.push(part)
  return Buffer.concat(parts)
}

/** wake() gives the address of a backend that answers. `key` proves to it that a request comes from here. */
export function createForwarder({ wake, key }) {
  const agents = { 'http:': new http.Agent({ keepAlive: true }), 'https:': new https.Agent({ keepAlive: true }) }
  let address = null

  function ask(request, extra = {}) {
    const target = new URL(request.url, address)
    const headers = Object.fromEntries(Object.entries(request.headers).filter(([name]) => isPassedOn(name)))
    // Vercel writes x-real-ip itself, so a visitor cannot make it up.
    Object.assign(headers, extra, { host: target.host, 'x-gate-key': key, 'x-visitor-address': request.headers['x-real-ip'] ?? '', 'x-visitor-host': request.headers.host })
    const isPlain = target.protocol === 'http:'
    return (isPlain ? http : https).request(target, { method: request.method, headers, agent: extra.upgrade ? undefined : agents[target.protocol] })
  }

  /** Sends it, and once more after waking the computer if it was asleep. */
  async function reach(send) {
    address ??= await wake()
    const answer = await send()
    if (!isAsleep(answer)) return answer
    answer.resume?.()
    address = await wake()
    return send()
  }

  async function handle(request, response) {
    try {
      const body = await readAll(request)
      const answer = await reach(() => new Promise((done, fail) => { ask(request).on('response', done).on('error', fail).end(body) }))
      if (isAsleep(answer)) throw new Error('The backend is still asleep.')
      response.writeHead(answer.statusCode, Object.fromEntries(Object.entries(answer.headers).filter(([name]) => isPassedOn(name))))
      answer.on('error', () => response.destroy())
      answer.pipe(response)
    } catch (error) {
      console.error('Forwarding', error)
      address = null
      if (response.headersSent) return response.destroy()
      response.writeHead(503, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'retry-after': '5' })
      response.end(JSON.stringify({ error: { code: 'STARTING', message: 'The website is just waking up. Please try again in a few seconds.' } }))
    }
  }

  async function handleUpgrade(request, socket, head) {
    socket.on('error', () => socket.destroy())
    try {
      const answer = await reach(() => new Promise((done, fail) => {
        ask(request, { connection: 'Upgrade', upgrade: 'websocket' })
          .on('upgrade', (reply, backend, first) => done({ headers: reply.headers, statusCode: 101, backend, first }))
          .on('response', done).on('error', fail).end()
      }))
      if (!answer.backend) {
        answer.resume()
        return socket.end(`HTTP/1.1 ${answer.statusCode} ${http.STATUS_CODES[answer.statusCode] ?? ''}\r\nConnection: close\r\nContent-Length: 0\r\n\r\n`)
      }
      const { backend, first, headers } = answer
      backend.on('error', () => socket.destroy()).on('close', () => socket.destroy())
      socket.on('close', () => backend.destroy())
      const lines = Object.entries(headers).filter(([name]) => name.startsWith('sec-websocket-')).map(([name, value]) => `${name}: ${value}\r\n`)
      socket.write(`HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\n${lines.join('')}\r\n`)
      socket.write(first)
      backend.write(head)
      socket.pipe(backend).pipe(socket)
    } catch (error) {
      console.error('Forwarding live', error)
      address = null
      socket.destroy()
    }
  }

  return { handle, handleUpgrade }
}
