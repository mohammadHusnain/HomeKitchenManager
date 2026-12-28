import { useEffect } from 'react'
import { useToast } from '../components/Toast.jsx'
import { onLive, startLive, stopLive } from './live.js'
import { addMessage, setOtherRead } from './messages.js'
import { queryClient, useMe, useRefresh } from './queries.js'

/** Keeps the connection open while someone is logged in, and brings every live event into the data of the pages. */
export function useLiveUpdates() {
  const toast = useToast()
  const refresh = useRefresh()
  const { role } = useMe().data.user
  useEffect(() => {
    let wasLost = false
    const isOpen = (conversationId) => window.location.pathname.endsWith(`/${conversationId}`) && document.visibilityState === 'visible'
    const handlers = {
      // After a break, everything on the page is loaded again. That brings what was missed.
      ready: () => { if (wasLost) queryClient.invalidateQueries(); wasLost = false },
      lost: () => { wasLost = true },
      'logged-out': () => { wasLost = true; queryClient.invalidateQueries({ queryKey: ['me'] }) },
      'order:new': ({ customer_name }) => { refresh('orders'); toast.good(`New order from ${customer_name}.`) },
      'order:status': () => refresh(role === 'customer' ? 'myOrders' : 'orders'),
      'notification:new': ({ notification }) => {
        refresh('notifications')
        if (!notification.conversation_id || !isOpen(notification.conversation_id)) toast.good(notification.text)
      },
      'message:new': ({ message }) => {
        addMessage(message)
        refresh('conversations')
        if (role !== 'customer' && message.side === 'customer' && !isOpen(message.conversation_id)) toast.good('A customer wrote to you.')
      },
      'message:read': (event) => {
        const isMine = (event.side === 'customer') === (role === 'customer')
        if (isMine) { refresh('conversations'); refresh('notifications') } else setOtherRead(event)
      },
    }
    const stopListening = onLive((event) => handlers[event.type]?.(event))
    startLive()
    return () => { stopListening(); stopLive() }
  }, [refresh, toast, role])
}
