import { useEffect, useRef } from 'react'

/**
 * Tells an element where the mouse is: --lean-x and --lean-y go from -1 to 1, and motion.css turns that into 3D.
 * Fingers and reduced motion are left alone.
 */
export function useTilt() {
  const box = useRef(null)
  useEffect(() => {
    const element = box.current
    if (!element || !window.matchMedia('(hover: hover) and (prefers-reduced-motion: no-preference)').matches) return undefined
    let frame = 0
    const move = (event) => {
      if (event.pointerType !== 'mouse') return
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => {
        const area = element.getBoundingClientRect()
        element.style.setProperty('--lean-x', (((event.clientX - area.left) / area.width) * 2 - 1).toFixed(3))
        element.style.setProperty('--lean-y', (((event.clientY - area.top) / area.height) * 2 - 1).toFixed(3))
        element.dataset.leaning = ''
      })
    }
    const rest = () => {
      cancelAnimationFrame(frame)
      delete element.dataset.leaning
      element.style.removeProperty('--lean-x')
      element.style.removeProperty('--lean-y')
    }
    element.addEventListener('pointermove', move)
    element.addEventListener('pointerleave', rest)
    return () => {
      rest()
      element.removeEventListener('pointermove', move)
      element.removeEventListener('pointerleave', rest)
    }
  }, [])
  return box
}
