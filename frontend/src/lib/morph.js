import { flushSync } from 'react-dom'

/**
 * Makes a change of the page that the browser shows as one move: elements with a view-transition-name glide to their new place.
 * Browsers without this ability, and people who want no motion, get the change at once.
 */
export function morph(change) {
  if (!document.startViewTransition || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return change()
  const move = document.startViewTransition(() => flushSync(change))
  // A second click ends the first move early. That is fine.
  move.ready.catch(() => {})
  return move.finished.catch(() => {})
}
