import { createContext, use, useCallback, useEffect, useMemo, useState } from 'react'
import { CircleAlert, CircleCheck, X } from 'lucide-react'
import { IconButton } from './IconButton.jsx'

const ToastContext = createContext(null)

/** const toast = useToast(); toast.good('Saved'); toast.bad('Not saved') */
export const useToast = () => use(ToastContext)

function Toast({ tone, text, onClose }) {
  // Good news disappears by itself. Bad news waits until it is closed.
  useEffect(() => {
    if (tone === 'bad') return undefined
    const timer = setTimeout(onClose, 5000)
    return () => clearTimeout(timer)
  }, [tone, onClose])
  const Icon = tone === 'bad' ? CircleAlert : CircleCheck
  return (
    <div className="toast pointer-events-auto flex w-full items-center gap-3 rounded-card border border-line bg-surface py-1 pr-1 pl-4 shadow-float sm:max-w-form">
      <Icon aria-hidden="true" className={tone === 'bad' ? 'size-icon shrink-0 text-danger' : 'size-icon shrink-0 text-coriander'} />
      <p className="min-w-0 flex-1 py-2">{text}</p>
      <IconButton label="Close message" icon={X} onClick={onClose} />
    </div>
  )
}

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([])
  const close = useCallback((id) => setToasts((list) => list.filter((toast) => toast.id !== id)), [])
  const toast = useMemo(() => {
    const add = (tone) => (text) => setToasts((list) => [...list.slice(-2), { id: crypto.randomUUID?.() ?? String(Math.random()), tone, text }])
    return { good: add('good'), bad: add('bad') }
  }, [])
  return (
    <ToastContext value={toast}>
      {children}
      <div role="status" className="toast-area pointer-events-none fixed inset-x-0 z-50 flex flex-col items-center gap-2 px-4">
        {toasts.map((item) => <ToastItem key={item.id} item={item} close={close} />)}
      </div>
    </ToastContext>
  )
}

function ToastItem({ item, close }) {
  const onClose = useCallback(() => close(item.id), [close, item.id])
  return <Toast tone={item.tone} text={item.text} onClose={onClose} />
}
