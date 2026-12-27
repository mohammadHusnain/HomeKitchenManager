import { useState } from 'react'
import { ChevronDown, Eye, EyeOff, Minus, Plus } from 'lucide-react'
import { cx } from '../lib/cx.js'
import { useFieldProps } from './Field.jsx'

const box = 'w-full min-w-0 rounded-control border border-control bg-surface text-ink transition-colors hover:border-primary aria-invalid:border-danger disabled:border-line disabled:bg-page disabled:text-muted'

export function Input({ className, ...rest }) {
  return <input {...useFieldProps()} className={cx(box, 'min-h-control px-3', className)} {...rest} />
}

export function PasswordInput(props) {
  const [isVisible, setIsVisible] = useState(false)
  const Icon = isVisible ? EyeOff : Eye
  return (
    <span className="relative block">
      <Input type={isVisible ? 'text' : 'password'} className="pr-12" {...props} />
      <button type="button" aria-label={isVisible ? 'Hide password' : 'Show password'} aria-pressed={isVisible} onClick={() => setIsVisible(!isVisible)} className="absolute top-0 right-0 flex size-control items-center justify-center rounded-control text-primary hover:text-primary-strong">
        <Icon aria-hidden="true" className="size-icon" />
      </button>
    </span>
  )
}

export function Textarea({ className, rows = 4, ...rest }) {
  return <textarea {...useFieldProps()} rows={rows} className={cx(box, 'px-3 py-2', className)} {...rest} />
}

export function Select({ className, children, ...rest }) {
  return (
    <span className="relative block">
      <select {...useFieldProps()} className={cx(box, 'min-h-control appearance-none py-2 pr-8 pl-3', className)} {...rest}>{children}</select>
      <ChevronDown aria-hidden="true" className="pointer-events-none absolute top-1/2 right-2 size-icon -translate-y-1/2 text-muted" />
    </span>
  )
}

/**
 * A number typed as text, so scrolling the page never changes it.
 * `before` and `after` show a unit, such as Rs or per kg.
 * With `steps`, minus and plus buttons change the number by `stepSize`.
 */
export function NumberInput({ value, onChange, before, after, steps = false, stepSize = 1, min = 0, max = 1000, name = 'number', disabled, className, ...rest }) {
  const field = useFieldProps()
  const count = Number(value) || 0
  const step = (change) => onChange(String(Math.min(max, Math.max(min, count + change))))
  const stepButton = 'flex w-control shrink-0 items-center justify-center text-primary transition-colors hover:bg-primary-tint disabled:text-control disabled:hover:bg-surface'
  return (
    <span className={cx(box, 'focus-frame flex min-h-control items-stretch overflow-clip', field['aria-invalid'] && 'border-danger', className)}>
      {before && <span aria-hidden="true" className="flex items-center pl-3 text-muted">{before}</span>}
      {steps && (
        <button type="button" className={stepButton} aria-label={`Less ${name}`} disabled={disabled || count <= min} onClick={() => step(-stepSize)}>
          <Minus aria-hidden="true" className="size-4" />
        </button>
      )}
      <input
        {...field}
        inputMode="decimal"
        autoComplete="off"
        value={value}
        disabled={disabled}
        onChange={(event) => onChange(event.target.value)}
        // The old number is selected, so typing 20 over a 0 gives 20 and not 020.
        onFocus={(event) => event.target.select()}
        className={cx('w-full min-w-0 bg-surface px-3 tabular-nums disabled:bg-page', steps && 'min-w-8 px-1 text-center font-semibold')}
        {...rest}
      />
      {steps && (
        <button type="button" className={stepButton} aria-label={`More ${name}`} disabled={disabled || count >= max} onClick={() => step(stepSize)}>
          <Plus aria-hidden="true" className="size-4" />
        </button>
      )}
      {after && <span aria-hidden="true" className="flex shrink-0 items-center pr-3 text-muted">{after}</span>}
    </span>
  )
}

export function Checkbox({ label, className, ...rest }) {
  return (
    <label className={cx('inline-flex min-h-control cursor-pointer items-center gap-3', className)}>
      <input type="checkbox" className="size-icon shrink-0 cursor-pointer accent-primary" {...rest} />
      <span>{label}</span>
    </label>
  )
}

/** An on/off switch. `label` is read aloud; the words On and Off are always visible. */
export function Switch({ label, checked, onChange, disabled }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className="inline-flex min-h-control items-center gap-2 rounded-control px-1 font-semibold disabled:text-muted"
    >
      <span className={cx('flex h-6 w-control items-center rounded-full border px-1 transition-colors', checked ? 'border-coriander bg-coriander' : 'border-control bg-surface')}>
        <span className={cx('size-4 rounded-full', checked ? 'translate-x-4 bg-surface' : 'bg-control')} />
      </span>
      <span className="w-6 text-left">{checked ? 'On' : 'Off'}</span>
    </button>
  )
}
