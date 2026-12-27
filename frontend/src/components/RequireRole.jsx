import { Navigate, useLocation } from 'react-router'
import { useMe } from '../lib/queries.js'
import { QueryView } from './QueryView.jsx'

export const homeOf = (me) => (me.user.role === 'admin' ? '/admin' : '/app')

/**
 * Sends visitors to the login page, and back to the page they wanted afterwards.
 * This is only for comfort. The backend checks the real rights on every request.
 */
export function RequireRole({ role, children }) {
  const me = useMe()
  const { pathname, search } = useLocation()
  return (
    <QueryView query={me}>
      {(data) => {
        if (!data) return <Navigate to="/login" state={{ from: pathname + search }} replace />
        if (data.user.role !== role) return <Navigate to={homeOf(data)} replace />
        return children
      }}
    </QueryView>
  )
}
