/** createLimiter(20, 10_000) returns allow(key): true for the first 20 calls of a key in 10 seconds. */
export function createLimiter(max, milliseconds) {
  const counts = new Map()
  return (key) => {
    const now = Date.now()
    const entry = counts.get(key)
    if (entry && entry.until > now) {
      entry.count += 1
      return entry.count <= max
    }
    if (counts.size > 10_000) counts.clear()
    counts.set(key, { count: 1, until: now + milliseconds })
    return true
  }
}
