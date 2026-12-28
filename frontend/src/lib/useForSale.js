import { useCallback, useEffect, useState } from 'react'
import { api } from './api.js'

/** The dishes that customers can order now, from all open kitchens. The landing page loads them once for all its sections. */
export function useForSale() {
  const [state, setState] = useState({ status: 'loading', dishes: [] })
  const load = useCallback(() => api.get('/public/dishes').then(
    ({ dishes }) => setState({ status: 'ready', dishes }),
    (error) => setState({ status: 'failed', dishes: [], message: error.message }),
  ), [])
  useEffect(() => { load() }, [load])
  const retry = () => { setState({ status: 'loading', dishes: [] }); load() }
  return { ...state, retry }
}
