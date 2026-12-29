import { Navigate, useLocation } from 'react-router'
import { useMe } from '../lib/queries.js'
import { QueryView } from './QueryView.jsx'

const homes = { admin: '/admin', owner: '/app', customer: '/portal', rider: '/rider' }
export const homeOf = (me) => homes[me.user.role]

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
