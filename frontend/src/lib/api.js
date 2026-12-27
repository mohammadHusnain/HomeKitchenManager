// The only file that talks to the backend.

export class ApiError extends Error {
  constructor({ status = 0, code, message, fields }) {
    super(message)
    this.status = status
    this.code = code
    this.fields = fields ?? {}
  }
}

const noConnection = { code: 'NO_CONNECTION', message: 'No connection. Check your internet and try again.' }
const notReadable = { code: 'UNKNOWN', message: 'Something went wrong. Please try again.' }

async function send(method, path, body) {
  let response
  try {
    response = await fetch(`/api${path}`, {
      method,
      headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    })
  } catch {
    throw new ApiError(noConnection)
  }
  if (response.status === 204) return null
  const data = await response.json().catch(() => null)
  if (!response.ok) throw new ApiError({ ...notReadable, ...data?.error, status: response.status })
  return data
}

export const api = {
  get: (path) => send('GET', path),
  post: (path, body = {}) => send('POST', path, body),
  put: (path, body) => send('PUT', path, body),
  patch: (path, body) => send('PATCH', path, body),
  delete: (path) => send('DELETE', path),
}
