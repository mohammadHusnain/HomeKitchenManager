import { useEffect, useId, useRef } from 'react'
import { X } from 'lucide-react'
import { cx } from '../lib/cx.js'
import { Alert } from './Alert.jsx'
import { Button } from './Button.jsx'
import { IconButton } from './IconButton.jsx'

/**
 * Built on the browser's own <dialog>. It keeps the focus inside,
 * closes with Escape and gives the focus back to where it was.
 */
function Overlay({ open, onClose, title, className, children }) {
  const ref = useRef(null)
  const titleId = useId()
  useEffect(() => {
    const dialog = ref.current
    if (open && !dialog.open) dialog.showModal()
    if (!open && dialog.open) dialog.close()
  }, [open])
  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onClose={() => open && onClose()}
      onClick={(event) => event.target === ref.current && onClose()}
      className={cx('overlay bg-surface text-ink shadow-float', className)}
    >
      <div className="flex max-h-full flex-col">
        <div className="flex items-center justify-between gap-4 border-b border-line py-2 pr-2 pl-4 md:pl-6">
          <h2 id={titleId} className="min-w-0 text-xl">{title}</h2>
          <IconButton label="Close" icon={X} onClick={onClose} />
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto p-4 md:p-6">{open && children}</div>
      </div>
    </dialog>
  )
}

export function Dialog(props) {
  return <Overlay {...props} className="dialog-size m-auto rounded-dialog" />
}

/** A side panel on computers and a sheet from the bottom on phones. */
export function Drawer(props) {
  return <Overlay {...props} className="overlay-side drawer-size rounded-t-dialog sm:rounded-none" />
}

/** Asks before something that is hard to undo. */
export function ConfirmDialog({ open, onClose, onConfirm, title, confirmLabel, cancelLabel = 'Go back', look = 'danger', loading = false, error, children }) {
  return (
    <Dialog open={open} onClose={onClose} title={title}>
      <div className="flex flex-col gap-4">
        <div>{children}</div>
        {error && <Alert tone="bad">{error}</Alert>}
        <div className="flex flex-wrap justify-end gap-2">
          <Button look="quiet" onClick={onClose}>{cancelLabel}</Button>
          <Button look={look} loading={loading} loadingText="Please wait…" onClick={onConfirm}>{confirmLabel}</Button>
        </div>
      </div>
    </Dialog>
  )
}
