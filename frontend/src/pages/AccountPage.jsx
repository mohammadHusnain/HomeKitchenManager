import { useEffect } from 'react'
import { Dot } from '../components/Reveal.jsx'
import { cx } from '../lib/cx.js'
import { useTilt } from '../lib/useTilt.js'
import { downloadAccountPages } from '../lazy-pages.js'

/** The account pages: the form on one side, one sentence and a picture that answers to the form on the other. On a phone the picture is a band above the form. */
export function AccountPage({ title, text, after, side, sideLook, scene, children }) {
  const picture = useTilt()
  // The next page is then already here, so one picture can turn into the other.
  useEffect(() => { downloadAccountPages() }, [])
  return (
    <div className="bg-surface">
      <title>{`${title} | Home Kitchen Manager`}</title>
      <div className="mx-auto grid max-w-page gap-8 px-4 pt-4 pb-12 md:px-6 md:pt-8 lg:grid-cols-2 lg:gap-16 lg:py-12">
        <div className="arrive mx-auto w-full max-w-form self-center">
          <h1 className="text-4xl">{title}<Dot /></h1>
          <p className="mt-3 mb-8 text-lg text-muted">{text}</p>
          {children}
          <p className="mt-6 border-t border-line pt-4">{after}</p>
        </div>
        <div ref={picture} aria-hidden="true" className={cx('account-side order-first overflow-clip rounded-dialog lg:order-none', sideLook)}>
          {/* The key starts the words again when the sentence changes. */}
          <p key={side} className="account-words font-medium tracking-tight">{side.split(' ').map((word, index) => <span key={index}><span className="side-word" style={{ '--word': index }}>{word}</span>{' '}</span>)}</p>
          {scene}
        </div>
      </div>
    </div>
  )
}
