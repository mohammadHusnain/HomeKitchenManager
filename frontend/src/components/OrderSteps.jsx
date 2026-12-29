import { Check, X } from 'lucide-react'
import { deliveryNames, isOver } from '@shared/delivery.js'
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

const problems = {
  rejected: 'The kitchen could not take this order.',
  cancelled: 'This order was cancelled.',
  failed: 'The rider could not deliver this order.',
  returned: 'This order went back to the kitchen. Please call them.',
}

/** The path of an order, with the time of every step if `history` is there. The current step is marked with a word, a ring and, while live, a slow pulse. `delivery` adds the step of the rider. */
export function OrderSteps({ status, delivery, history = [] }) {
  const timeOf = (step) => history.find((row) => row.status === step)?.created_at
  if (problems[status]) {
    return (
      <div className="flex items-center gap-3 rounded-card border border-danger bg-danger-tint p-3 font-semibold text-danger">
        <X aria-hidden="true" className="size-icon shrink-0" />
        <p>
          {problems[status]}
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
          <li key={step} aria-current={current ? 'step' : undefined} className="relative flex gap-3 pb-3 last:pb-0">
            {index < orderSteps.length - 1 && <span aria-hidden="true" className={cx('absolute top-6 bottom-0 left-2 w-1', index < now ? 'bg-leaf' : 'bg-line')} />}
            <span aria-hidden="true" className={cx('relative flex size-6 shrink-0 items-center justify-center rounded-full border-2', done ? 'border-leaf bg-leaf text-surface' : current ? 'border-primary bg-surface' : 'border-line bg-surface')}>
              {current && <span className="absolute inset-0 animate-pulse-ring rounded-full bg-primary" />}
              {done ? <Check className="size-3" /> : <span className={cx('relative size-2 rounded-full', current ? 'bg-primary' : 'bg-line')} />}
            </span>
            <span className="flex min-w-0 flex-col">
              <span className={cx('font-semibold', !done && !current && 'text-muted')}>
                {customerStatusNames[step]}
                <span className="sr-only">{done ? ', done' : current ? ', now' : ', not yet'}</span>
              </span>
              {timeOf(step) && <span className="text-sm text-muted">{momentText(timeOf(step))}</span>}
              {(current || (finished && step === 'delivered')) && <span className="text-muted">{texts[step]}</span>}
              {current && delivery && !isOver(delivery) && <span className="font-semibold text-primary">{deliveryNames[delivery]}</span>}
            </span>
          </li>
        )
      })}
    </ol>
  )
}
