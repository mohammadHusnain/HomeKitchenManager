import { useCallback, useEffect } from 'react'
import { useMap } from '../lib/useMap.js'

/** A real map of one city with its areas and kitchens. A click on an area chooses it. */
export function StreetMap({ city, chosen, kitchens, onChoose }) {
  const create = useCallback(async (box, onProblem) => {
    const { createStreetMap } = await import('../lib/street-map.js')
    // The page may be gone after the download.
    if (!box?.isConnected) throw new Error('gone')
    return createStreetMap(box, { onChoose, onProblem })
  }, [onChoose])
  const { box, map, hasProblem } = useMap(create)
  useEffect(() => { map?.show({ city, chosen, kitchens }) }, [map, city, chosen, kitchens])

  return (
    <>
      <div ref={box} role="region" aria-label={`Map of ${city.name}`} className="street-map w-full overflow-clip rounded-dialog bg-latte" />
      {hasProblem && <p role="status" className="mt-3 text-sm font-medium">The map cannot load right now. The two lists still work.</p>}
    </>
  )
}
