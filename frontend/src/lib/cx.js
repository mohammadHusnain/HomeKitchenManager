/** Joins class names and skips the empty ones. */
export const cx = (...names) => names.filter(Boolean).join(' ')
