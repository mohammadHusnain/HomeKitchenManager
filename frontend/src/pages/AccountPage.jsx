import { Plate } from '../components/Photo.jsx'
import { Dot } from '../components/Reveal.jsx'
import { cx } from '../lib/cx.js'
import { useTilt } from '../lib/useTilt.js'

/** Login and Sign up: the form on one side, a bowl and one sentence on the other. */
export function AccountPage({ title, text, after, side, sideLook, plate, children }) {
  const picture = useTilt()
  return (
    <div className="bg-surface">
      <title>{`${title} | Home Kitchen Manager`}</title>
      <div className="mx-auto grid max-w-page gap-12 px-4 py-8 md:px-6 md:py-12 lg:grid-cols-2 lg:gap-16">
        <div className="arrive mx-auto w-full max-w-form self-center">
          <h1 className="text-4xl">{title}<Dot /></h1>
          <p className="mt-3 mb-8 text-lg text-muted">{text}</p>
          {children}
          <p className="mt-6 border-t border-line pt-4">{after}</p>
        </div>
        <div ref={picture} className={cx('account-side relative hidden overflow-clip rounded-dialog p-12 lg:block', sideLook)}>
          <p className="text-5xl font-medium tracking-tight">{side.split(' ').map((word, index) => <span key={index}><span className="side-word" style={{ '--word': index }}>{word}</span>{' '}</span>)}</p>
          <div aria-hidden="true" className="account-plate"><div className="side-lean"><Plate name={plate} sizes="38rem" className="roll-in" /><span className="steam" /><span className="steam" /><span className="steam" /></div></div>
        </div>
      </div>
    </div>
  )
}
