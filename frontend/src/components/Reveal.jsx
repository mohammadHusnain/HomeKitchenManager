import { useEffect, useRef } from 'react'

/**
 * Fades and lifts its content once, when it scrolls into view.
 * The content is visible by default. Only a running script hides it, and only while it is below the screen.
 */
export function Reveal({ className, children }) {
  const box = useRef(null)
  useEffect(() => {
    const element = box.current
    const staysStill = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (staysStill || element.getBoundingClientRect().top < window.innerHeight) return undefined

    element.dataset.reveal = 'waiting'
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return
      element.dataset.reveal = 'shown'
      observer.disconnect()
    }, { rootMargin: '0px 0px -10% 0px' })
    observer.observe(element)
    return () => {
      observer.disconnect()
      delete element.dataset.reveal
    }
  }, [])
  return <div ref={box} className={className}>{children}</div>
}
