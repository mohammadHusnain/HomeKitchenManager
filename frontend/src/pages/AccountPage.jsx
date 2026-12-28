import { Plate } from '../components/Photo.jsx'
import { Dot } from '../components/Reveal.jsx'
import { cx } from '../lib/cx.js'

/** Login and Sign up: the form on one side, a bowl and one sentence on the other. */
export function AccountPage({ title, text, after, side, sideLook, plate, children }) {
  return (
    <div className="bg-surface">
      <title>{`${title} | Home Kitchen Manager`}</title>
      <div className="mx-auto grid max-w-page gap-12 px-4 py-8 md:px-6 md:py-12 lg:grid-cols-2 lg:gap-16">
        <div className="mx-auto w-full max-w-form self-center">
          <h1 className="text-4xl">{title}<Dot /></h1>
          <p className="mt-3 mb-8 text-lg text-muted">{text}</p>
          {children}
          <p className="mt-6 border-t border-line pt-4">{after}</p>
        </div>
        <div className={cx('account-side relative hidden overflow-clip rounded-dialog p-12 lg:block', sideLook)}>
          <p className="text-5xl font-medium tracking-tight">{side}</p>
          <div aria-hidden="true" className="account-plate"><Plate name={plate} sizes="38rem" className="turn-in" /></div>
        </div>
      </div>
    </div>
  )
}
