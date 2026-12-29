// Loading, sending and reading messages. They come over the WebSocket, and over the normal API while it is not connected.
import { useInfiniteQuery } from '@tanstack/react-query'
import { api } from './api.js'
import { sendLive, tellLive } from './live.js'
import { queryClient, refresh, useFallback } from './queries.js'

const before = (id) => (id ? `?before=${id}` : '')

export const useConversations = () => useInfiniteQuery({
  queryKey: ['conversations'], initialPageParam: null, queryFn: ({ pageParam }) => api.get(`/conversations${before(pageParam)}`),
  getNextPageParam: (page) => page.next_before, refetchInterval: useFallback(),
})

export const useMessages = (id) => useInfiniteQuery({
  queryKey: ['messages', id], initialPageParam: null, queryFn: ({ pageParam }) => api.get(`/conversations/${id}/messages${before(pageParam)}`),
  getNextPageParam: (page) => page.next_before, refetchInterval: useFallback(),
})

/** Puts a message into its place on the page. The same message can arrive twice, so its id is checked. */
export const addMessage = (message) => queryClient.setQueryData(['messages', message.conversation_id], (data) => {
  if (!data || data.pages.some((page) => page.messages.some((known) => known.id === message.id))) return data
  const [first, ...rest] = data.pages
  return { ...data, pages: [{ ...first, messages: [message, ...first.messages].toSorted((a, b) => b.id - a.id) }, ...rest] }
})

/** The other side has everything up to this message ("got"), or has read it ("read"). */
export const setOther = (what, { conversation_id, message_id }) => queryClient.setQueryData(['messages', conversation_id], (data) => data && {
  ...data, pages: data.pages.map((page) => ({ ...page, conversation: { ...page.conversation, [`other_${what}_id`]: Math.max(page.conversation[`other_${what}_id`], message_id) } })),
})

/**
 * Returns when the message is really saved. If the connection breaks in between, the same message goes over the normal API.
 * Its client_id stays the same, so the backend cannot save it twice.
 */
export async function sendMessage(message) {
  let saved
  try {
    saved = await sendLive(message)
  } catch (error) {
    // A clear "no" from the backend is final.
    if (error.code) throw error
    const { conversation_id, ...rest } = message
    saved = (await api.post(`/conversations/${conversation_id}/messages`, rest)).message
  }
  addMessage(saved)
  refresh('sent')
}

/** A random id. The first way works only on HTTPS and localhost. */
export const newMessageId = () => crypto.randomUUID?.() ?? Array.from(crypto.getRandomValues(new Uint8Array(16)), (byte) => byte.toString(16).padStart(2, '0')).join('')

export async function markRead(conversationId, messageId) {
  if (tellLive('message:read', { conversation_id: conversationId, message_id: messageId })) return
  await api.post(`/conversations/${conversationId}/read`, { message_id: messageId }).catch(() => {})
  refresh('conversations')
  refresh('notifications')
}
