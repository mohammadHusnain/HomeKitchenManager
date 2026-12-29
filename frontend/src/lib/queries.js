// Every request for data, with its name in the cache. Pages use these hooks and never call api.get themselves.
import { QueryClient, keepPreviousData, useInfiniteQuery, useMutation, useQuery } from '@tanstack/react-query'
import { matchPath } from 'react-router'
import { useToast } from '../components/Toast.jsx'
import { api, onLoggedOut } from './api.js'
import { currentPlace, usePlace } from './place.js'
import { useLiveStatus } from './live.js'
import { withNewest } from './tracking.js'

const REFRESH_EVERY = 15_000

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 10_000,
      // Live events already bring every change, so coming back to the window needs no question.
      refetchOnWindowFocus: false,
      // Try once more after a lost connection or a server problem. A clear "no" is final.
      retry: (count, error) => count < 1 && (error.status === 0 || error.status >= 500),
    },
  },
})
onLoggedOut(() => queryClient.setQueryData(['me'], null))

/** The last place from a live event, for each order. */
const livePlaces = new Map()
const placeIn = (order) => ({ ...order, delivery: withNewest(order.delivery, livePlaces.get(order.reference)) })

/** Remembers who logged in, and forgets everything that another account loaded in this tab. */
export function startSession(account) {
  livePlaces.clear()
  queryClient.removeQueries({ predicate: (query) => query.queryKey[0] !== 'me' })
  queryClient.setQueryData(['me'], account)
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
const publicMenu = (slug) => ({ queryKey: ['public-menu', slug], queryFn: () => api.get(`/public/kitchens/${encodeURIComponent(slug)}/menu`), refetchOnWindowFocus: true })
const home = (place) => ({ queryKey: ['home', place], queryFn: () => api.get(`/customer/home${query({ place })}`) })

/** Live events say when something changed. Only while the live connection is missing, pages ask again by themselves. */
export const useFallback = () => (useLiveStatus() === 'open' ? false : REFRESH_EVERY)

/** Asks for the first data while the page's code is still on its way. The page then finds the answer in the cache. */
export function startFirstRequest(path) {
  if (/^\/(app|admin|portal|rider)(\/|$)/.test(path)) queryClient.prefetchQuery(me)
  if (path === '/portal') queryClient.prefetchQuery(home(currentPlace()))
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
export const useDashboard = () => useQuery({ queryKey: ['dashboard'], queryFn: () => api.get('/reports/dashboard'), refetchInterval: useFallback() })
export const useReport = (week) => useQuery({ queryKey: ['report', week], queryFn: () => api.get(`/reports/weekly${query({ week })}`), placeholderData: keepPreviousData })

export const useOrders = (filters) => useQuery({ queryKey: ['orders', filters], queryFn: () => api.get(`/orders${query(filters)}`), refetchInterval: useFallback(), placeholderData: keepPreviousData })
// A guest has no login and so no live connection. TanStack Query pauses the timer while the page is hidden.
export const useTracking = (code) => useQuery({ queryKey: ['tracking', code], queryFn: async () => (await api.get(`/public/orders/${encodeURIComponent(code)}`)).order, refetchInterval: (state) => (state.state.data ? REFRESH_EVERY : false) })
export const useOrder = (id) => useQuery({ queryKey: ['order', id], queryFn: async () => placeIn((await api.get(`/orders/${id}`)).order), enabled: Boolean(id), refetchInterval: useFallback() })

export const usePublicMenu = (slug) => useQuery(publicMenu(slug))

export const useAdminOverview = () => useQuery({ queryKey: ['admin', 'overview'], queryFn: () => api.get('/admin/overview') })
export const useAdminMessages = () => useQuery({ queryKey: ['admin', 'messages'], queryFn: async () => (await api.get('/admin/messages')).messages })
export const useAdminKitchens = (search) => useQuery({ queryKey: ['admin', 'kitchens', search], queryFn: async () => (await api.get(`/admin/kitchens${query({ search })}`)).kitchens, placeholderData: keepPreviousData })

// The customer portal
export const useHome = () => useQuery({ ...home(usePlace()), refetchInterval: useFallback(), placeholderData: keepPreviousData })
export const useBrowse = (filters) => useQuery({ queryKey: ['browse', filters], queryFn: () => api.get(`/customer/dishes${query(filters)}`), placeholderData: keepPreviousData })
export const useBrowseKitchens = (filters) => useQuery({ queryKey: ['browse-kitchens', filters], queryFn: () => api.get(`/customer/kitchens${query(filters)}`), placeholderData: keepPreviousData })
export const useCart = () => useQuery({ queryKey: ['cart'], queryFn: async () => (await api.get('/customer/cart')).cart })
export const useMyOrder = (reference) => useQuery({ queryKey: ['my-order', reference], queryFn: async () => placeIn((await api.get(`/customer/orders/${encodeURIComponent(reference)}`)).order), refetchInterval: useFallback() })
export const useProfile = () => useQuery({ queryKey: ['profile'], queryFn: () => api.get('/customer/profile') })
export const useMyOrders = (state) => useInfiniteQuery({
  queryKey: ['my-orders', state], initialPageParam: null, queryFn: ({ pageParam }) => api.get(`/customer/orders${query({ state, before: pageParam })}`),
  getNextPageParam: (page) => page.next_before, refetchInterval: useFallback(),
})

/** The rider's own account, with { status, shares_location, active_deliveries … }. */
export const useRider = () => useQuery({ queryKey: ['rider', 'me'], queryFn: async () => (await api.get('/rider/me')).rider, refetchInterval: useFallback() })
/** `state` is requests, active, completed or cancelled. */
export const useRiderDeliveries = (state) => useQuery({ queryKey: ['rider', 'deliveries', state], queryFn: async () => (await api.get(`/rider/deliveries?state=${state}`)).deliveries, refetchInterval: useFallback() })
export const useRiderDelivery = (reference) => useQuery({ queryKey: ['rider', 'delivery', reference], queryFn: async () => (await api.get(`/rider/deliveries/${encodeURIComponent(reference)}`)).delivery, refetchInterval: useFallback() })

export const useAdminRiders = () => useQuery({ queryKey: ['admin', 'riders'], queryFn: async () => (await api.get('/admin/riders')).riders, refetchInterval: useFallback() })
export const useAdminDeliveries = (filters) => useQuery({ queryKey: ['admin', 'deliveries', filters], queryFn: async () => (await api.get(`/admin/deliveries${query(filters)}`)).deliveries, refetchInterval: useFallback(), placeholderData: keepPreviousData })
export const useAdminDelivery = (reference) => useQuery({ queryKey: ['admin', 'delivery', reference], queryFn: async () => withNewest((await api.get(`/admin/deliveries/${encodeURIComponent(reference)}`)).delivery, livePlaces.get(reference)), refetchInterval: useFallback() })

/** The rider moved. The new place goes straight into the pages that show this order, so nothing has to be loaded again. */
export function setRiderPlace({ reference, order_id, location }) {
  livePlaces.set(reference, location)
  const move = (order) => order && { ...order, delivery: order.delivery && { ...order.delivery, location } }
  queryClient.setQueryData(['my-order', reference], move)
  queryClient.setQueriesData({ queryKey: ['order'] }, (order) => (order?.id === order_id ? move(order) : order))
  queryClient.setQueryData(['admin', 'delivery', reference], (delivery) => delivery && { ...delivery, location })
}

/** The numbers in the menu, for every role: { messages, notifications, cart }. */
export const useCounts = () => useQuery({ queryKey: ['counts'], queryFn: () => api.get('/notifications/counts'), refetchInterval: useFallback() }).data ?? { messages: 0, notifications: 0, cart: 0 }
/** The list is loaded when the bell is opened, not before. */
export const useNotifications = (isOpen) => useInfiniteQuery({
  queryKey: ['notifications'], initialPageParam: null, queryFn: ({ pageParam }) => api.get(`/notifications${query({ before: pageParam })}`),
  getNextPageParam: (page) => page.next_before, refetchInterval: useFallback(), enabled: isOpen,
})
/** Whether this website has a Google login and can send emails. */
export const useAuthOptions = () => useQuery({ queryKey: ['auth-options'], queryFn: () => api.get('/auth/options'), staleTime: Infinity })

/** What else changes when one thing changes. Only these are loaded again. */
const affected = {
  ingredients: ['ingredients', 'dishes', 'dish', 'dashboard'],
  dishes: ['dishes', 'dish', 'ingredients', 'menu', 'kitchen', 'dashboard'],
  menu: ['menu', 'dashboard'],
  // A conversation with the rider closes together with the delivery.
  orders: ['orders', 'order', 'dashboard', 'report', 'menu', 'messages'],
  kitchen: ['kitchen', 'me', 'dishes', 'menu', 'dashboard'],
  admin: ['admin'],
  rider: ['rider', 'messages'],
  cart: ['cart', 'counts'],
  myOrders: ['my-orders', 'my-order', 'home', 'messages'],
  profile: ['profile', 'me'],
  sent: ['conversations'],
  conversations: ['conversations', 'counts'],
  notifications: ['notifications', 'counts'],
}

const names = new Set()
let round = null
/**
 * await refresh('ingredients') loads everything again that depends on ingredients and is on the screen.
 * One click often leads to an answer and a live event at almost the same moment. Both wait here for 50 ms, so the data is loaded once.
 */
export function refresh(thing) {
  affected[thing].forEach((name) => names.add(name))
  round ??= new Promise((resolve) => { setTimeout(resolve, 50) }).then(() => {
    const now = [...names]
    names.clear()
    round = null
    return Promise.all(now.map((name) => queryClient.invalidateQueries({ queryKey: [name] })))
  })
  return round
}

/** Changing the cart answers with the whole new cart, so nothing has to be loaded again. */
export function setCart(cart) {
  queryClient.setQueryData(['cart'], cart)
  queryClient.setQueryData(['counts'], (counts) => counts && { ...counts, cart: cart.portions })
}

/** A button that changes something: sends it, refreshes what it affects and says what happened. */
export function useAction(send, { changes, success, onDone, onFail, scope } = {}) {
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
