import { useEffect } from 'react'
import { useToast } from '../components/Toast.jsx'
import { onLive, startLive, stopLive, tellLive } from './live.js'
import { addMessage, setOther } from './messages.js'
import { queryClient, refresh, setRiderPlace, useMe } from './queries.js'

const mySide = { customer: 'customer', owner: 'staff', admin: 'staff', rider: 'rider' }
/** What each role sees of an order, by its name in queries.js. */
const myWork = { customer: 'myOrders', owner: 'orders', rider: 'rider', admin: 'admin' }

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
      'order:status': () => refresh(myWork[role]),
      'delivery:changed': () => refresh(myWork[role]),
      'rider:changed': () => refresh(myWork[role]),
      'rider:location': setRiderPlace,
      'notification:new': ({ notification }) => {
        refresh('notifications')
        if (!notification.conversation_id || !isOpen(notification.conversation_id)) toast.good(notification.text)
      },
      'message:new': ({ message }) => {
        addMessage(message)
        // My own message, perhaps from another tab, changes no numbers.
        if (message.side === mySide[role]) { refresh('sent'); return }
        tellLive('message:got', { conversation_id: message.conversation_id, message_id: message.id })
        refresh('conversations')
      },
      'message:read': (event) => {
        if (event.side === mySide[role]) { refresh('conversations'); refresh('notifications') } else setOther('read', event)
      },
      'message:delivered': (event) => setOther('got', event),
    }
    const stopListening = onLive((event) => handlers[event.type]?.(event))
    startLive()
    return () => { stopListening(); stopLive() }
  }, [toast, role])
}
