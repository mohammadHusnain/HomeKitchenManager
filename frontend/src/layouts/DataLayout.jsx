import { Suspense } from 'react'
import { QueryClientProvider } from '@tanstack/react-query'
import { Outlet } from 'react-router'
import { createQueryClient } from '../lib/queries.js'

const client = createQueryClient()

/** Around every page that loads data. The four public pages do not need it, so they stay light. */
export default function DataLayout() {
  return (
    <QueryClientProvider client={client}>
      <Suspense fallback={<div className="min-h-dvh" />}><Outlet /></Suspense>
    </QueryClientProvider>
  )
}
