import { createContext, use, useId } from 'react'
import { Check, CircleAlert } from 'lucide-react'
import { cx } from '../lib/cx.js'

const FieldContext = createContext(null)

/** The id and messages of the surrounding Field, ready to spread on an input. */
export function useFieldProps() {
  const field = use(FieldContext)
  if (!field) return {}
  return { id: field.id, 'aria-describedby': field.describedBy, 'aria-invalid': field.invalid || undefined, 'aria-required': field.required || undefined }
}

/** Connects a label, a help text and an error to the input inside it. `done` draws a check beside the label as soon as the answer is right. */
export function Field({ label, help, error, done, required = false, hideLabel = false, className, children }) {
  const id = useId()
  const describedBy = [help && `${id}-help`, error && `${id}-error`].filter(Boolean).join(' ') || undefined
  return (
    <FieldContext value={{ id, describedBy, invalid: Boolean(error), required }}>
      <div className={cx('flex min-w-0 flex-col gap-1', className)}>
        <span className={cx('flex items-center gap-2', hideLabel && 'sr-only')}>
          <label htmlFor={id} className="font-semibold">{label}</label>
          {done !== undefined && <Check aria-hidden="true" strokeWidth={3} className="field-done size-4 text-leaf" data-shown={done || undefined} />}
        </span>
        {children}
        {help && <p id={`${id}-help`} className="text-sm text-muted">{help}</p>}
        {error && (
          <p id={`${id}-error`} className="flex items-start gap-1 text-sm font-semibold text-danger">
            <CircleAlert aria-hidden="true" className="mt-1 size-3 shrink-0" />
            {error}
          </p>
        )}
      </div>
    </FieldContext>
  )
}
