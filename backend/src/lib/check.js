import { fieldErrors } from '../../../shared/schemas.js'
import { invalid } from './errors.js'

/** Returns clean data, or stops the request with a message for each wrong field. */
export function check(schema, value) {
  const result = schema.safeParse(value ?? {})
  if (!result.success) throw invalid(fieldErrors(result.error))
  return result.data
}
