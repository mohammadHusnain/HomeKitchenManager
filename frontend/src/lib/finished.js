import { fieldErrors } from '@shared/schemas.js'

/** Which answers of a form are filled in and right, checked while somebody types. The form itself shows errors only after sending. */
export function finishedFields({ values, errors }, schema) {
  const checked = schema.safeParse(values)
  const problems = checked.success ? {} : fieldErrors(checked.error)
  return Object.fromEntries(Object.entries(values).map(([name, value]) => [name, Boolean(value) && !problems[name] && !errors[name]]))
}
