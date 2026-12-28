import { useState } from 'react'
import { cx } from '../lib/cx.js'

/** The picture from Google, or the first letters of the name. */
export function Avatar({ person, className = 'size-control' }) {
  const [hasFailed, setHasFailed] = useState(false)
  const box = cx('shrink-0 rounded-full', className)
  if (person.picture_url && !hasFailed) return <img src={person.picture_url} alt="" referrerPolicy="no-referrer" className={cx(box, 'object-cover')} onError={() => setHasFailed(true)} />
  const letters = person.name.split(/\s+/).slice(0, 2).map((word) => [...word][0]).join('').toUpperCase()
  return <span aria-hidden="true" className={cx(box, 'inline-flex items-center justify-center bg-turmeric font-semibold text-ink')}>{letters}</span>
}
