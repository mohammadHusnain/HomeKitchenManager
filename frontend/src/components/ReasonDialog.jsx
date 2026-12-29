import { useState } from 'react'
import { Button } from './Button.jsx'
import { Dialog } from './Dialog.jsx'
import { Field } from './Field.jsx'
import { Textarea } from './Inputs.jsx'

/** Asks why, before a step that others must understand. `choices` are common reasons that fill the box with one click. */
export function ReasonDialog({ open, onClose, title, children, ...form }) {
  return <Dialog open={open} onClose={onClose} title={title}><ReasonForm onClose={onClose} text={children} {...form} /></Dialog>
}

function ReasonForm({ onClose, onConfirm, text, confirmLabel, choices = [], isOptional = false, look = 'danger', loading = false, error }) {
  const [reason, setReason] = useState('')
  const [isMissing, setIsMissing] = useState(false)
  const submit = (event) => {
    event.preventDefault()
    if (!reason.trim() && !isOptional) { setIsMissing(true); return }
    if (!loading) onConfirm(reason.trim())
  }
  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-4">
      {text && <div>{text}</div>}
      {choices.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {choices.map((choice) => <Button key={choice} look="quiet" onClick={() => { setReason(choice); setIsMissing(false) }}>{choice}</Button>)}
        </div>
      )}
      <Field label={isOptional ? 'Reason (optional)' : 'Reason'} error={isMissing ? 'Say why, so that everybody understands it.' : error}>
        <Textarea dir="auto" maxLength={300} value={reason} onChange={(event) => { setReason(event.target.value); setIsMissing(false) }} />
      </Field>
      <div className="flex flex-wrap justify-end gap-2">
        <Button look="quiet" onClick={onClose}>Go back</Button>
        <Button type="submit" look={look} loading={loading} loadingText="Please wait…">{confirmLabel}</Button>
      </div>
    </form>
  )
}
