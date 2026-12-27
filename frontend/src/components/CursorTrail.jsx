import { useRef } from 'react'
import { cx } from '../lib/cx.js'
import { categories } from '../lib/categories.js'
import { CategoryPicture } from './CategoryPicture.jsx'

const DISTANCE = 110
const allowed = () => window.matchMedia('(min-width: 64rem) and (hover: hover) and (prefers-reduced-motion: no-preference)').matches

/**
 * Category pictures follow the mouse and fade. The same six elements are used again and again.
 * They sit behind the content and never catch a click. Elements marked data-no-trail keep them away.
 */
export function CursorTrail({ className, children }) {
  const pictures = useRef([])
  const last = useRef({ x: 0, y: 0, index: 0 })

  const follow = (event) => {
    if (event.pointerType !== 'mouse' || event.target.closest('[data-no-trail]') || !allowed()) return
    const { x, y, index } = last.current
    if (Math.hypot(event.clientX - x, event.clientY - y) < DISTANCE) return
    last.current = { x: event.clientX, y: event.clientY, index: (index + 1) % categories.length }

    const area = event.currentTarget.getBoundingClientRect()
    const place = `translate(${event.clientX - area.left}px, ${event.clientY - area.top}px) translate(-50%, -50%)`
    pictures.current[index].animate(
      [
        { opacity: 0, transform: `${place} scale(0.8)` },
        { opacity: 1, transform: `${place} scale(1)`, offset: 0.25 },
        { opacity: 0, transform: `${place} scale(1)` },
      ],
      { duration: 900, easing: 'cubic-bezier(0.2, 0, 0, 1)' },
    )
  }

  return (
    <div className={cx('relative overflow-clip', className)} onPointerMove={follow}>
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        {categories.map((category, index) => (
          <div key={category.value} ref={(element) => { pictures.current[index] = element }} className="absolute top-0 left-0 opacity-0">
            <CategoryPicture category={category.value} className="size-24" />
          </div>
        ))}
      </div>
      {children}
    </div>
  )
}
