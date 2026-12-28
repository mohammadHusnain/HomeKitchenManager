import { Link } from 'react-router'
import { plans } from '@shared/plans.js'
import { Badge } from '../../components/Badge.jsx'
import { Button } from '../../components/Button.jsx'
import { Money } from '../../components/Money.jsx'
import { StatNumber } from '../../components/StatNumber.jsx'
import { api } from '../../lib/api.js'
import { useAction } from '../../lib/queries.js'

/** The upgrade is a demo. It never asks for money or card details. */
export function PlanCard({ kitchen, usage }) {
  const isPro = kitchen.plan === 'pro'
  const other = isPro ? 'free' : 'pro'
  const change = useAction(() => api.post('/kitchen/demo-upgrade', { plan: other }), {
    changes: 'kitchen',
    success: ({ kitchen: saved }) => `You are now on the ${plans[saved.plan].name} plan.`,
  })
  return (
    <section id="plan" aria-labelledby="plan-title" className="on-dark scroll-mt-4 rounded-dialog bg-night p-6 text-surface md:p-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <h2 id="plan-title" className="text-3xl">Plan</h2>
        <Badge tone={isPro ? 'good' : 'plain'}>{plans[kitchen.plan].name}</Badge>
      </div>
      <div className="grid gap-8 lg:grid-cols-2">
        <div className="grid grid-cols-2 gap-6">
          <Used label="Active dishes" count={usage.active_dishes} limit={usage.dish_limit} />
          <Used label="Orders this month" count={usage.orders_this_month} limit={usage.order_limit} />
        </div>
        <div className="flex flex-col gap-6">
          <p className="max-w-text">
            {isPro
              ? 'Pro has no limits and can download reports as a spreadsheet. If you go back to Free, nothing is deleted.'
              : <>Pro has no limits and can download reports as a spreadsheet. It would cost <Money paisa={plans.pro.price_paisa} /> a month. This is a student project, so you can switch for free and no payment is taken.</>}
          </p>
          <div className="flex flex-wrap items-center gap-6">
            <Button look={isPro ? 'light' : 'accent'} loading={change.isPending} loadingText="Switching…" onClick={() => change.mutate()}>{isPro ? 'Go back to Free' : 'Try Pro (demo)'}</Button>
            <Link to="/pricing" className="rounded-control text-surface underline decoration-turmeric decoration-2 underline-offset-8">Compare plans</Link>
          </div>
        </div>
      </div>
    </section>
  )
}

/** How much of the plan is used. Pro has no limit, so it has no bar. */
function Used({ label, count, limit }) {
  return (
    <div className="flex flex-col justify-between gap-3">
      <StatNumber label={label} tone="inherit" large>{limit === null ? count : `${count} of ${limit}`}</StatNumber>
      {limit !== null && (
        <div aria-hidden="true" className="h-2 overflow-hidden rounded-full bg-surface/20">
          <div className="h-full rounded-full bg-turmeric" style={{ width: `${Math.min(100, (count / limit) * 100)}%` }} />
        </div>
      )}
    </div>
  )
}
