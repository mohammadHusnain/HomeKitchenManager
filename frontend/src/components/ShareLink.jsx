import { useRef } from 'react'
import { Copy } from 'lucide-react'
import { Button } from './Button.jsx'
import { Field } from './Field.jsx'
import { Input } from './Inputs.jsx'
import { useToast } from './Toast.jsx'

/** A link of this website with a copy button. */
export function ShareLink({ path, label, help }) {
  const input = useRef(null)
  const toast = useToast()
  const link = `${window.location.origin}${path}`
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link)
      toast.good('Link copied.')
    } catch {
      // Browsers allow copying only on HTTPS or localhost. Selecting the text is the next best thing.
      input.current.querySelector('input').select()
      toast.bad('Copying is blocked here. The link is selected, so copy it by hand.')
    }
  }
  return (
    <div className="flex flex-wrap items-end gap-2">
      <div ref={input} className="min-w-0 flex-1"><Field label={label}><Input readOnly value={link} onFocus={(event) => event.target.select()} /></Field></div>
      <Button look="quiet" icon={Copy} onClick={copy}>Copy link</Button>
      {help && <p className="w-full text-sm text-muted">{help}</p>}
    </div>
  )
}
