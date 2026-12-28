import { useEffect } from 'react'
import { useBlocker } from 'react-router'
import { ConfirmDialog } from './Dialog.jsx'

/** Asks before unsaved work is lost. Saving goes to the next page with the state { saved: true }. */
export function UnsavedGuard({ when }) {
  const blocker = useBlocker(({ currentLocation, nextLocation }) => when && !nextLocation.state?.saved && currentLocation.pathname !== nextLocation.pathname)

  // The browser shows its own question when the tab is closed or reloaded.
  useEffect(() => {
    if (!when) return undefined
    const warn = (event) => event.preventDefault()
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [when])

  return (
    <ConfirmDialog
      open={blocker.state === 'blocked'}
      onClose={() => blocker.reset?.()}
      onConfirm={() => blocker.proceed()}
      title="Leave without saving?"
      confirmLabel="Leave page"
      cancelLabel="Keep editing"
    >
      Your changes on this page are not saved yet.
    </ConfirmDialog>
  )
}
