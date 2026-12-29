import { useEffect, useRef } from 'react'
import { cx } from '../lib/cx.js'

/**
 * Lifts its content into place once, when it scrolls into view. With `stagger`, its children come one after the other.
 * `listRef` is for a parent that needs the element. The content is visible by default. Only a running script hides it, and only while it is below the screen.
 */
export function Reveal({ as: Tag = 'div', stagger = false, listRef, className, children, ...rest }) {
  const own = useRef(null)
  const box = listRef ?? own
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
  }, [box])
  return <Tag ref={box} className={cx(stagger && 'stagger', className)} {...rest}>{children}</Tag>
}

/** A headline that arrives word by word and ends with the green dot of the logo. */
export function Headline({ as = 'h2', dot = true, className, children, ...rest }) {
  const words = children.split(' ')
  return (
    <Reveal as={as} className={cx('words', className)} {...rest}>
      {words.map((word, index) => (
        <span key={index}>
          <span className="word" style={{ '--word': index }}>{word}{dot && index === words.length - 1 && <Dot />}</span>
          {index < words.length - 1 && ' '}
        </span>
      ))}
    </Reveal>
  )
}

/** Decoration at the end of a large headline. */
export const Dot = () => <span aria-hidden="true" className="ml-1 inline-block size-2 rounded-full bg-matcha md:size-3" />
