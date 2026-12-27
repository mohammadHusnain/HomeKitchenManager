import { plans } from '@shared/plans.js'
import { Badge } from '../../components/Badge.jsx'
import { Button } from '../../components/Button.jsx'
import { Card } from '../../components/Card.jsx'
import { Money } from '../../components/Money.jsx'
import { StatNumber } from '../../components/StatNumber.jsx'
import { TextLink } from '../../components/TextLink.jsx'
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
  const used = (count, limit) => (limit === null ? String(count) : `${count} of ${limit}`)
  return (
    <div id="plan" className="scroll-mt-4">
      <Card title="Plan" action={<Badge tone={isPro ? 'good' : 'plain'}>{plans[kitchen.plan].name}</Badge>}>
        <div className="flex flex-col gap-6">
          <div className="grid grid-cols-2 gap-4 sm:max-w-form">
            <StatNumber label="Active dishes">{used(usage.active_dishes, usage.dish_limit)}</StatNumber>
            <StatNumber label="Orders this month">{used(usage.orders_this_month, usage.order_limit)}</StatNumber>
          </div>
          <p className="max-w-text">
            {isPro
              ? 'Pro has no limits and can download reports as a spreadsheet. If you go back to Free, nothing is deleted.'
              : <>Pro has no limits and can download reports as a spreadsheet. It would cost <Money paisa={plans.pro.price_paisa} /> a month. This is a student project, so you can switch for free and no payment is taken.</>}
          </p>
          <div className="flex flex-wrap items-center gap-4">
            <Button look="quiet" loading={change.isPending} loadingText="Switching…" onClick={() => change.mutate()}>{isPro ? 'Go back to Free' : 'Try Pro (demo)'}</Button>
            <TextLink to="/pricing">Compare plans</TextLink>
          </div>
        </div>
      </Card>
    </div>
  )
}
