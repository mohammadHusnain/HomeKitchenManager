import { useEffect } from 'react'
import { useMap } from '../lib/useMap.js'

const create = async (box, onProblem) => {
  const { createDeliveryMap } = await import('../lib/delivery-map.js')
  // The page may be gone after the download.
  if (!box?.isConnected) throw new Error('gone')
  return createDeliveryMap(box, onProblem)
}

/** The kitchen's area, the customer's area and the rider. Every part may be null. */
export function DeliveryMap({ pickup, dropoff, location, isOld = false }) {
  const { box, map, hasProblem } = useMap(create)
  useEffect(() => { map?.show({ pickup, dropoff, location, isOld }) }, [map, pickup, dropoff, location, isOld])
  return (
    <div>
      <div ref={box} role="region" aria-label="Map of this delivery" className="street-map map-small w-full overflow-clip rounded-card bg-latte" />
      {hasProblem && <p role="status" className="mt-2 text-sm font-medium">The map cannot load right now. The text still says where the delivery is.</p>}
    </div>
  )
}
