import { Check, X } from 'lucide-react'
import { customerStatusNames, orderSteps } from '@shared/order-status.js'
import { cx } from '../lib/cx.js'
import { momentText } from '../lib/dates.js'

const texts = {
  new: 'Waiting for the kitchen to answer',
  accepted: 'The kitchen will cook this order',
  cooking: 'Your food is being cooked',
  ready: 'Packed and ready to go',
  on_the_way: 'Your food is coming to you',
  delivered: 'Enjoy your meal',
}

/** The path of an order, with the time of every step if `history` is there. The current step is marked with a word, a ring and, while live, a slow pulse. */
export function OrderSteps({ status, history = [] }) {
  const timeOf = (step) => history.find((row) => row.status === step)?.created_at
  if (status === 'rejected' || status === 'cancelled') {
    return (
      <div className="flex items-center gap-3 rounded-card border border-danger bg-danger-tint p-4 font-semibold text-danger">
        <X aria-hidden="true" className="size-icon shrink-0" />
        <p>
          {status === 'rejected' ? 'The kitchen could not take this order.' : 'This order was cancelled.'}
          {timeOf(status) && <span className="block font-normal">{momentText(timeOf(status))}</span>}
        </p>
      </div>
    )
  }
  const now = orderSteps.indexOf(status)
  const finished = status === 'delivered'
  return (
    <ol className="flex flex-col">
      {orderSteps.map((step, index) => {
        const done = index < now || finished
        const current = index === now && !finished
        return (
          <li key={step} aria-current={current ? 'step' : undefined} className="relative flex gap-4 pb-6 last:pb-0">
            {index < orderSteps.length - 1 && <span aria-hidden="true" className={cx('absolute top-8 bottom-0 left-4 w-1 -translate-x-1/2', index < now ? 'bg-coriander' : 'bg-line')} />}
            <span aria-hidden="true" className={cx('relative flex size-8 shrink-0 items-center justify-center rounded-full border-2', done ? 'border-coriander bg-coriander text-surface' : current ? 'border-primary bg-surface' : 'border-line bg-surface')}>
              {current && <span className="absolute inset-0 animate-pulse-ring rounded-full bg-primary" />}
              {done ? <Check className="size-4" /> : <span className={cx('relative size-3 rounded-full', current ? 'bg-primary' : 'bg-line')} />}
            </span>
            <span className="flex min-w-0 flex-col">
              <span className={cx('font-semibold', !done && !current && 'text-muted')}>
                {customerStatusNames[step]}
                <span className="sr-only">{done ? ', done' : current ? ', now' : ', not yet'}</span>
              </span>
              {timeOf(step) && <span className="text-sm text-muted">{momentText(timeOf(step))}</span>}
              {(current || (finished && step === 'delivered')) && <span className="text-muted">{texts[step]}</span>}
            </span>
          </li>
        )
      })}
    </ol>
  )
}
