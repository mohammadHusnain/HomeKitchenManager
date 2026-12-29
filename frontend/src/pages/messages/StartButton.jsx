import { LifeBuoy, MessageCircle } from 'lucide-react'
import { useNavigate } from 'react-router'
import { Button } from '../../components/Button.jsx'
import { api } from '../../lib/api.js'
import { useAction } from '../../lib/queries.js'

/** Opens the conversation. The backend makes it when it does not exist yet. `base` is the messages page of this portal. */
function StartButton({ base, about, children, ...rest }) {
  const navigate = useNavigate()
  const start = useAction(() => api.post('/conversations', about), { onDone: ({ conversation }) => navigate(`${base}/${conversation.id}`) })
  return <Button look="quiet" {...rest} loading={start.isPending} loadingText="Opening…" onClick={() => start.mutate()}>{children}</Button>
}

export const SupportButton = (props) => <StartButton icon={LifeBuoy} {...props} base="/portal/messages" about={{ kind: 'support' }}>Write to support</StartButton>

export const KitchenMessageButton = ({ slug, ...props }) => <StartButton icon={MessageCircle} {...props} base="/portal/messages" about={{ kind: 'kitchen', kitchen_slug: slug }} />

/** With the rider of an order. `kind` says who the two sides are: customer_rider or kitchen_rider. */
export function RiderMessageButton({ base, kind, reference, children, ...rest }) {
  return <StartButton icon={MessageCircle} {...rest} base={base} about={{ kind, order_reference: reference }}>{children}</StartButton>
}

export function OrderMessageButton({ base, reference, children, ...rest }) {
  return <StartButton icon={MessageCircle} {...rest} base={base} about={{ kind: 'order', order_reference: reference }}>{children}</StartButton>
}
