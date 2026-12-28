import { plans } from '@shared/plans.js'
import { Alert } from '../components/Alert.jsx'
import { Badge } from '../components/Badge.jsx'
import { Button } from '../components/Button.jsx'
import { Money } from '../components/Money.jsx'
import { PageHead } from '../components/PageHead.jsx'
import { PlanTable } from '../components/PlanTable.jsx'
import { Dot } from '../components/Reveal.jsx'
import { TextLink } from '../components/TextLink.jsx'

const limits = [
  ['You reach 10 active dishes', 'You cannot add an 11th dish until you delete one or switch to Pro. Your dishes and records stay.'],
  ['You reach 50 orders in a month', 'Your menu page says that ordering is closed for the month. It opens again on the first day of the next month.'],
  ['You go back from Pro to Free', 'Nothing is deleted. You can add dishes again when fewer than 10 are active.'],
]

export default function Pricing() {
  return (
    <div className="bg-surface">
      <PageHead title="Pricing" description="Free: 10 active dishes and 50 orders a month. Pro is a demonstration without limits. No real payment is ever taken." />
      <div className="mx-auto max-w-page px-4 pt-12 pb-24 md:px-6 lg:pt-24">
        <h1 className="max-w-menu text-6xl">Two plans, and neither takes your money<Dot /></h1>
        <p className="mt-6 max-w-text text-lg text-muted md:text-xl">This is a final year project. Free is complete enough to run a small kitchen. Pro shows how a paid plan would work.</p>

        <div className="mt-12 grid gap-4 md:grid-cols-2 md:gap-6">
          <section aria-labelledby="free" className="flex flex-col justify-between gap-12 rounded-dialog bg-turmeric p-6 md:p-12">
            <h2 id="free" className="text-3xl">{plans.free.name}</h2>
            <div>
              <Money paisa={plans.free.price_paisa} className="text-6xl font-medium tracking-tight" />
              <p className="mt-4 mb-6 text-lg">{plans.free.dish_limit} active dishes and {plans.free.order_limit} orders a month.</p>
              <Button size="large" to="/signup">Start free</Button>
            </div>
          </section>
          <section aria-labelledby="pro" className="on-dark flex flex-col justify-between gap-12 rounded-dialog bg-aubergine p-6 text-surface md:p-12">
            <h2 id="pro" className="flex items-center gap-3 text-3xl">{plans.pro.name} <Badge tone="attention">Demo</Badge></h2>
            <div>
              <p><Money paisa={plans.pro.price_paisa} className="text-6xl font-medium tracking-tight" /> <span className="text-lg">a month</span></p>
              <p className="mt-4 text-lg">No limits, and reports as a spreadsheet. You try it in the settings of your kitchen, and nobody pays.</p>
            </div>
          </section>
        </div>

        <section aria-labelledby="compare" className="mt-24">
          <h2 id="compare" className="mb-8 text-5xl">What each plan includes</h2>
          <PlanTable />
          <div className="mt-6"><Alert title="No real payment is taken">The upgrade button in the settings switches the plan at once. It never asks for card details.</Alert></div>
        </section>

        <section aria-labelledby="limits" className="mt-24 grid gap-8 lg:grid-cols-12 lg:gap-12">
          <h2 id="limits" className="text-5xl lg:col-span-5">What happens at a limit</h2>
          <dl className="border-t border-control lg:col-span-7">
            {limits.map(([name, text]) => (
              <div key={name} className="border-b border-line py-6">
                <dt className="text-xl font-medium">{name}</dt>
                <dd className="mt-2 max-w-text text-lg text-muted">{text}</dd>
              </div>
            ))}
          </dl>
        </section>
        <p className="mt-12 text-lg">Still unsure? <TextLink to="/contact">Ask a question</TextLink></p>
      </div>
    </div>
  )
}
