import { useEffect, useRef, useState } from 'react'

/** A real map of one city with its areas and kitchens. A click on an area chooses it. */
export function StreetMap({ city, chosen, kitchens, onChoose }) {
  const box = useRef(null)
  const map = useRef(null)
  const [isReady, setIsReady] = useState(false)
  const [hasProblem, setHasProblem] = useState(false)

  useEffect(() => {
    let isGone = false
    const start = async () => {
      try {
        const { createStreetMap } = await import('../lib/street-map.js')
        if (isGone) return
        map.current = createStreetMap(box.current, { onChoose, onProblem: setHasProblem })
        setIsReady(true)
      } catch {
        if (!isGone) setHasProblem(true)
      }
    }
    // The map is only loaded when the visitor comes near it.
    const watcher = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return
      watcher.disconnect()
      start()
    }, { rootMargin: '400px' })
    watcher.observe(box.current)
    return () => {
      isGone = true
      watcher.disconnect()
      map.current?.remove()
      map.current = null
    }
  }, [onChoose])

  useEffect(() => { if (isReady) map.current?.show({ city, chosen, kitchens }) }, [isReady, city, chosen, kitchens])

  return (
    <>
      <div ref={box} role="region" aria-label={`Map of ${city.name}`} className="street-map w-full overflow-clip rounded-dialog bg-latte" />
      {hasProblem && <p role="status" className="mt-3 text-sm font-medium">The map cannot load right now. The two lists still work.</p>}
    </>
  )
}
