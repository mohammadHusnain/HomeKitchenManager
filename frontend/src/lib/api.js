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

let whenLoggedOut = () => {}
/** queries.js uses this to send the user to the login page when a login has ended. */
export const onLoggedOut = (listener) => { whenLoggedOut = listener }

async function send(method, path, body) {
  if (import.meta.env.DEV && import.meta.env.VITE_USE_FIXTURES === 'true') return (await import('../fixtures/api.js')).sampleApi(method, path, body)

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
  const isJson = response.headers.get('Content-Type')?.includes('json')
  const data = await (isJson ? response.json() : response.text()).catch(() => null)
  if (data?.error?.code === 'NOT_LOGGED_IN') whenLoggedOut()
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

/** Saves a file that needs a login, such as the CSV report. */
export async function download(path, fileName) {
  const text = await send('GET', path)
  const link = document.createElement('a')
  link.href = URL.createObjectURL(new Blob([text], { type: 'text/csv;charset=utf-8' }))
  link.download = fileName
  link.click()
  URL.revokeObjectURL(link.href)
}

/** Loading the page again removes everything private from the browser's memory. */
export async function logOut() {
  await api.post('/auth/logout').catch(() => {})
  window.location.assign('/login')
}
