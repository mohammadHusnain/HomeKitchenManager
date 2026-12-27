// The rules for every form, used twice: the page checks them for quick help,
// and the backend checks them again because a browser can be bypassed.
import { z } from 'zod'

const text = (longest, missing) => z.string({ error: missing }).trim().min(1, missing).max(longest, `Use ${longest} characters or fewer.`)
const name = text(80, 'Enter a name.')
const email = z.string({ error: 'Enter your email.' }).trim().toLowerCase().max(254, 'This email is too long.').pipe(z.email('Enter a valid email, such as name@example.com.'))

export const contactSchema = z.object({
  name,
  email,
  message: z.string({ error: 'Write a message.' }).trim().min(10, 'Write at least 10 characters.').max(2000, 'Use 2,000 characters or fewer.'),
})

/** Turns Zod's result into { field: 'message' }, with one message for each field. */
export function fieldErrors(error) {
  const fields = {}
  for (const issue of error.issues) fields[issue.path.join('.')] ??= issue.message
  return fields
}
