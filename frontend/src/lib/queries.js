// Every request for data, with its name in the cache. Pages use these hooks and never call api.get themselves.
import { useCallback } from 'react'
import { QueryClient, keepPreviousData, useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { matchPath } from 'react-router'
import { useToast } from '../components/Toast.jsx'
import { api, onLoggedOut } from './api.js'
import { useLiveStatus } from './live.js'

export const REFRESH_EVERY = 15_000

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
const home = { queryKey: ['home'], queryFn: () => api.get('/customer/home') }

/** Asks for the first data while the page's code is still on its way. The page then finds the answer in the cache. */
export function startFirstRequest(path) {
  if (/^\/(app|admin|portal)(\/|$)/.test(path)) queryClient.prefetchQuery(me)
  if (path === '/portal') queryClient.prefetchQuery(home)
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

// The customer portal. Live events say when something changed, so these ask again by themselves only while the live connection is missing.
const useFallback = () => (useLiveStatus() === 'open' ? false : REFRESH_EVERY)
export const useHome = () => useQuery({ ...home, refetchInterval: useFallback() })
export const useBrowse = (filters) => useQuery({ queryKey: ['browse', filters], queryFn: () => api.get(`/customer/dishes${query(filters)}`), placeholderData: keepPreviousData })
export const useCart = () => useQuery({ queryKey: ['cart'], queryFn: async () => (await api.get('/customer/cart')).cart })
export const useMyOrder = (reference) => useQuery({ queryKey: ['my-order', reference], queryFn: async () => (await api.get(`/customer/orders/${encodeURIComponent(reference)}`)).order, refetchInterval: useFallback() })
export const useProfile = () => useQuery({ queryKey: ['profile'], queryFn: () => api.get('/customer/profile') })
export const useMyOrders = (state) => useInfiniteQuery({
  queryKey: ['my-orders', state], initialPageParam: null, queryFn: ({ pageParam }) => api.get(`/customer/orders${query({ state, before: pageParam })}`),
  getNextPageParam: (page) => page.next_before, refetchInterval: useFallback(),
})
export const useNotifications = () => useInfiniteQuery({
  queryKey: ['notifications'], initialPageParam: null, queryFn: ({ pageParam }) => api.get(`/customer/notifications${query({ before: pageParam })}`),
  getNextPageParam: (page) => page.next_before, refetchInterval: useFallback(),
})
/** Whether this website has a Google login and can send emails. */
export const useAuthOptions = () => useQuery({ queryKey: ['auth-options'], queryFn: () => api.get('/auth/options'), staleTime: Infinity })

/** What else changes when one thing changes. Only these are loaded again. */
const affected = {
  ingredients: ['ingredients', 'dishes', 'dish'],
  dishes: ['dishes', 'dish', 'ingredients', 'menu', 'kitchen'],
  menu: ['menu'],
  orders: ['orders', 'order', 'dashboard', 'report', 'menu'],
  kitchen: ['kitchen', 'me', 'dishes', 'menu'],
  admin: ['admin'],
  cart: ['cart'],
  myOrders: ['my-orders', 'my-order', 'home'],
  profile: ['profile', 'me'],
  conversations: ['conversations'],
  notifications: ['notifications'],
}

/** const refresh = useRefresh(); await refresh('ingredients') */
export function useRefresh() {
  const client = useQueryClient()
  return useCallback((thing) => Promise.all(affected[thing].map((name) => client.invalidateQueries({ queryKey: [name] }))), [client])
}

/** A button that changes something: sends it, refreshes what it affects and says what happened. */
export function useAction(send, { changes, success, onDone, onFail, scope } = {}) {
  const refresh = useRefresh()
  const toast = useToast()
  return useMutation({
    mutationFn: send,
    // Actions with the same scope wait for each other.
    scope: scope && { id: scope },
    onSuccess: async (result, input) => {
      if (changes) await refresh(changes)
      const text = typeof success === 'function' ? success(result, input) : success
      if (text) toast.good(text)
      onDone?.(result, input)
    },
    onError: async (error, input) => {
      onFail?.(error, input)
      toast.bad(error.message)
      // "Not allowed any more" usually means that this page is out of date.
      if (changes && error.status === 409) await refresh(changes)
    },
  })
}
