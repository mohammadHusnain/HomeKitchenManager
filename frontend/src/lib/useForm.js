import { useState, useTransition } from 'react'
import { fieldErrors } from '@shared/schemas.js'

/** Waits until the errors are on the page, then moves to the first one. */
const focusFirstError = (form) => requestAnimationFrame(() => form?.querySelector('[aria-invalid="true"]')?.focus())

/**
 * The same behavior for every form: check, send, show errors beside the fields, focus the first one.
 * toRequest turns what was typed into what the backend expects, for example rupees into paisa.
 */
export function useForm({ initial, schema, toRequest = (values) => values, send, onDone }) {
  const [values, setValues] = useState(initial)
  const [errors, setErrors] = useState({})
  const [failed, setFailed] = useState(null)
  const [isRequesting, setIsRequesting] = useState(false)
  // Stays true until everything after the answer is on the screen, also a page that is still downloading.
  // Without it, an impatient person could send the same order twice.
  const [isFinishing, startFinishing] = useTransition()
  const isSending = isRequesting || isFinishing

  const set = (name, value) => {
    setValues((now) => ({ ...now, [name]: value }))
    // Changing a list, such as the recipe, also clears the errors of its rows.
    setErrors((now) => Object.fromEntries(Object.entries(now).filter(([key]) => key !== name && !key.startsWith(`${name}.`))))
  }

  const submit = async (event) => {
    event.preventDefault()
    if (isSending) return
    const form = event.currentTarget
    setFailed(null)
    const checked = schema.safeParse(toRequest(values))
    if (!checked.success) {
      setErrors(fieldErrors(checked.error))
      focusFirstError(form)
      return
    }
    setErrors({})
    setIsRequesting(true)
    try {
      const answer = await send(checked.data)
      startFinishing(() => onDone?.(answer))
    } catch (error) {
      setErrors(error.fields ?? {})
      setFailed(error)
      focusFirstError(form)
    } finally {
      setIsRequesting(false)
    }
  }

  return {
    values, errors, failure: failed?.message ?? '', failureCode: failed?.code, isSending, set, submit,
    field: (name) => ({ name, value: values[name], onChange: (event) => set(name, event.target.value) }),
    number: (name) => ({ name, value: values[name], onChange: (text) => set(name, text) }),
    reset: (next = initial) => { setValues(next); setErrors({}); setFailed(null) },
  }
}
