import { useSyncExternalStore } from 'react'

const never = () => () => {}

/**
 * False in the ready-made HTML of a public page, true as soon as its script runs.
 * A form must wait for that. Before it, the browser would send the form by itself and put every field into the address.
 */
export const useIsReady = () => useSyncExternalStore(never, () => true, () => false)
