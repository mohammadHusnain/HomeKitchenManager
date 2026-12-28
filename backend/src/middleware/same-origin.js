import { AppError } from '../lib/errors.js'

/** Browsers always send the real Origin, and other websites cannot fake it. */
export const isOwnPage = (origin, host) => URL.canParse(origin ?? '') && new URL(origin).host === host

/** A change must come from our own pages. */
export function sameOrigin(request, _response, next) {
  const onlyReads = ['GET', 'HEAD', 'OPTIONS'].includes(request.method)
  if (!onlyReads && !isOwnPage(request.get('Origin'), request.host)) throw new AppError(403, 'BAD_ORIGIN', 'This request did not come from this website.')
  next()
}
