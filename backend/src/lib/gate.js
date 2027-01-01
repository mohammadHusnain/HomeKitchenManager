// On Vercel the backend has its own address, which anybody could find. There it only listens to our website, which knows the key.

/** False for a stranger. For the website, the request then looks as if the visitor had come directly. */
export function passGate(request, key) {
  if (!key) return true
  if (request.headers['x-gate-key'] !== key) return false
  request.headers['x-forwarded-for'] = request.headers['x-visitor-address']
  // Vercel names its own computer in x-forwarded-host, and Express believes that more than host.
  request.headers.host = request.headers['x-forwarded-host'] = request.headers['x-visitor-host']
  return true
}
