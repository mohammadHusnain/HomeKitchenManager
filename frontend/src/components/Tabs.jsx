import { useRef } from 'react'
import { cx } from '../lib/cx.js'

/**
 * items: [{ value, label, note, muted }]. Arrow keys move between tabs, as people expect.
 * The panel that changes needs id={panelId}.
 */
export function Tabs({ label, items, value, onChange, panelId, className }) {
  const list = useRef(null)
  const move = (event) => {
    const now = items.findIndex((item) => item.value === value)
    const target = { ArrowRight: now + 1, ArrowLeft: now - 1, Home: 0, End: items.length - 1 }[event.key]
    if (target === undefined) return
    event.preventDefault()
    const index = (target + items.length) % items.length
    onChange(items[index].value)
    list.current.children[index].focus()
  }
  return (
    <div ref={list} role="tablist" aria-label={label} onKeyDown={move} className={cx('flex gap-2 overflow-x-auto p-1', className)}>
      {items.map((item) => {
        const selected = item.value === value
        return (
          <button
            key={item.value}
            type="button"
            role="tab"
            aria-selected={selected}
            aria-controls={panelId}
            tabIndex={selected ? 0 : -1}
            onClick={() => onChange(item.value)}
            className={cx(
              'flex min-h-control shrink-0 flex-col items-center justify-center rounded-control border px-3 py-1 font-semibold transition-colors',
              selected ? 'border-primary bg-primary text-surface' : 'border-line bg-surface hover:border-primary hover:bg-primary-tint',
              !selected && item.muted && 'text-muted',
            )}
          >
            <span className={selected ? 'underline decoration-2 underline-offset-4' : undefined}>{item.label}</span>
            {item.note && <span className="text-sm font-normal">{item.note}</span>}
          </button>
        )
      })}
    </div>
  )
}
