import { AppError } from '../lib/errors.js'

const hostOf = (origin) => (URL.canParse(origin) ? new URL(origin).host : null)

/** A change must come from our own pages. Browsers always send the real Origin, and other websites cannot fake it. */
export function sameOrigin(request, _response, next) {
  const onlyReads = ['GET', 'HEAD', 'OPTIONS'].includes(request.method)
  if (!onlyReads && hostOf(request.get('Origin')) !== request.host) throw new AppError(403, 'BAD_ORIGIN', 'This request did not come from this website.')
  next()
}
