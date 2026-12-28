import { AppError } from '../lib/errors.js'

/** Turns errors of Express itself into ours. */
function known(error) {
  if (error instanceof AppError) return error
  if (error.type === 'entity.too.large') return new AppError(413, 'TOO_LARGE', 'This request is too large.')
  if (error.status === 400) return new AppError(400, 'BAD_JSON', 'The request could not be read.')
  return null
}

/** One error shape for everything. Details of a surprise go to the log, never to the browser. */
export function handleErrors(error, request, response, _next) {
  const answer = known(error) ?? new AppError(500, 'SERVER_ERROR', 'Something went wrong on our side. Please try again.')
  // The log names the route, not the address, because an address can hold a tracking code.
  if (answer.status === 500) console.error(`${request.method} ${request.baseUrl}${request.route?.path ?? ''}`, error)
  response.status(answer.status).json({ error: { code: answer.code, message: answer.message, fields: answer.fields } })
}
