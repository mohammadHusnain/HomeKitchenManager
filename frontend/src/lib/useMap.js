import { useEffect, useRef, useState } from 'react'

/**
 * Loads a map when the visitor comes near its box. `create(box, onProblem)` downloads the code and makes the map.
 * Keep `create` outside of the component or in useCallback, because a new one starts a new map.
 */
export function useMap(create) {
  const box = useRef(null)
  const [map, setMap] = useState(null)
  const [hasProblem, setHasProblem] = useState(false)
  useEffect(() => {
    let isGone = false
    let made = null
    const start = async () => {
      try {
        made = await create(box.current, setHasProblem)
        if (isGone) made.remove()
        else setMap(made)
      } catch {
        if (!isGone) setHasProblem(true)
      }
    }
    const watcher = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return
      watcher.disconnect()
      start()
    }, { rootMargin: '400px' })
    watcher.observe(box.current)
    return () => {
      isGone = true
      watcher.disconnect()
      made?.remove()
      setMap(null)
    }
  }, [create])
  return { box, map, hasProblem }
}
