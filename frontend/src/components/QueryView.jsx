import { ErrorState, Skeleton } from './States.jsx'

/**
 * Loading, error and ready for one request. children(data) draws the page when the data is there.
 * errorHeading is "h1" on pages that have no other title.
 */
export function QueryView({ query, rows = 4, errorHeading, children }) {
  if (query.isPending) return <Skeleton rows={rows} />
  if (query.isError && query.data === undefined) {
    // Trying again cannot help when the backend says that something does not exist.
    const isMissing = query.error.status === 404
    return <ErrorState heading={errorHeading} title={isMissing ? 'Not found' : undefined} message={query.error.message} onRetry={isMissing ? undefined : () => query.refetch()} />
  }
  return children(query.data)
}
