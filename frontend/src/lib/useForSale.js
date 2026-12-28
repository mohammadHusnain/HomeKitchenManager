import { useCallback, useEffect, useRef, useState } from 'react'
import { api } from './api.js'
import { currentPlace, usePlace } from './place.js'

/**
 * The dishes that customers can order now for the chosen place, and all kitchens for the map.
 * The landing page loads them once for all its sections, and again when another place is chosen.
 */
export function useForSale() {
  const place = usePlace()
  const [state, setState] = useState({ status: 'loading', dishes: [], kitchens: [] })
  const asked = useRef(null)
  const load = useCallback(() => {
    const wanted = currentPlace()
    asked.current = wanted
    // A slow answer for an older choice must not replace the newer one.
    const save = (next) => { if (asked.current === wanted) setState(next) }
    return api.get(`/public/dishes${wanted && `?place=${encodeURIComponent(wanted)}`}`).then(
      ({ dishes, kitchens }) => save({ status: 'ready', dishes, kitchens, place: wanted }),
      (error) => save({ status: 'failed', dishes: [], kitchens: [], message: error.message }),
    )
  }, [])
  useEffect(() => { if (asked.current !== currentPlace()) load() }, [load, place])
  const retry = () => { setState({ status: 'loading', dishes: [], kitchens: [] }); load() }
  return { ...state, retry }
}
