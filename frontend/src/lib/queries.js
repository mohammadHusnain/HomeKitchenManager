// Every request for data, with its name in the cache. Pages use these hooks and never call api.get themselves.
import { QueryClient, keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { matchPath } from 'react-router'
import { useToast } from '../components/Toast.jsx'
import { api, onLoggedOut } from './api.js'

const REFRESH_EVERY = 15_000

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 10_000,
      // Try once more after a lost connection or a server problem. A clear "no" is final.
      retry: (count, error) => count < 1 && (error.status === 0 || error.status >= 500),
    },
  },
})
onLoggedOut(() => queryClient.setQueryData(['me'], null))

/** Remembers who logged in, and forgets everything that another account loaded in this tab. */
export function useStartSession() {
  const client = useQueryClient()
  return (account) => {
    client.removeQueries({ predicate: (query) => query.queryKey[0] !== 'me' })
    client.setQueryData(['me'], account)
  }
}

/** { search: '', week: '2026-12-28' } becomes "?week=2026-12-28". */
const query = (values) => {
  const filled = Object.entries(values).filter(([, value]) => value)
  return filled.length ? `?${new URLSearchParams(filled)}` : ''
}

const me = {
  queryKey: ['me'],
  queryFn: () => api.get('/auth/me').catch((error) => { if (error.status === 401) return null; throw error }),
  staleTime: 60_000,
}
const publicMenu = (slug) => ({ queryKey: ['public-menu', slug], queryFn: () => api.get(`/public/kitchens/${encodeURIComponent(slug)}/menu`) })

/** Asks for the first data while the page's code is still on its way. The page then finds the answer in the cache. */
export function startFirstRequest(path) {
  if (/^\/(app|admin)(\/|$)/.test(path)) queryClient.prefetchQuery(me)
  const kitchen = matchPath('/k/:slug', path)
  if (kitchen) queryClient.prefetchQuery(publicMenu(kitchen.params.slug))
}

/** Who is logged in. The answer is null for a visitor. */
export const useMe = () => useQuery(me)

export const useKitchen = () => useQuery({ queryKey: ['kitchen'], queryFn: () => api.get('/kitchen') })
export const useIngredients = () => useQuery({ queryKey: ['ingredients'], queryFn: async () => (await api.get('/ingredients')).ingredients })
export const useDishes = () => useQuery({ queryKey: ['dishes'], queryFn: () => api.get('/dishes') })
export const useDish = (id) => useQuery({ queryKey: ['dish', id], queryFn: async () => (await api.get(`/dishes/${id}`)).dish, enabled: id !== undefined })
export const useMenu = (week) => useQuery({ queryKey: ['menu', week], queryFn: () => api.get(`/menu${query({ week })}`), placeholderData: keepPreviousData })
export const useDashboard = () => useQuery({ queryKey: ['dashboard'], queryFn: () => api.get('/reports/dashboard'), refetchInterval: REFRESH_EVERY })
export const useReport = (week) => useQuery({ queryKey: ['report', week], queryFn: () => api.get(`/reports/weekly${query({ week })}`), placeholderData: keepPreviousData })

// These two refresh by themselves. TanStack Query pauses the timer while the page is hidden.
export const useOrders = (filters) => useQuery({ queryKey: ['orders', filters], queryFn: () => api.get(`/orders${query(filters)}`), refetchInterval: REFRESH_EVERY, placeholderData: keepPreviousData })
export const useTracking = (code) => useQuery({ queryKey: ['tracking', code], queryFn: async () => (await api.get(`/public/orders/${encodeURIComponent(code)}`)).order, refetchInterval: (state) => (state.state.data ? REFRESH_EVERY : false) })
export const useOrder = (id) => useQuery({ queryKey: ['order', id], queryFn: async () => (await api.get(`/orders/${id}`)).order, enabled: Boolean(id), refetchInterval: REFRESH_EVERY })

export const usePublicMenu = (slug) => useQuery(publicMenu(slug))

export const useAdminOverview = () => useQuery({ queryKey: ['admin', 'overview'], queryFn: () => api.get('/admin/overview') })
export const useAdminMessages = () => useQuery({ queryKey: ['admin', 'messages'], queryFn: async () => (await api.get('/admin/messages')).messages })
export const useAdminKitchens = (search) => useQuery({ queryKey: ['admin', 'kitchens', search], queryFn: async () => (await api.get(`/admin/kitchens${query({ search })}`)).kitchens, placeholderData: keepPreviousData })

/** What else changes when one thing changes. Only these are loaded again. */
const affected = {
  ingredients: ['ingredients', 'dishes', 'dish'],
  dishes: ['dishes', 'dish', 'ingredients', 'menu', 'kitchen'],
  menu: ['menu'],
  orders: ['orders', 'order', 'dashboard', 'report', 'menu'],
  kitchen: ['kitchen', 'me', 'dishes', 'menu'],
  admin: ['admin'],
}

/** const refresh = useRefresh(); await refresh('ingredients') */
export function useRefresh() {
  const client = useQueryClient()
  return (thing) => Promise.all(affected[thing].map((name) => client.invalidateQueries({ queryKey: [name] })))
}

/** A button that changes something: sends it, refreshes what it affects and says what happened. */
export function useAction(send, { changes, success, onDone } = {}) {
  const refresh = useRefresh()
  const toast = useToast()
  return useMutation({
    mutationFn: send,
    onSuccess: async (result, input) => {
      if (changes) await refresh(changes)
      const text = typeof success === 'function' ? success(result, input) : success
      if (text) toast.good(text)
      onDone?.(result, input)
    },
    onError: async (error) => {
      toast.bad(error.message)
      // "Not allowed any more" usually means that this page is out of date.
      if (changes && error.status === 409) await refresh(changes)
    },
  })
}
