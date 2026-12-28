import { useEffect } from 'react'
import { useToast } from '../components/Toast.jsx'
import { onLive, startLive, stopLive } from './live.js'
import { addMessage, setOtherRead } from './messages.js'
import { queryClient, refresh, useMe } from './queries.js'

/** Keeps the connection open while someone is logged in, and brings every live event into the data of the pages. */
export function useLiveUpdates() {
  const toast = useToast()
  const { role } = useMe().data.user
  useEffect(() => {
    let wasLost = false
    const isOpen = (conversationId) => window.location.pathname.endsWith(`/${conversationId}`) && document.visibilityState === 'visible'
    const handlers = {
      // After a break, everything on the page is loaded again. That brings what was missed.
      ready: () => { if (wasLost) queryClient.invalidateQueries(); wasLost = false },
      lost: () => { wasLost = true },
      'logged-out': () => { wasLost = true; queryClient.invalidateQueries({ queryKey: ['me'] }) },
      'order:new': () => refresh('orders'),
      'order:status': () => refresh(role === 'customer' ? 'myOrders' : 'orders'),
      'notification:new': ({ notification }) => {
        refresh('notifications')
        if (!notification.conversation_id || !isOpen(notification.conversation_id)) toast.good(notification.text)
      },
      'message:new': ({ message }) => {
        addMessage(message)
        // My own message, perhaps from another tab, changes no numbers.
        refresh((message.side === 'customer') === (role === 'customer') ? 'sent' : 'conversations')
      },
      'message:read': (event) => {
        const isMine = (event.side === 'customer') === (role === 'customer')
        if (isMine) { refresh('conversations'); refresh('notifications') } else setOtherRead(event)
      },
    }
    const stopListening = onLive((event) => handlers[event.type]?.(event))
    startLive()
    return () => { stopListening(); stopLive() }
  }, [toast, role])
}
